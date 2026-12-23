// Login and registration form.
import { useState } from 'react';
import { api } from '../services/api.js';

export default function AuthForm({ onSignIn }) {
  const [isNew, setIsNew] = useState(false);//check new login or perivous.
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);//loding show.

  // Page reload roko, loading shuru karo, aur error saaf karo
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    // Form data nikal kar login/register API par bhejo; agar fail ho toh error dikhao aur loading roko
    try {
      const body = Object.fromEntries(new FormData(event.target));
      onSignIn(await api(`/auth/${isNew ? 'register' : 'login'}`, { method: 'POST', body }));
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card mx-auto max-w-sm space-y-3">
      <p>Lend, borrow and swap books with your community.</p>
      {isNew && <input className="field" name="name" placeholder="Name" minLength={2} required />}
      {isNew && <label className="flex gap-2"><input type="checkbox" name="isStudent" />I am a student</label>}
      <input className="field" name="email" type="email" placeholder="Email" required />
      <input className="field" name="password" type="password" placeholder="Password (8+ characters)" minLength={8} required />
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <button className="btn w-full" disabled={busy}>{isNew ? 'Create account' : 'Sign in'}</button>
      <button type="button" className="text-sm underline" onClick={() => setIsNew(!isNew)}>
        {isNew ? 'I already have an account' : 'Create a new account'}
      </button>
    </form>
  );
}
