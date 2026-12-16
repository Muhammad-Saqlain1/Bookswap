// Serves book cover images. Public on purpose: <img> tags cannot send a token.

import { Hono } from 'hono';
import { query } from '../db/client.js';
import { fail, id, parse } from '../utils/http.js';

export const covers = new Hono().get('/:bookId', async (c) => {
  const [book] = await query(
    'SELECT image_url FROM books WHERE id = $1',
    [parse(id, c.req.param('bookId'))]
  );

  if (!book?.image_url) {
    fail(404, 'Cover not found');
  }

  return c.redirect(book.image_url, 302);
});