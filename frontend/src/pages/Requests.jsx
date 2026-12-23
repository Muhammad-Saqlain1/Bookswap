// Exchange Requests: pending requests on top, everything already handled below.
import { useState } from 'react';
import BookCover from '../components/BookCover.jsx';
import { useApi } from '../hooks/useApi.js';

// Which buttons to show; the server enforces the same rules.
function actionsFor({ incoming, status, listing_type: type }) {
  if (status === 'pending') return incoming ? ['accept', 'reject'] : ['cancel'];
  return incoming && status === 'accepted' && type === 'lend' ? ['return'] : [];
}

const actionButtons = {
  accept: ['Accept', 'btn-success'],
  reject: ['Reject', 'btn-danger'],
  cancel: ['Cancel request', 'btn-light'],
  return: ['Mark returned', 'btn-light'],
};

// Request status ke mutabiq badge ka rang, text aur user label tayyar karo
function describe(r) {
  const other = r.incoming ? r.requester : r.owner;
  const lending = r.incoming ? 'Lent To' : 'Borrowed From';
  const asking = r.incoming ? 'Requested By' : 'Requested From';

  if (r.status === 'pending') return { text: 'Pending', badge: 'bg-warning text-ink', party: asking, other };
  if (r.status === 'rejected') return { text: 'Rejected', badge: 'bg-danger text-white', party: asking, other };
  if (r.status === 'cancelled') return { text: 'Cancelled', badge: 'bg-ink/60 text-white', party: asking, other };
  if (r.status === 'returned') return { text: 'Returned', badge: 'bg-success text-white', party: lending, other, done: true };
  if (r.listing_type === 'exchange') return { text: 'Completed', badge: 'bg-success text-white', party: 'Exchanged With', other, done: true };
  return { text: 'On loan', badge: 'bg-action text-white', party: lending, other, done: true };
}

// Ek book request ka card dikhane wala component
function RequestCard({ request: r, run }) {
  const [open, setOpen] = useState(false);
  const { text, badge, party, other, done } = describe(r);
  const actions = actionsFor(r);

  return (
    <article className={`panel flex flex-wrap items-start gap-5 p-4 ${done ? 'bg-completed' : ''}`}>
      <BookCover
       coverUrl={r.cover_url}
       hasCover={r.has_cover}
       title={r.title}
    />

      <div className="min-w-0 flex-1 space-y-1">
        <h3 className="text-xl font-normal">{r.title}</h3>
        <p><strong>{party}:</strong> {other}</p>
        {r.offered_title && <p><strong>In exchange for:</strong> {r.offered_title}</p>}
        <p>
          <strong>Exchange Status:</strong>{' '}
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${badge}`}>{text}</span>
          {r.due_date && <span className="ml-2 text-sm">Due {r.due_date}</span>}
        </p>
        {open && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 pt-2 text-sm">
            <dt className="font-semibold">Owner</dt><dd>{r.owner}</dd>
            <dt className="font-semibold">Requested by</dt><dd>{r.requester}</dd>
            <dt className="font-semibold">Type</dt><dd>{r.listing_type === 'exchange' ? 'Exchange' : 'Lend'}</dd>
            <dt className="font-semibold">Requested on</dt><dd>{r.requested_on}</dd>
          </dl>
        )}
      </div>

      <div className="flex gap-2">
        {actions.map((action) => (
          <button
            key={action} className={actionButtons[action][1]}
            onClick={() => run(`/requests/${r.id}`, { method: 'PATCH', body: { action } })}
          >
            {actionButtons[action][0]}
          </button>
        ))}
        {r.status !== 'pending' && (
          <button className="btn-light" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? 'Hide Details' : 'View Details'}
          </button>
        )}
      </div>
    </article>
  );
}

export default function Requests() {
  const { data, error, run } = useApi('/requests');
  const pending = data?.requests.filter((r) => r.status === 'pending') ?? [];
  const handled = data?.requests.filter((r) => r.status !== 'pending') ?? [];

  return (
    <section className="space-y-10">
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {!data && !error && <p>Loading requests…</p>}

      {data && (
        <>
          <div className="space-y-3">
            <h2 className="text-3xl font-normal">Pending Requests</h2>
            {pending.length === 0 && <p>No pending requests. Find a book under Browse Books.</p>}
            {pending.map((r) => <RequestCard key={r.id} request={r} run={run} />)}
          </div>

          <div className="space-y-3">
            <h2 className="text-3xl font-normal">Completed Requests</h2>
            {handled.length === 0 && <p>Nothing completed yet.</p>}
            {handled.map((r) => <RequestCard key={r.id} request={r} run={run} />)}
          </div>
        </>
      )}
    </section>
  );
}
