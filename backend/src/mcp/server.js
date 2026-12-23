
import { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod4';
import { query } from '../db/client.js';

// MCP tool ke response data ko JSON text format mein convert karta hai.
const asText = (data) => ({
  content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
});

// Ye condition check karti hai ke logged-in user konsi books dekh sakta hai.
// Owner apni books hamesha dekh sakta hai.
// Students-only books sirf student users dekh sakte hain.
const VISIBLE_TO_ME = `(b.owner_id = $1 OR NOT b.students_only OR (SELECT is_student FROM users WHERE id = $1))`;

// MCP server create karne wala main function.
// userId JWT token se authenticated user ki ID hoti hai.
export function createBookSwapMcpServer(userId) {

  // MCP server ka naam aur version define kar rahe hain.
  const server = new McpServer({
    name: 'bookswap-hub',
    version: '1.4.0',
  });

  // TOOL 1: SEARCH BOOKS
  // Books ko title, author, genre ya owner ke naam se search karta hai.
  server.registerTool(
    'search_books',
    {
      title: 'Search Books',
      description:
        'Search available books in BookSwap Hub by title or author (search), ' +
        'by genre, and/or by the name of the member who owns the book (owner). ' +
        "All filters are optional and can be combined. The signed-in user's own books " +
        'are included too and marked with owner_is_me = true.',

      // Zod schema define karta hai ke tool ko kis type ka input chahiye.
      inputSchema: {
        search: z.string().trim().max(100).default(''),
        genre: z.enum([
          'fiction',
          'non-fiction',
          'mystery',
          'Poetry',
          'fantasy',
          'biography',
        ]).optional(),
        owner: z.string().trim().max(60).default(''),
      },
    },

    // Tool call hone par database se matching books fetch hoti hain.
    async ({ search, genre, owner }) => {
      const books = await query(
        `SELECT b.id, b.title, b.author, b.description, b.genre,
                b.book_condition AS condition, b.listing_type,
                u.name AS owner,
                (b.owner_id = $1) AS owner_is_me
         FROM books b
         JOIN users u ON u.id = b.owner_id
         WHERE b.status = 'available'
           AND ${VISIBLE_TO_ME}
           AND (
             strpos(lower(b.title), lower($2)) > 0
             OR strpos(lower(b.author), lower($2)) > 0
             OR $2 = ''
           )
           AND ($3 = '' OR b.genre = $3)
           AND ($4 = '' OR strpos(lower(u.name), lower($4)) > 0)
         ORDER BY b.created_at DESC
         LIMIT 20`,
        [userId, search, genre ?? '', owner],
      );

      // Search ka result MCP client ko JSON text mein return hota hai.
      return asText(books);
    },
  );

  // TOOL 2: FIND USER
  // BookSwap Hub ke members ko unke naam se search karta hai.
  server.registerTool(
    'find_user',
    {
      title: 'Find User',
      description:
        'Find BookSwap Hub members by name (at least 2 letters). Returns id, name, ' +
        'member-since date and how many available books you can see from each member. ' +
        'The signed-in user is included too and marked with is_me = true.',

      // User ka naam input mein required hai.
      inputSchema: {
        name: z.string().trim().min(2).max(60),
      },
    },

    async ({ name }) => {
      const users = await query(
        `SELECT u.id, u.name, u.created_at AS member_since,
                (u.id = $1) AS is_me,
                (SELECT count(*)::int
                   FROM books b
                  WHERE b.owner_id = u.id
                    AND b.status = 'available'
                    AND ${VISIBLE_TO_ME}) AS available_books
         FROM users u
         WHERE strpos(lower(u.name), lower($2)) > 0
         ORDER BY (u.id = $1) DESC, u.name
         LIMIT 10`,
        [userId, name],
      );

      // Matching members ka data return karta hai.
      return asText(users);
    },
  );

  // TOOL 3: GET USER BOOKS
  // Kisi specific member ki available books show karta hai.
  // Is tool se pehle find_user use karke user_id hasil ki ja sakti hai.
  server.registerTool(
    'get_user_books',
    {
      title: "Get a Member's Books",
      description:
        "List the available books of one member. Use find_user first to get the member's user_id. " +
        "Every book is marked with owner_is_me = true when the member is the signed-in user.",

      // User ID positive integer honi chahiye.
      inputSchema: {
        user_id: z.number().int().positive(),
      },
    },

    async ({ user_id }) => {
      const books = await query(
        `SELECT b.id, b.title, b.author, b.description, b.genre,
                b.book_condition AS condition, b.listing_type,
                (b.owner_id = $1) AS owner_is_me
         FROM books b
         WHERE b.owner_id = $2
           AND b.status = 'available'
           AND ${VISIBLE_TO_ME}
         ORDER BY b.created_at DESC
         LIMIT 20`,
        [userId, user_id],
      );

      // Selected member ki books return karta hai.
      return asText(books);
    },
  );

  // TOOL 4: MY REQUESTS
  // Logged-in user ki sent aur received requests show karta hai.
  // Pending: Request abhi owner ke decision ka wait kar rahi hai.
  // Completed: Request accept ho chuki hai.
  // Exchanged: Exchange wali book swap ho chuki hai.
  // On loan: Borrow ki hui book abhi return nahi hui.
  // Returned: Borrow ki hui book wapas aa chuki hai.
  server.registerTool(
    'my_requests',
    {
      title: 'My Requests',
      description:
        "List the signed-in user's own borrow and exchange requests: pending ones, " +
        'completed ones (exchanged, on loan or returned) or only exchanged books. ' +
        'Without a status it returns pending and completed requests together. ' +
        'Use direction to see only requests the user received (incoming) or sent (outgoing). ' +
        'requester_is_me and owner_is_me show which side of the request the signed-in user is.',

      // Status aur direction dono optional filters hain.
      inputSchema: {
        status: z.enum(['pending', 'completed', 'exchanged']).optional(),
        direction: z.enum(['incoming', 'outgoing']).optional(),
      },
    },

    async ({ status, direction }) => {
      const requests = await query(
        `SELECT r.id AS request_id,
                r.status,
                CASE
                  WHEN r.status = 'pending'  THEN 'Pending'
                  WHEN r.status = 'returned' THEN 'Returned'
                  WHEN b.listing_type = 'exchange' THEN 'Completed (exchanged)'
                  ELSE 'On loan'
                END AS state,
                CASE WHEN b.owner_id = $1 THEN 'incoming' ELSE 'outgoing' END AS direction,
                b.id AS book_id, b.title, b.author, b.listing_type,
                o.title AS offered_book,
                u.name AS requester,
                (r.requester_id = $1) AS requester_is_me,
                ow.name AS owner,
                (b.owner_id = $1) AS owner_is_me,
                CASE WHEN b.owner_id = $1 THEN u.name ELSE ow.name END AS other_person,
                to_char(r.created_at, 'YYYY-MM-DD') AS requested_on,
                to_char(r.due_date, 'YYYY-MM-DD') AS due_date
         FROM requests r
         JOIN books b ON b.id = r.book_id
         JOIN users u ON u.id = r.requester_id
         JOIN users ow ON ow.id = b.owner_id
         LEFT JOIN books o ON o.id = r.offered_book_id
         WHERE (r.requester_id = $1 OR b.owner_id = $1)
           AND r.status IN ('pending', 'accepted', 'returned')
           AND (
             $2 = 'all'
             OR ($2 = 'pending' AND r.status = 'pending')
             OR ($2 = 'completed' AND r.status IN ('accepted', 'returned'))
             OR ($2 = 'exchanged' AND r.status = 'accepted' AND b.listing_type = 'exchange')
           )
           AND (
             $3 = 'any'
             OR ($3 = 'incoming' AND b.owner_id = $1)
             OR ($3 = 'outgoing' AND r.requester_id = $1)
           )
         ORDER BY r.created_at DESC
         LIMIT 50`,
        [userId, status ?? 'all', direction ?? 'any'],
      );

      // User ki matching requests return karta hai.
      return asText(requests);
    },
  );

  // TOOL 5: LIST USERS
  // Platform ke tamam members ki list show karta hai.
  // Har page par 25 users show honge.
  // Logged-in user list mein sab se pehle show hoga.
  const USERS_PER_PAGE = 25;

  server.registerTool(
    'list_users',
    {
      title: 'List Users',
      description:
        'List all members of BookSwap Hub (25 per page), including the signed-in user, ' +
        'who is marked with is_me = true. Returns id, name, member-since date and how many ' +
        'available books you can see from each member. Use page to see the next members.',

      // Page number input mein liya jata hai.
      inputSchema: {
        page: z.number().int().positive().default(1),
      },
    },

    async ({ page }) => {

      // Current page ke hisaab se records skip karne ki calculation.
      const offset = (page - 1) * USERS_PER_PAGE;

      // Promise.all dono database queries ko parallel execute karta hai.
      const [[{ total }], users] = await Promise.all([
        
        // Database mein total registered users count karta hai.
        query('SELECT count(*)::int AS total FROM users'),

        // Current page ke users aur unki available books count karta hai.
        query(
          `SELECT u.id, u.name,
                  to_char(u.created_at, 'YYYY-MM-DD') AS member_since,
                  (u.id = $1) AS is_me,
                  (SELECT count(*)::int
                     FROM books b
                    WHERE b.owner_id = u.id
                      AND b.status = 'available'
                      AND ${VISIBLE_TO_ME}) AS available_books
           FROM users u
           ORDER BY (u.id = $1) DESC, u.name, u.id
           LIMIT ${USERS_PER_PAGE} OFFSET $2`,
          [userId, offset],
        ),
      ]);

      // Total users aur pagination information return karta hai.
      return asText({
        total_users: total,
        page,
        users_per_page: USERS_PER_PAGE,
        total_pages: Math.max(1, Math.ceil(total / USERS_PER_PAGE)),
        users,
      });
    },
  );

  // Saare registered MCP tools ke sath server return karta hai.
  return server;
}
