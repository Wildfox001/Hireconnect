import { useState } from 'react';
import { changePassword, deleteAccount, saveUsername } from '../services/api';
import { readPreferences, savePreferences } from '../services/preferences';

export default function AccountSettings({ user, token, onUpdate, onSignOut }) {
  const [username, setUsername] = useState(user.username || '');
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
  const [deleteForm, setDeleteForm] = useState({ password: '', confirmation: '' });
  const [showDelete, setShowDelete] = useState(false);
  const [preferences, setPreferences] = useState(readPreferences);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);

  async function run(action, success) {
    setBusy(true); setFeedback({ type: '', text: '' });
    try { await action(); if (success) setFeedback({ type: 'success', text: success }); }
    catch (error) { setFeedback({ type: 'error', text: error.message }); }
    finally { setBusy(false); }
  }
  function saveName(e) {
    e.preventDefault();
    run(async () => {
      const result = await saveUsername(username, token);
      setUsername(result.username); onUpdate(result.username);
    }, 'Username saved.');
  }
  function savePassword(e) {
    e.preventDefault();
    if (passwords.next !== passwords.confirm) {
      setFeedback({ type: 'error', text: 'New passwords do not match.' }); return;
    }
    run(async () => { await changePassword(passwords.current, passwords.next, token); onSignOut(); });
  }
  function removeAccount(e) {
    e.preventDefault();
    run(async () => { await deleteAccount(deleteForm.password, deleteForm.confirmation, token); onSignOut(); });
  }
  function togglePreference(key) {
    const next = { ...preferences, [key]: !preferences[key] };
    try { savePreferences(next); setPreferences(next); setFeedback({ type: 'success', text: 'Display preference saved on this browser.' }); }
    catch { setFeedback({ type: 'error', text: 'Could not save browser preferences.' }); }
  }

  return <section className="account-settings">
    <div className="workspace-page-heading"><div className="portal-eyebrow">Your account</div><h1>Account settings</h1><p>Manage your sign-in details, display preferences and account access.</p></div>
    {feedback.text && <p role={feedback.type === 'error' ? 'alert' : 'status'} className={feedback.type === 'error' ? 'workspace-error' : 'workspace-success'}>{feedback.text}</p>}
    <div className="portal-panel account-summary"><span className="account-avatar">{String(user.name || user.username || '?')[0].toUpperCase()}</span><div><strong>{user.name || user.username}</strong><p>{user.email} · {user.role.toUpperCase()}</p></div></div>
    <div className="account-grid">
      <section className="portal-panel"><h2>Sign-in identity</h2><p>Use your username or email to sign in.</p>
        <form className="account-form" onSubmit={saveName}>
          <label>Username<input required minLength={3} maxLength={30} pattern="[A-Za-z0-9_]{3,30}" value={username} onChange={(e) => setUsername(e.target.value)} /></label>
          <small>3–30 letters, numbers or underscores.</small>
          <button type="submit" disabled={busy || username === user.username}>Save username</button>
        </form>
      </section>
      <section className="portal-panel"><h2>Display preferences</h2><p>Saved on this browser.</p>
        <label className="preference-row"><span><strong>Compact layout</strong><small>Reduce spacing in workspace cards.</small></span><input type="checkbox" checked={preferences.compact} onChange={() => togglePreference('compact')} /></label>
        <label className="preference-row"><span><strong>Reduce motion</strong><small>Turn off interface animations.</small></span><input type="checkbox" checked={preferences.reducedMotion} onChange={() => togglePreference('reducedMotion')} /></label>
      </section>
      <section className="portal-panel"><h2>Change password</h2><p>Changing your password signs out all active sessions.</p>
        <form className="account-form" onSubmit={savePassword}>
          <label>Current password<input type="password" autoComplete="current-password" required value={passwords.current} onChange={(e) => setPasswords({ ...passwords, current: e.target.value })} /></label>
          <label>New password<input type="password" autoComplete="new-password" required value={passwords.next} onChange={(e) => setPasswords({ ...passwords, next: e.target.value })} /></label>
          <small>Use 8–72 bytes with uppercase, lowercase and a number.</small>
          <label>Confirm new password<input type="password" autoComplete="new-password" required value={passwords.confirm} onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })} /></label>
          <button type="submit" disabled={busy}>Change password</button>
        </form>
      </section>
      <section className="portal-panel"><h2>Session</h2><p>Sign out of this browser when you finish using HireConnect.</p>
        <button type="button" className="account-outline" onClick={onSignOut}>Sign out</button>
      </section>
    </div>
    <section className="portal-panel account-danger"><h2>Delete account</h2><p>Remove your sign-in access, profile details and uploaded resumes. Historical recruitment and audit records are retained with your account identity removed.</p>
      {!showDelete ? <button type="button" className="account-delete" onClick={() => setShowDelete(true)}>Delete my account</button> :
        <form className="account-form" onSubmit={removeAccount}>
          <label>Current password<input type="password" autoComplete="current-password" required value={deleteForm.password} onChange={(e) => setDeleteForm({ ...deleteForm, password: e.target.value })} /></label>
          <label>Type DELETE to confirm<input required value={deleteForm.confirmation} onChange={(e) => setDeleteForm({ ...deleteForm, confirmation: e.target.value })} /></label>
          <div className="record-actions"><button type="submit" className="account-delete" disabled={busy || deleteForm.confirmation !== 'DELETE'}>Permanently delete account</button>
            <button type="button" className="account-outline" onClick={() => { setShowDelete(false); setDeleteForm({ password: '', confirmation: '' }); }}>Cancel</button></div>
        </form>}
    </section>
  </section>;
}
