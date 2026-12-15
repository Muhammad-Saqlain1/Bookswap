// Neon (PostgreSQL) access for the whole backend: shared pool, query helper and transactions.
import { Pool } from '@neondatabase/serverless';

// Shared Neon connection pool.
export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
pool.on('error', (error) => console.error('Database pool error:', error.message));

export const query = async (text, params) => (await pool.query(text, params)).rows;

// Runs related queries on one connection: all succeed or all roll back.
export async function transaction(work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(async (text, params) => (await client.query(text, params)).rows);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
