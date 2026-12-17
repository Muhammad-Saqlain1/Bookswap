// Top navigation with a mobile menu.
import { useEffect, useRef, useState } from 'react';

export default function Navbar({ pages, page, session, onNavigate, onSignOut }) {
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const lastY = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      if (y < 24) setCompact(false);
      else if (y > lastY.current + 3) setCompact(true);
      else if (y < lastY.current - 3) setCompact(false);
      lastY.current = y;
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const go = (key) => {
    setOpen(false);
    onNavigate(key);
  };

  const link = 'rounded-lg px-3 py-2 text-left hover:bg-white/15';

  return (
    <header className={`brand-gradient sticky top-0 z-50 shadow-md transition-all duration-300 ${compact ? 'nav-compact' : 'nav-expanded'}`}>
      <div className="nav-inner mx-auto flex max-w-6xl flex-wrap items-center justify-between px-4">
        <button className="nav-brand text-xl font-bold transition-all duration-300" onClick={() => go('home')}>
          📚 BookSwap Hub
        </button>

        <button
          className="rounded-lg border border-white/60 px-3 py-1 lg:hidden"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          Menu
        </button>

        <nav className={`${open ? 'flex' : 'hidden'} w-full flex-col gap-1 lg:flex lg:w-auto lg:flex-row`}>
          {Object.entries(pages).map(([key, { label }]) => (
            <button
              key={key}
              aria-current={key === page ? 'page' : undefined}
              className={`${link} ${key === page ? 'bg-white/20 font-semibold' : ''}`}
              onClick={() => go(key)}
            >
              {label}
            </button>
          ))}
          {session && (
            <button className={link} onClick={() => { setOpen(false); onSignOut(); }}>
              Sign out
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}