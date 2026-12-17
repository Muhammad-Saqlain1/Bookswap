// Main App component jo pages, login session aur navigation ko control karta hai.
// React se useEffect aur useState hooks import kar rahe hain.
import { useEffect, useState } from 'react';
// API file se session ko clear, get aur save karne wale functions import kar rahe hain.
import { clearSession, getSession, saveSession } from './services/api.js';
// Tamam pages aur components ko import kar rahe hain.
import About from './pages/About.jsx';
import AuthForm from './components/AuthForm.jsx';
import Browse from './pages/Browse.jsx';
import Home from './pages/Home.jsx';
import MyShelf from './pages/MyShelf.jsx';
import Navbar from './components/Navbar.jsx';
import Requests from './pages/Requests.jsx';
// Project ke tamam pages ki details yahan define ki gayi hain.
const pages = {
  home: { label: 'Home', View: Home }, // Home page ki setting.
  about: { label: 'About Us', View: About }, // About page ki setting.
  browse: { label: 'Browse Books', View: Browse, private: true }, // Browse page sirf login user ke liye.
  list: { label: 'List a Book', View: MyShelf, private: true }, // Book list karne wala page.
  requests: { label: 'Exchange Requests', View: Requests, private: true }, // Exchange requests wala page.
};
// App ka main function start ho raha hai.
export default function App() {
  // User ka login session check karke state mein save kar rahe hain.
  const [session, setSession] = useState(getSession);
  // Default page Home set kar rahe hain.
  const [page, setPage] = useState('home');
  // Current page ka component, label aur private status hasil kar rahe hain.
  const { View, label, private: isPrivate } = pages[page];
  // Jab page change ho to scrolling animation apply hoti hai.
  useEffect(() => {
    // Main content ke sections, cards aur headings select kar rahe hain.
    const nodes = document.querySelectorAll(
      'main section, main article, main .card, main .panel, main > div > h1'
    );
    // Har selected element par reveal animation ki class add kar rahe hain.
    nodes.forEach((node) => node.classList.add('scroll-reveal'));
    // IntersectionObserver check karta hai ke element screen par nazar aa raha hai ya nahi.
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        // Jab element screen par nazar aaye to animation show hoti hai.
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          // Animation complete hone ke baad element ko dobara observe nahi karte.
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -35px 0px' });
    // Tamam selected elements par observer apply kar rahe hain.
    nodes.forEach((node) => observer.observe(node));
    // Page change hone par observer ko clean kar rahe hain.
    return () => observer.disconnect();
  }, [page]); // Ye effect sirf page change hone par dobara chalega.
  // User ko ek page se doosre page par le jane wala function.
  const navigate = (next) => {
    setPage(next); // Naya page set kar rahe hain.
    window.scrollTo(0, 0); // Page change hone par screen ko top par le ja rahe hain.
  };
  // Login successful hone par session save karne wala function.
  const signIn = (next) => {
    saveSession(next); // User ka session save kar rahe hain.
    setSession(next); // Session state update kar rahe hain.
  };
  // Logout hone par session remove karne wala function.
  const signOut = () => {
    clearSession(); // Saved session clear kar rahe hain.
    setSession(null); // Session state ko empty kar rahe hain.
    navigate('home'); // Logout ke baad Home page par bhej rahe hain.
  };
  // App ka user interface return ho raha hai.
  return (
    <div className="flex min-h-screen flex-col">
      {/* Navbar ko pages aur login session ki information de rahe hain. */}
      <Navbar
        pages={pages} // Tamam available pages Navbar ko de rahe hain.
        page={page} // Current page Navbar ko bata rahe hain.
        session={session} // Login session Navbar ko de rahe hain.
        onNavigate={navigate} // Navigation function Navbar ko de rahe hain.
        onSignOut={signOut} // Logout function Navbar ko de rahe hain.
      />
      {/* Main content ka area start ho raha hai. */}
      <main className="flex-1">
        {/* Check kar rahe hain ke current page private hai ya nahi. */}
        {isPrivate ? (
          // Private page ka content sirf login user ko show hoga.
          <div className="mx-auto max-w-6xl px-4 py-10">
            {/* Login user ko current page ka title show kar rahe hain. */}
            <h1 className="mb-6 text-3xl font-semibold">
              {session ? label : 'Sign in to continue'}
            </h1>
            {/* Login hai to page show hoga warna login form show hoga. */}
            {session ? <View /> : <AuthForm onSignIn={signIn} />}
          </div>
        ) : (
          // Public page ko bina login ke bhi show kar rahe hain.
          <View onNavigate={navigate} />
        )}
      </main>
      {/* Footer section start ho raha hai. */}
      <footer className="bg-ink py-6 text-center text-sm text-white/80">
        {/* Website ka footer message show kar rahe hain. */}
        BookSwap Hub: share books, share knowledge.
      </footer>
    </div>
  );
}
