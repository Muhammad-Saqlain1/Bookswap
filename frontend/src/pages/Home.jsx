// Home page: hero, live stats and how it works.
import { useApi } from '../hooks/useApi.js';

const impact = [
  { key: 'shared', label: 'Books Shared', icon: '📖' },
  { key: 'users', label: 'Users Joined', icon: '👥' },
  { key: 'exchanges', label: 'Exchange Requests', icon: '🔄' },
];

const steps = [
  ['List your book', 'Add the title and choose to lend or exchange it.'],
  ['Send a request', 'Find a book you like and ask its owner.'],
  ['Share and read', 'Once the owner accepts, arrange the handover.'],
];

export default function Home({ onNavigate }) {
  // Real totals from the database.
  const { data, error } = useApi('/stats');

  return (
    <>
      <section className="brand-gradient px-4 py-20 text-center sm:py-28">
        <h1 className="text-4xl font-bold drop-shadow-sm sm:text-5xl">Find, Swap &amp; Discover Books</h1>
        <p className="mt-4 text-lg sm:text-xl">A smart way to exchange books with readers in your community.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button className="btn text-lg" onClick={() => onNavigate('browse')}>Explore Books</button>
          <button className="rounded-lg border border-white px-5 py-2.5 text-lg transition hover:bg-white hover:text-ink" onClick={() => onNavigate('list')}>
            List Your Book
          </button>
        </div>
      </section>

      <section className="px-4 py-14 text-center">
        <h2 className="text-3xl font-semibold">📊 Our Impact</h2>
        <p className="mt-2 text-ink/70">{error ? 'Stats are unavailable right now.' : 'Live numbers from BookSwap Hub'}</p>
        <dl className="mx-auto mt-6 grid max-w-4xl gap-6 sm:grid-cols-3">
          {impact.map(({ key, label, icon }) => (
            <div key={key} className="flex flex-col-reverse">
              <dt>{label}</dt>
              <dd className="text-3xl font-medium">{data?.[key] ?? '–'} <span aria-hidden="true">{icon}</span></dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="bg-white px-4 py-14">
        <h2 className="text-center text-3xl font-semibold">How it works</h2>
        <ol className="mx-auto mt-8 grid max-w-5xl gap-6 md:grid-cols-3">
          {steps.map(([title, text], index) => (
            <li key={title} className="card text-center">
              <span className="brand-gradient mx-auto mb-3 grid size-10 place-items-center rounded-full font-semibold">{index + 1}</span>
              <h3 className="text-lg font-semibold">{title}</h3>
              <p className="mt-1 text-ink/70">{text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
