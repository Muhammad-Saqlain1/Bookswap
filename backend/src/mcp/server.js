
import { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod4';
import { query } from '../db/client.js';

export function createBookSwapMcpServer(userId) {
  const server = new McpServer({
    name: 'bookswap-hub',
    version: '1.0.0',
  });

  // Tool: Search available books belonging to other users.
  server.registerTool(
    'search_books',
    {
      title: 'Search Books',
      description: 'Search available books in BookSwap Hub.',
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
      },
    },
    async ({ search, genre }) => {
      const books = await query(
        `SELECT b.id, b.title, b.author, b.description, b.genre,
                b.book_condition AS condition, b.listing_type,
                u.name AS owner
         FROM books b
         JOIN users u ON u.id = b.owner_id
         WHERE b.status = 'available'
           AND b.owner_id <> $1
           AND (NOT b.students_only OR
                (SELECT is_student FROM users WHERE id = $1))
           AND (
             strpos(lower(b.title), lower($2)) > 0
             OR strpos(lower(b.author), lower($2)) > 0
             OR $2 = ''
           )
           AND ($3 = '' OR b.genre = $3)
         ORDER BY b.created_at DESC
         LIMIT 20`,
        [userId, search, genre ?? ''],
      );

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(books, null, 2),
          },
        ],
      };
    },
  );

  return server;
}
