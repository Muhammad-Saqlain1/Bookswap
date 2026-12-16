// Browse Books: category filter, search, sorting, book cards, page numbers and the details dialog.
import { useState } from 'react';
import BookCover from '../components/BookCover.jsx';
import BookDetails from '../components/BookDetails.jsx';
import Pagination from '../components/Pagination.jsx';
import { GENRES, SORTS } from '../constants/books.js';
import { useApi } from '../hooks/useApi.js';

export default function Browse() {
  const [search, setSearch] = useState('');
  const [genre, setGenre] = useState('');
  const [sort, setSort] = useState(''); // '' shows the "Sort by" placeholder and means newest first
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState('');

  // The server filters, sorts and paginates; this builds the request from the controls.
  const params = new URLSearchParams({ search, page });
  if (genre) params.set('genre', genre);
  if (sort) params.set('sort', sort);
  const { data, error, setError, run } = useApi(`/books?${params}`);

  const mine = useApi('/books/mine');
  // Only your available books can be offered in an exchange.
  const offers = mine.data?.books.filter((b) => b.status === 'available') ?? [];

  // Any change to the filters goes back to the first page.
  const update = (setter) => (value) => { setter(value); setPage(1); };
  const openDetails = (book) => { setError(''); setNotice(''); setSelected(book); };

  // Sends the request for the book shown in the dialog.
  async function request(book, offeredBookId) {
    const sent = await run('/requests', { method: 'POST', body: { bookId: book.id, offeredBookId } });
    if (sent) {
      setSelected(null);
      setNotice(`Request sent for “${book.title}”.`);
    }
  }

  return (
    <section className="grid items-start gap-6 lg:grid-cols-[16rem_1fr]">
      <aside>
        <h2 className="mb-2 text-2xl font-normal">Categories</h2>
        <ul className="panel divide-y divide-ink/15 overflow-hidden border border-ink/15">
          {GENRES.map(({ value, label }) => (
            <li key={value}>
              {/* Click a category to filter; click it again to show all books. */}
              <button
                className={`w-full px-3 py-2 text-left text-action underline ${genre === value ? 'bg-action/10 font-semibold' : ''}`}
                aria-pressed={genre === value}
                onClick={() => update(setGenre)(genre === value ? '' : value)}
              >
                {label}
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            className="field max-w-md flex-1" type="search" aria-label="Search books" placeholder="Search for books..."
            maxLength={100} value={search} onChange={(e) => update(setSearch)(e.target.value)}
          />
          <select className="field w-auto" aria-label="Sort by" value={sort} onChange={(e) => update(setSort)(e.target.value)}>
            <option value="" disabled hidden>Sort by</option>
            {SORTS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>

        {(error || mine.error) && !selected && <p role="alert" className="text-red-700">{error || mine.error}</p>}
        {notice && <p role="status" className="text-success">{notice}</p>}
        {!data && !error && <p>Loading books…</p>}
        {data?.books.length === 0 && <p>No books found. Try another search or category.</p>}

        <ul className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data?.books.map((book) => (
            <li key={book.id} className="panel flex flex-col items-center gap-2 p-5 text-center">
        <BookCover
           coverUrl={book.cover_url}
           hasCover={book.has_cover}
           title={book.title}
        />              
        <h3 className="text-lg font-semibold">{book.title}</h3>
              <p className="text-ink/60">By {book.author}</p>
              <button className="btn" onClick={() => openDetails(book)}>View Details</button>
            </li>
          ))}
        </ul>

        <div className="flex justify-center pt-2">
          <Pagination page={page} totalPages={data?.totalPages ?? 0} onChange={setPage} />
        </div>
      </div>

      {selected && (
        <BookDetails book={selected} offers={offers} error={error} onRequest={request} onClose={() => setSelected(null)} />
      )}
    </section>
  );
}
