// "View Details" dialog: full book information and the borrow / exchange request form.
// Uses the native <dialog> element, which handles Esc and keyboard focus for us.
import { useEffect, useRef } from 'react';
import { CONDITIONS, GENRES, labelOf } from '../constants/books.js';
import BookCover from './BookCover.jsx';

// Book ki details ke liye modal open karo aur check karo ke book exchange ke liye hai ya nahi

export default function BookDetails({ book, offers, error, onRequest, onClose }) {
  const dialog = useRef(null);
  const isExchange = book.listing_type === 'exchange';

  // Component screen par aate hi modal ko automatically khol do

  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal();
  }, []);

// Page reload roko aur exchange offer.
  function submit(event) {
    event.preventDefault();
    onRequest(book, new FormData(event.target).get('offer') ?? undefined);
  }

  const details = [
    ['Genre', labelOf(GENRES, book.genre)],
    ['Condition', labelOf(CONDITIONS, book.condition)],
    ['Shared by', book.owner],
    ['Type', isExchange ? 'Exchange' : 'Lend'],
  ].filter(([, value]) => value);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="book-details-title"
      onClose={onClose}
      // popup
      onClick={(event) => event.target === dialog.current && dialog.current.close()}
      className="m-auto max-h-[90vh] w-[min(42rem,92vw)] overflow-y-auto rounded-xl bg-white p-0 text-ink shadow-xl backdrop:bg-black/50"
    >
      <div className="flex flex-col gap-5 p-6 sm:flex-row">
       <BookCover
        coverUrl={book.cover_url}
        hasCover={book.has_cover}
        title={book.title}
      />
      //book author aur title name 
        <div className="min-w-0 flex-1 space-y-3">
          <h2 id="book-details-title" className="text-2xl font-semibold">{book.title}</h2>
          <p className="text-ink/60">By {book.author}</p>

          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            {details.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="font-semibold">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {book.students_only && <p className="text-sm font-semibold">Students only, 1 year loan</p>}
          {book.description && <p className="text-sm text-ink/70">{book.description}</p>}

          <form className="space-y-2 pt-2" onSubmit={submit}>
            {isExchange && (
              <select className="field" name="offer" aria-label="Book to offer" required>
                <option value="">Choose a book to offer</option>
                {offers.map((o) => <option key={o.id} value={o.id}>{o.title}</option>)}
              </select>
            )}
            {isExchange && offers.length === 0 && (
              <p className="text-sm text-ink/70">List one of your own books first, then you can offer it here.</p>
            )}
            {error && <p role="alert" className="text-red-700">{error}</p>}
            <div className="flex gap-2">
              <button className="btn">{isExchange ? 'Offer exchange' : 'Borrow'}</button>
              <button type="button" className="btn-light" onClick={() => dialog.current.close()}>Close</button>
            </div>
          </form>
        </div>
      </div>
    </dialog>
  );
}
