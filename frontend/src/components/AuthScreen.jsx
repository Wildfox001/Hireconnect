import React, { useState } from 'react';
import { acceptHrInvitation, loginUser, registerUser } from '../services/api';

const inputStyle = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '0.6rem 0.75rem',
  background: '#1f2937',
  color: '#f3f4f6',
  border: '1px solid #374151',
  borderRadius: '6px',
  fontSize: '0.95rem',
};

const AuthScreen = ({ health, onAuthenticated }) => {
  const invitationToken = new URLSearchParams(window.location.search).get('token') || '';
  const [mode, setMode] = useState(window.location.pathname === '/hr-setup' ? 'invitation' : 'login');
  const [role, setRole] = useState('candidate');
  const [inviteLink, setInviteLink] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      if (mode === 'invitation' || (mode === 'register' && role === 'hr')) {
        let token = invitationToken;
        if (mode === 'register') {
          const value = inviteLink.trim();
          if (/^[a-f0-9]{64}$/i.test(value)) token = value;
          else {
            try { token = new URL(value).searchParams.get('token'); } catch { token = ''; }
          }
        }
        if (!token) throw new Error('Enter a valid HR invitation link from your admin.');
        await acceptHrInvitation({ token, fullName: name, username, email, password });
        setIdentifier(username);
        window.history.replaceState({}, '', '/');
        setName('');
        setPassword('');
        setMode('login');
        setSuccess('Invitation accepted. Sign in with your new HR account.');
      } else if (mode === 'register') {
        await registerUser({ name, email, username, password, role: 'candidate' });
        setIdentifier(username);
        setMode('login');
        setPassword('');
        setSuccess('Account created. Sign in with your new account.');
      } else {
        const result = await loginUser({ identifier, password });
        onAuthenticated(result.token, { ...result.user, name: result.user.name || result.user.full_name });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
      <div style={{ width: '100%', maxWidth: '420px', background: '#111827', border: '1px solid #1f2937', borderRadius: '12px', padding: '2rem' }}>
        <div style={{ marginBottom: '1.5rem' }}>
          <h1 style={{ margin: 0, fontSize: '1.5rem' }}>Smart Recruitment &amp; ATS</h1>
          <p style={{ margin: '0.35rem 0 0', color: '#9ca3af', fontSize: '0.88rem' }}>
            {mode === 'invitation' ? 'Accept your HR invitation' : mode === 'login' ? 'Sign in to your account' : 'Create your ATS account'} &middot; DB:{' '}
            <strong style={{ color: health.database === 'connected' ? '#34d399' : '#f87171' }}>
              {health.database}
            </strong>
          </p>
        </div>

        {mode !== 'invitation' && <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', background: '#030712', padding: '0.3rem', borderRadius: '8px' }}>
          <button
            type="button"
            onClick={() => { setMode('login'); setError(''); setSuccess(''); }}
            style={{
              flex: 1,
              padding: '0.5rem',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              background: mode === 'login' ? '#0284c7' : 'transparent',
              color: '#f3f4f6',
              fontWeight: 600,
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError(''); setSuccess(''); }}
            style={{
              flex: 1,
              padding: '0.5rem',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              background: mode === 'register' ? '#0284c7' : 'transparent',
              color: '#f3f4f6',
              fontWeight: 600,
            }}
          >
            Create Account
          </button>
        </div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {(mode === 'register' || mode === 'invitation') && <div>
            <label htmlFor="auth-role" style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.85rem', color: '#9ca3af' }}>Account role</label>
            <select id="auth-role" value={mode === 'invitation' ? 'hr' : role} disabled={mode === 'invitation'} onChange={(e) => { setRole(e.target.value); setError(''); }} style={inputStyle}>
              <option value="candidate">Candidate</option>
              <option value="hr">HR</option>
              <option value="admin">Admin</option>
            </select>
          </div>}

          {mode === 'register' && role === 'admin' ? <div>
            <p>Admin accounts must be created by an existing admin in Admin Console.</p>
            <button type="button" onClick={() => { setMode('login'); setError(''); }}>Sign in as admin</button>
          </div> : <>
          {(mode === 'register' || mode === 'invitation') && (
            <div>
              <label htmlFor="auth-name" style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.85rem', color: '#9ca3af' }}>
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                style={inputStyle}
              />
            </div>
          )}

          {(mode === 'register' || mode === 'invitation') && <div>
            <label htmlFor="auth-username" style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.85rem', color: '#9ca3af' }}>Username</label>
            <input id="auth-username" required minLength={3} maxLength={30} pattern="[A-Za-z0-9_]{3,30}" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Choose a username" style={inputStyle} />
            <small style={{ color: '#9ca3af' }}>3–30 letters, numbers or underscores.</small>
          </div>}

          {(mode === 'register' || mode === 'invitation') && <div>
            <label htmlFor="auth-email" style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.85rem', color: '#9ca3af' }}>
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              style={inputStyle}
            />
          </div>}

          {mode === 'register' && role === 'hr' && <div>
            <label htmlFor="auth-invite" style={{ display: 'block', marginBottom: '0.3rem', color: '#9ca3af' }}>HR invitation link</label>
            <input id="auth-invite" required value={inviteLink} onChange={(e) => setInviteLink(e.target.value)} placeholder="Paste the link from your admin" style={inputStyle} />
          </div>}

          {mode === 'login' && <div>
            <label htmlFor="auth-identifier" style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.85rem', color: '#9ca3af' }}>Username or email</label>
            <input id="auth-identifier" type="text" required autoComplete="username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="Enter username or email" style={inputStyle} />
          </div>}

          <div>
            <label htmlFor="auth-password" style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.85rem', color: '#9ca3af' }}>
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="8+ characters with uppercase, lowercase, and a number"
              style={inputStyle}
            />
          </div>

          {success && <p role="status" style={{ margin: 0, color: '#34d399', fontSize: '0.9rem' }}>{success}</p>}
          {error && (
            <p style={{ margin: 0, color: '#f87171', fontSize: '0.9rem' }}>{error}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            style={{
              marginTop: '0.25rem',
              padding: '0.65rem 1rem',
              background: '#0284c7',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              fontSize: '0.95rem',
              fontWeight: 600,
              cursor: submitting ? 'not-allowed' : 'pointer',
              opacity: submitting ? 0.7 : 1,
            }}
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : mode === 'invitation' ? 'Accept invitation' : 'Create Account'}
          </button>
          </>}
        </form>
        {mode === 'invitation' && <a href="/" style={{ display: 'inline-block', marginTop: 16 }}>Back to sign in</a>}
      </div>
    </div>
  );
};

export default AuthScreen;
