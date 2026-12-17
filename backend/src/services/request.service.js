// Lending and exchange business rules (runs inside database transactions).
import { transaction } from '../db/client.js';
import { fail } from '../utils/http.js';

// Locking in id order prevents two overlapping exchanges from deadlocking.
const lockBooks = (tx, ids) =>
  tx('SELECT id, owner_id, listing_type, status, students_only FROM books WHERE id = ANY($1) ORDER BY id FOR UPDATE', [ids]);

// Business rules for requesting: the book is available and not your own,
// and an exchange must offer one of your available books.
export function createRequest(userId, { bookId, offeredBookId }) {
  return transaction(async (tx) => {
    const books = await lockBooks(tx, [bookId, offeredBookId].filter(Boolean));
    const book = books.find((b) => b.id === bookId);

    if (!book || book.status !== 'available') fail(409, 'This book is no longer available');
    if (book.owner_id === userId) fail(400, 'You cannot request your own book');

    if (book.students_only) {
      const [user] = await tx('SELECT is_student FROM users WHERE id = $1', [userId]);
      if (!user?.is_student) fail(403, 'This book is only for students');
    }

    if (book.listing_type === 'exchange') {
      const offered = books.find((b) => b.id === offeredBookId);
      if (offered?.owner_id !== userId || offered.status !== 'available') {
        fail(400, 'Choose one of your available books to offer');
      }
    }

    const [created] = await tx(
      `INSERT INTO requests (book_id, requester_id, offered_book_id) VALUES ($1, $2, $3)
       ON CONFLICT (book_id, requester_id) WHERE status = 'pending' DO NOTHING RETURNING id`,
      [bookId, userId, book.listing_type === 'exchange' ? offeredBookId : null],
    );
    if (!created) fail(409, 'You already requested this book');
    return created;
  });
}

// Allowed status changes and who may perform each one.
const rules = {
  accept: { from: 'pending', to: 'accepted', byOwner: true },
  reject: { from: 'pending', to: 'rejected', byOwner: true },
  cancel: { from: 'pending', to: 'cancelled', byOwner: false },
  return: { from: 'accepted', to: 'returned', byOwner: true },
};

export function actOnRequest(userId, requestId, action) {
  const rule = rules[action];

  return transaction(async (tx) => {
    const [request] = await tx(
      `SELECT r.book_id, r.offered_book_id, r.requester_id, b.owner_id
       FROM requests r JOIN books b ON b.id = r.book_id WHERE r.id = $1`,
      [requestId],
    );
    const actorId = rule.byOwner ? request?.owner_id : request?.requester_id;
    if (actorId !== userId) fail(404, 'Request not found');

    const bookIds = [request.book_id, request.offered_book_id].filter(Boolean);
    const books = await lockBooks(tx, bookIds);
    const { listing_type: type, students_only: studentsOnly } = books.find((b) => b.id === request.book_id);
    if (action === 'return' && type !== 'lend') fail(409, 'Only borrowed books can be returned');

    const [updated] = await tx(
      `UPDATE requests SET status = $1,
         due_date = CASE WHEN $2 THEN (CURRENT_DATE + INTERVAL '1 year')::date ELSE due_date END
       WHERE id = $3 AND status = $4 RETURNING id`,
      [rule.to, action === 'accept' && type === 'lend' && studentsOnly, requestId, rule.from],
    );
    if (!updated) fail(409, 'This request has already been handled');

    if (action === 'return') {
      await tx(`UPDATE books SET status = 'available' WHERE id = $1`, [request.book_id]);
    }

    //Request accept hone par book ka status automatically update hota hai aur 
    // book Browse Books se remove ho jati hai.
    if (action === 'accept') {
      if (books.some((b) => b.status !== 'available')) fail(409, 'A book in this request is no longer available');
      await tx('UPDATE books SET status = $1 WHERE id = ANY($2)', [type === 'lend' ? 'lent' : 'exchanged', bookIds]);
      await tx(
        `UPDATE requests SET status = 'rejected'
         WHERE status = 'pending' AND (book_id = ANY($1) OR offered_book_id = ANY($1))`,
        [bookIds],
      );
    }
  });
}
