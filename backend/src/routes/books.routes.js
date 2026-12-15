// Book APIs: browse (search, genre, sort, pages), own shelf, add and remove.
import { Hono } from 'hono';
import { z } from 'zod';
import { CONDITIONS, GENRES } from '../constants/book.constants.js';
import { query } from '../db/client.js';
import { createBook, removeBook } from '../services/book.service.js';
import { checkbox, id, multipart, parse } from '../utils/http.js';

const PAGE_SIZE = 6;

// Sort options map to fixed SQL, so user input is never placed in the query.
const SORTS = {
  newest: 'b.created_at DESC, b.id DESC',
  oldest: 'b.created_at ASC, b.id ASC',
  title_asc: 'lower(b.title) ASC, b.id ASC',
  title_desc: 'lower(b.title) DESC, b.id DESC',
};

// Fields of the "List a Book" form (sent as multipart with an optional cover file).
const listing = z.object({
  title: z.string().trim().min(1).max(150),
  author: z.string().trim().min(1).max(100),
  genre: z.enum(GENRES),
  condition: z.enum(CONDITIONS),
  description: z.string().trim().max(500).default(''),
  listingType: z.enum(['lend', 'exchange']),
  studentsOnly: checkbox,
}).refine((book) => !book.studentsOnly || book.listingType === 'lend', {
  path: ['studentsOnly'],
  message: 'Student books can only be lent',
});

const filters = z.object({
  search: z.string().max(100).default(''),
  genre: z.enum(GENRES).optional(),
  sort: z.enum(Object.keys(SORTS)).default('newest'),
  page: id.default(1),
});

// Shared by the list and count queries: $1 user, $2 search text, $3 genre ('' = all).
const BROWSE_FILTER = `b.status = 'available' AND b.owner_id <> $1
  AND (NOT b.students_only OR (SELECT is_student FROM users WHERE id = $1))
  AND (strpos(lower(b.title), lower($2)) > 0 OR strpos(lower(b.author), lower($2)) > 0 OR $2 = '')
  AND ($3 = '' OR b.genre = $3)`;

const HAS_COVER = 'EXISTS (SELECT 1 FROM book_covers c WHERE c.book_id = b.id) AS has_cover';

export const books = new Hono()
  // Browse other users' available books, with search, genre, sort and page numbers.
  .get('/', async (c) => {
    const { search, genre, sort, page } = parse(filters, c.req.query());
    const params = [c.get('userId'), search, genre ?? ''];
    const [rows, [{ total }]] = await Promise.all([
      query(
        `SELECT b.id, b.title, b.author, b.description, b.genre, b.book_condition AS condition,
                b.listing_type, b.students_only, u.name AS owner, ${HAS_COVER}
         FROM books b JOIN users u ON u.id = b.owner_id
         WHERE ${BROWSE_FILTER}
         ORDER BY ${SORTS[sort]} LIMIT $4 OFFSET $5`,
        [...params, PAGE_SIZE, (page - 1) * PAGE_SIZE],
      ),
      query(`SELECT count(*)::int AS total FROM books b WHERE ${BROWSE_FILTER}`, params),
    ]);
    return c.json({ books: rows, page, totalPages: Math.ceil(total / PAGE_SIZE) });
  })
  // The signed-in user's own shelf.
  .get('/mine', async (c) =>
    c.json({
      books: await query(
        `SELECT b.id, b.title, b.author, b.genre, b.listing_type, b.status, ${HAS_COVER}
         FROM books b WHERE b.owner_id = $1 AND b.status <> 'removed' ORDER BY b.id DESC LIMIT 100`,
        [c.get('userId')],
      ),
    }),
  )
  // List a new book for lending or exchange (multipart form with an optional cover).
  .post('/', async (c) => {
    const { data, file } = await multipart(c, listing, 'cover');
    return c.json(await createBook(c.get('userId'), data, file), 201);
  })
  .delete('/:id', async (c) => {
    await removeBook(c.get('userId'), parse(id, c.req.param('id')));
    return c.body(null, 204);
  });
