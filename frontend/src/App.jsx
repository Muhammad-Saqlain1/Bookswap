// Root component: page selection, session state and protected pages.
import { useState } from 'react';
import { clearSession, getSession, saveSession } from './services/api.js';
import About from './pages/About.jsx';
import AuthForm from './components/AuthForm.jsx';
import Browse from './pages/Browse.jsx';
import Home from './pages/Home.jsx';
import MyShelf from './pages/MyShelf.jsx';
import Navbar from './components/Navbar.jsx';
import Requests from './pages/Requests.jsx';

// Pages marked private need a signed-in user.
const pages = {
  home: { label: 'Home', View: Home },
  about: { label: 'About Us', View: About },
  browse: { label: 'Browse Books', View: Browse, private: true },
  list: { label: 'List a Book', View: MyShelf, private: true },
  requests: { label: 'Exchange Requests', View: Requests, private: true },
};

export default function App() {
  const [session, setSession] = useState(getSession);
  const [page, setPage] = useState('home');
  const { View, label, private: isPrivate } = pages[page];

  const navigate = (next) => { setPage(next); window.scrollTo(0, 0); };
  const signIn = (next) => { saveSession(next); setSession(next); };
  const signOut = () => { clearSession(); setSession(null); navigate('home'); };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar pages={pages} page={page} session={session} onNavigate={navigate} onSignOut={signOut} />
      <main className="flex-1">
        {isPrivate ? (
          <div className="mx-auto max-w-6xl px-4 py-10">
            <h1 className="mb-6 text-3xl font-semibold">{session ? label : 'Sign in to continue'}</h1>
            {session ? <View /> : <AuthForm onSignIn={signIn} />}
          </div>
        ) : (
          <View onNavigate={navigate} />
        )}
      </main>
      <footer className="bg-ink py-6 text-center text-sm text-white/80">BookSwap Hub: share books, share knowledge.</footer>
    </div>
  );
}
