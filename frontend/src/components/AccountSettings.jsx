import { useState } from 'react';
import { saveUsername } from '../services/api';

export default function AccountSettings({ user, token, onUpdate }) {
  const [username, setUsername] = useState(user.username || '');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function save(event) {
    event.preventDefault();
    setBusy(true); setMessage(''); setError('');
    try {
      const result = await saveUsername(username, token);
      setUsername(result.username);
      onUpdate(result.username);
      setMessage('Username saved. You can use it to sign in.');
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return <section style={{ maxWidth: 520, background: '#111827', border: '1px solid #263244', borderRadius: 10, padding: 22 }}>
    <h2>Account settings</h2>
    <p>{user.email} · {user.role}</p>
    <form onSubmit={save} style={{ display: 'grid', gap: 12 }}>
      <label htmlFor="account-username">Username</label>
      <input id="account-username" required minLength={3} maxLength={30} pattern="[A-Za-z0-9_]{3,30}" value={username} onChange={(event) => setUsername(event.target.value)} style={{ padding: 10, background: '#1f2937', color: '#f3f4f6', border: '1px solid #374151', borderRadius: 6 }} />
      <small>3–30 letters, numbers or underscores.</small>
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      <button disabled={busy}>Save username</button>
    </form>
  </section>;
}
