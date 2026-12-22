import { useState } from 'react';
import { acceptHrInvitation, loginUser, registerUser } from '../services/api';
import './auth.css';

function BrandMark() {
  return <span className="auth-mark" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="M7 8v16M25 8v16M7 16h18" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /><circle cx="16" cy="16" r="3" fill="#a9c8ff" /></svg></span>;
}

function WorkspacePreview() {
  return <div className="auth-preview" aria-hidden="true">
    <div className="preview-top"><span className="preview-dots"><i /><i /><i /></span><span>Workspace preview</span></div>
    <div className="preview-body">
      <div className="preview-title">Recruitment pipeline</div>
      <div className="preview-subtitle">A clearer view of every application</div>
      <div className="preview-rows">
        {[['Applied', '78%'], ['Screening', '55%'], ['Interview', '36%']].map(([label, width], i) => <div key={label}><span>{label}</span><div><i style={{ width, opacity: 1 - i * .16 }} /></div></div>)}
      </div>
    </div>
  </div>;
}

export default function AuthScreen({ health, onAuthenticated }) {
  const invitationToken = new URLSearchParams(window.location.search).get('token') || '';
  const [mode, setMode] = useState(window.location.pathname === '/hr-setup' ? 'invitation' : 'login');
  const [role, setRole] = useState('candidate');
  const [inviteLink, setInviteLink] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  function changeMode(next) {
    setMode(next); setError(''); setSuccess(''); setShowPassword(false); setPassword('');
  }
  async function handleSubmit(event) {
    event.preventDefault();
    setError(''); setSuccess(''); setSubmitting(true);
    try {
      if (mode === 'invitation' || (mode === 'register' && role === 'hr')) {
        let token = invitationToken;
        if (mode === 'register') {
          const value = inviteLink.trim();
          if (/^[a-f0-9]{64}$/i.test(value)) token = value;
          else { try { token = new URL(value).searchParams.get('token'); } catch { token = ''; } }
        }
        if (!token) throw new Error('Enter a valid HR invitation link from your admin.');
        await acceptHrInvitation({ token, fullName: name, username, email, password });
        setIdentifier(username); window.history.replaceState({}, '', '/'); setName('');
        changeMode('login'); setSuccess('Invitation accepted. Sign in with your HR account.');
      } else if (mode === 'register') {
        await registerUser({ name, email, username, password, role: 'candidate' });
        setIdentifier(username); changeMode('login'); setSuccess('Account created. Sign in to continue.');
      } else {
        const result = await loginUser({ identifier, password });
        onAuthenticated(result.token, { ...result.user, name: result.user.name || result.user.full_name });
      }
    } catch (err) { setError(err.message); }
    finally { setSubmitting(false); }
  }
  const registering = mode === 'register' || mode === 'invitation';
  const adminInfo = mode === 'register' && role === 'admin';
  return <main className="auth-page">
    <div className="auth-layout">
      <section className="auth-story">
        <div className="auth-brand"><BrandMark /><span>HireConnect</span></div>
        <div className="auth-story-content">
          <div className="auth-kicker"><span /> Recruitment workspace</div>
          <h1>Hiring, connected.</h1>
          <p>Bring your hiring team, candidates and recruitment workflows together in one workspace.</p>
          <WorkspacePreview />
        </div>
        <div className="auth-story-footer">Admin workspace <i /> HR dashboard <i /> Candidate portal</div>
      </section>
      <section className="auth-form-panel" aria-label="Account access">
        <div className="auth-mobile-brand"><BrandMark /> HireConnect</div>
        <div className="auth-form-heading">
          <div className="auth-form-eyebrow">HireConnect workspace</div>
          <h2>{mode === 'invitation' ? 'Accept your invitation' : mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
          <p>{mode === 'invitation' ? 'Complete your HR account setup.' : mode === 'login' ? 'Sign in to open your recruitment portal.' : 'Choose your account type to get started.'}</p>
        </div>
        {mode !== 'invitation' && <div className="auth-tabs" aria-label="Account access mode">
          <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => changeMode('login')}>Sign in</button>
          <button type="button" className={mode === 'register' ? 'active' : ''} onClick={() => changeMode('register')}>Create account</button>
        </div>}
        <form onSubmit={handleSubmit} className="auth-form">
          {registering && <label>Account role
            <select id="auth-role" value={mode === 'invitation' ? 'hr' : role} disabled={mode === 'invitation'} onChange={(e) => { setRole(e.target.value); setError(''); }}>
              <option value="candidate">Candidate</option><option value="hr">HR</option><option value="admin">Admin</option>
            </select>
          </label>}
          {adminInfo ? <div className="auth-notice"><p>Admin accounts are created by an existing admin in User Management.</p>
            <button type="button" className="auth-primary" onClick={() => changeMode('login')}>Sign in as admin</button></div> : <>
            {registering && <>
              <label>Full name<input id="auth-name" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" /></label>
              <label>Username<input id="auth-username" required minLength={3} maxLength={30} pattern="[A-Za-z0-9_]{3,30}" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Choose a username" /></label>
              <label>Email address<input id="auth-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label>
              {mode === 'register' && role === 'hr' && <label>HR invitation link<input id="auth-invite" required value={inviteLink} onChange={(e) => setInviteLink(e.target.value)} placeholder="Paste your admin’s invitation link" /></label>}
            </>}
            {mode === 'login' && <label>Username or email<input id="auth-identifier" required autoComplete="username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="Enter your username or email" /></label>}
            <label>Password<span className="auth-password">
              <input id="auth-password" type={showPassword ? 'text' : 'password'} required minLength={8} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === 'login' ? 'Enter your password' : '8+ characters, with letters and a number'} />
              <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? 'Hide' : 'Show'}</button>
            </span></label>
            {error && <p className="auth-error" role="alert">{error}</p>}
            {success && <p className="auth-success" role="status">{success}</p>}
            <button type="submit" className="auth-primary" disabled={submitting}>{submitting ? 'Please wait…' : mode === 'login' ? 'Sign in' : mode === 'invitation' ? 'Accept invitation' : 'Create account'}</button>
          </>}
        </form>
        {mode === 'invitation' && <a className="auth-back" href="/">Back to sign in</a>}
        <div className="auth-connection"><span className={health.database === 'connected' ? 'connected' : ''} /> {health.database === 'connected' ? 'Workspace connected' : health.database === 'checking' ? 'Connecting to workspace…' : 'Workspace connection unavailable'}</div>
      </section>
    </div>
  </main>;
}
