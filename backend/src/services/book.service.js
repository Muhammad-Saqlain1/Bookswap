// Book business logic: listing a book with its cover, and removing a book.
import { COVER_MAX_BYTES } from '../constants/book.constants.js';
import { transaction } from '../db/client.js';
import { fail } from '../utils/http.js';
import { detectImageType } from '../utils/image.js';

// Checks the uploaded cover and returns its bytes and real type.
async function readCover(file) {
  if (file.size > COVER_MAX_BYTES) fail(413, 'Cover image must be 1 MB or smaller');
  const data = Buffer.from(await file.arrayBuffer());
  const contentType = detectImageType(data);
  if (!contentType) fail(400, 'Cover must be a JPG, PNG or WebP image');
  return { data, contentType };
}

// Saves the book and its cover together: both are stored or neither is.
export async function createBook(userId, book, coverFile) {
  const cover = coverFile && (await readCover(coverFile));

  return transaction(async (tx) => {
    const [created] = await tx(
      `INSERT INTO books (owner_id, title, author, description, genre, book_condition, listing_type, students_only)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [userId, book.title, book.author, book.description, book.genre, book.condition, book.listingType, book.studentsOnly],
    );
    if (cover) {
      await tx('INSERT INTO book_covers (book_id, content_type, data) VALUES ($1, $2, $3)', [
        created.id,
        cover.contentType,
        cover.data,
      ]);
    }
    return created;
  });
}

// Soft delete keeps request history intact; the cover image is deleted.
export function removeBook(userId, bookId) {
  return transaction(async (tx) => {
    const [book] = await tx(
      `UPDATE books SET status = 'removed'
       WHERE id = $1 AND owner_id = $2 AND status = 'available' RETURNING id`,
      [bookId, userId],
    );
    if (!book) fail(409, 'Only your available books can be removed');
    await tx(
      `UPDATE requests SET status = 'rejected'
       WHERE status = 'pending' AND (book_id = $1 OR offered_book_id = $1)`,
      [bookId],
    );
    await tx('DELETE FROM book_covers WHERE book_id = $1', [bookId]);
  });
}
