// Serves book cover images. Public on purpose: <img> tags cannot send a token.
import { Hono } from 'hono';
import { query } from '../db/client.js';
import { fail, id, parse } from '../utils/http.js';

export const covers = new Hono().get('/:bookId', async (c) => {
  const [cover] = await query('SELECT content_type, data FROM book_covers WHERE book_id = $1', [
    parse(id, c.req.param('bookId')),
  ]);
  if (!cover) fail(404, 'Cover not found');
  return c.body(cover.data, 200, {
    'Content-Type': cover.content_type,
    'Cache-Control': 'public, max-age=86400',
    'X-Content-Type-Options': 'nosniff',
  });
});
