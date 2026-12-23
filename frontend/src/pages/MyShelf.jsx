// List a Book: form with cover upload, followed by the books you have already listed.
import { useState } from 'react';
import BookCover from '../components/BookCover.jsx';
import { CONDITIONS, GENRES } from '../constants/books.js';
import { useApi } from '../hooks/useApi.js';
import { resizeImage } from '../utils/resizeImage.js';

// Label above a form control.
const Field = ({ label, children }) => (
  <label className="block">
    <span className="mb-1 block">{label}</span>
    {children}
  </label>
);

export default function MyShelf() {
  const { data, error, run } = useApi('/books/mine');
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  // Cover image resize kar ke form upload karo aur kamyabi par form clear karo

  async function addBook(event) {
    event.preventDefault();
    const form = event.target;
    const body = new FormData(form);
    setFormError('');

     // Cover image ko check aur resize karo; koi error aaye toh wahin ruk jao
    try {
      const cover = body.get('cover');
      if (cover.size) body.set('cover', await resizeImage(cover), 'cover.jpg');
      else body.delete('cover');
    } catch (e) {
      setFormError(e.message);
      return;
    }

    setBusy(true);
    if (await run('/books', { method: 'POST', body })) form.reset();
    setBusy(false);
  }

  return (
    <section className="space-y-10">
      <form onSubmit={addBook} className="panel mx-auto max-w-2xl space-y-4 p-6 sm:p-8">
        <Field label="Book Title">
          <input className="field" name="title" placeholder="Enter book title" maxLength={150} required />
        </Field>
        <Field label="Author">
          <input className="field" name="author" placeholder="Enter author's name" maxLength={100} required />
        </Field>
        <Field label="Genre">
          <select className="field" name="genre" defaultValue="" required>
            <option value="" disabled>Select Genre</option>
            {GENRES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
        <Field label="Book Condition">
          <select className="field" name="condition" defaultValue="" required>
            <option value="" disabled>Select Condition</option>
            {CONDITIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
        <Field label="Book Description">
          <textarea className="field" name="description" rows={4} placeholder="Enter a brief description" maxLength={500} />
        </Field>
        <Field label="Upload Book Cover">
          <input
            className="field p-0 file:mr-3 file:border-0 file:bg-ink/5 file:px-3 file:py-2"
            type="file" name="cover" accept="image/jpeg,image/png,image/webp"
          />
        </Field>
        <Field label="Listing Type">
          <select className="field" name="listingType">
            <option value="lend">Lend it</option>
            <option value="exchange">Exchange it</option>
          </select>
        </Field>
        <label className="flex gap-2"><input type="checkbox" name="studentsOnly" />Students only, 1 year (lending)</label>

        {(formError || error) && <p role="alert" className="text-red-700">{formError || error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Listing…' : 'List Book'}</button>
      </form>

      <div className="mx-auto max-w-2xl space-y-3">
        <h2 className="text-2xl font-normal">My Books</h2>
        {data?.books.length === 0 && <p>Your shelf is empty. List your first book above.</p>}
        {data?.books.map((book) => (
          <div key={book.id} className="panel flex items-center gap-4 p-3">
      <BookCover
        coverUrl={book.cover_url}
        hasCover={book.has_cover}
        title={book.title}
      />  
      <p className="flex-1"><strong>{book.title}</strong> by {book.author} ({book.status})</p>
            {book.status === 'available' && (
              <button className="btn-light" onClick={() => run(`/books/${book.id}`, { method: 'DELETE' })}>Remove</button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
