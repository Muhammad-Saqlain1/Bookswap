// Request APIs: list, create and update.
import { Hono } from 'hono';
import { z } from 'zod';
import { query } from '../db/client.js';
import { body, id, parse } from '../utils/http.js';
import { actOnRequest, createRequest } from '../services/request.service.js';

const creation = z.object({ bookId: id, offeredBookId: id.optional() });
const update = z.object({ action: z.enum(['accept', 'reject', 'cancel', 'return']) });

export const requests = new Hono()
  // Incoming and outgoing requests for the signed-in user.
  .get('/', async (c) =>
    c.json({
      requests: await query(
        `SELECT r.id, r.status, to_char(r.due_date, 'YYYY-MM-DD') AS due_date,
                to_char(r.created_at, 'YYYY-MM-DD') AS requested_on,
                b.id AS book_id, b.title,
                EXISTS (SELECT 1 FROM book_covers c WHERE c.book_id = b.id) AS has_cover, o.title AS offered_title, u.name AS requester, ow.name AS owner,
                (b.owner_id = $1) AS incoming, b.listing_type
         FROM requests r
         JOIN books b ON b.id = r.book_id
         JOIN users u ON u.id = r.requester_id
         JOIN users ow ON ow.id = b.owner_id
         LEFT JOIN books o ON o.id = r.offered_book_id
         WHERE r.requester_id = $1 OR b.owner_id = $1
         ORDER BY r.created_at DESC LIMIT 100`,
        [c.get('userId')],
      ),
    }),
  )
  // Create a borrow or exchange request.
  .post('/', async (c) => {
    const data = await body(c, creation);
    return c.json(await createRequest(c.get('userId'), data), 201);
  })
  // Accept, reject, cancel or return a request.
  .patch('/:id', async (c) => {
    const requestId = parse(id, c.req.param('id'));
    const { action } = await body(c, update);
    await actOnRequest(c.get('userId'), requestId, action);
    return c.body(null, 204);
  });
