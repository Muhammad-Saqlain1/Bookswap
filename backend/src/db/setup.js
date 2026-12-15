// Run with `npm run db:setup`: creates or updates the tables from schema.sql.
import { readFile } from 'node:fs/promises';
import { pool } from './client.js';

await pool.query(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'));
await pool.end();
console.log('Database ready');
