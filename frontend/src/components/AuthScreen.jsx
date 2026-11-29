import React, { useState } from 'react';
import { loginUser, registerUser } from '../services/api';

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
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('candidate');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const result =
        mode === 'login'
          ? await loginUser({ email, password })
          : await registerUser({ name, email, password, role });
      onAuthenticated(result.token, result.user);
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
            {mode === 'login' ? 'Sign in to your account' : 'Create your ATS account'} &middot; DB:{' '}
            <strong style={{ color: health.database === 'connected' ? '#34d399' : '#f87171' }}>
              {health.database}
            </strong>
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', background: '#030712', padding: '0.3rem', borderRadius: '8px' }}>
          <button
            type="button"
            onClick={() => { setMode('login'); setError(''); }}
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
            onClick={() => { setMode('register'); setError(''); }}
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
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {mode === 'register' && (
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

          <div>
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
          </div>

          <div>
            <label htmlFor="auth-password" style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.85rem', color: '#9ca3af' }}>
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              style={inputStyle}
            />
          </div>

          {mode === 'register' && (
            <div>
              <label htmlFor="auth-role" style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.85rem', color: '#9ca3af' }}>
                Account Role
              </label>
              <select
                id="auth-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                style={inputStyle}
              >
                <option value="candidate">Candidate (Apply for jobs &amp; upload resumes)</option>
                <option value="hr">HR / Recruiter (Manage jobs, pipeline &amp; analytics)</option>
                <option value="admin">Admin (Full access)</option>
              </select>
            </div>
          )}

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
                : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AuthScreen;
