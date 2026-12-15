// Previous / page numbers / Next. Shows at most 5 page numbers around the current page.
export default function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;

  const first = Math.max(1, Math.min(page - 2, totalPages - 4));
  const last = Math.min(totalPages, first + 4);
  const numbers = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  const item = 'block border-r border-ink/15 px-3 py-2 text-leaf last:border-r-0 disabled:text-ink/30';

  return (
    <nav aria-label="Pagination">
      <ul className="inline-flex overflow-hidden rounded-md border border-ink/15 bg-white">
        <li><button className={item} disabled={page === 1} onClick={() => onChange(page - 1)}>Previous</button></li>
        {numbers.map((n) => (
          <li key={n}>
            <button
              className={`${item} ${n === page ? 'bg-action text-white' : ''}`}
              aria-current={n === page ? 'page' : undefined}
              onClick={() => onChange(n)}
            >
              {n}
            </button>
          </li>
        ))}
        <li><button className={item} disabled={page === totalPages} onClick={() => onChange(page + 1)}>Next</button></li>
      </ul>
    </nav>
  );
}
