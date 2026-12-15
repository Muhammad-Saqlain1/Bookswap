// Top navigation with a mobile menu.
import { useState } from 'react';

export default function Navbar({ pages, page, session, onNavigate, onSignOut }) {
  const [open, setOpen] = useState(false);
  // Changes page and closes the mobile menu.
  const go = (key) => { setOpen(false); onNavigate(key); };
  const link = 'rounded-lg px-3 py-2 text-left hover:bg-white/15';

  return (
    <header className="brand-gradient sticky top-0 z-10 shadow-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between px-4 py-3">
        <button className="text-xl font-bold" onClick={() => go('home')}>📚 BookSwap Hub</button>
        <button className="rounded-lg border border-white/60 px-3 py-1 lg:hidden" aria-expanded={open} onClick={() => setOpen(!open)}>
          Menu
        </button>
        <nav className={`${open ? 'flex' : 'hidden'} w-full flex-col gap-1 lg:flex lg:w-auto lg:flex-row`}>
          {Object.entries(pages).map(([key, { label }]) => (
            <button key={key} aria-current={key === page ? 'page' : undefined} className={`${link} ${key === page ? 'bg-white/20 font-semibold' : ''}`} onClick={() => go(key)}>
              {label}
            </button>
          ))}
          {session && <button className={link} onClick={() => { setOpen(false); onSignOut(); }}>Sign out</button>}
        </nav>
      </div>
    </header>
  );
}
