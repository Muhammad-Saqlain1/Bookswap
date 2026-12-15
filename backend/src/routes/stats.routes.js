// Home page statistics API.
import { Hono } from 'hono';
import { query } from '../db/client.js';

// Public totals for the home page; no personal data is returned.
export const stats = new Hono().get('/', async (c) => {
  const [totals] = await query(`
    SELECT
      (SELECT count(*) + count(offered_book_id) FROM requests WHERE status IN ('accepted', 'returned'))::int AS shared,
      (SELECT count(*) FROM users)::int AS users,
      (SELECT count(*) FROM requests WHERE offered_book_id IS NOT NULL)::int AS exchanges
  `);
  return c.json(totals);
});
