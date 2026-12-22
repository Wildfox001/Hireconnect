import { useEffect, useState } from 'react';
import { getCandidateProfile, saveCandidateProfile } from '../services/api';

const field = { display: 'grid', gap: 6, color: '#475569', fontSize: 14 };
const control = { padding: '10px 12px', background: '#f1f5f9', color: '#24344d', border: '1px solid #cbd5e1', borderRadius: 6 };

export default function CandidateProfile({ token, onSaved }) {
  const [profile, setProfile] = useState({ name: '', email: '', education: '', skills: '', experience_years: '', current_location: '', portfolio_url: '', linkedin_url: '' });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getCandidateProfile(token).then((data) => setProfile({ ...profile, ...data, experience_years: data.experience_years ?? '' }))
      .catch((err) => setError(err.message));
  }, [token]);

  async function save(event) {
    event.preventDefault();
    setBusy(true); setError(''); setMessage('');
    try {
      const next = await saveCandidateProfile(profile, token);
      setProfile((current) => ({ ...current, ...next, experience_years: next.experience_years ?? '' }));
      onSaved?.(next);
      setMessage('Profile saved.');
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  const update = (key) => (event) => setProfile((current) => ({ ...current, [key]: event.target.value }));
  return (
    <section style={{ maxWidth: 820, margin: '0 auto', background: '#ffffff', border: '1px solid #dce4ef', borderRadius: 16, padding: 26 }}>
      <div className="workspace-page-heading"><div className="portal-eyebrow">Candidate workspace</div>
      <h1>Candidate profile</h1><p>Keep your details up to date for hiring teams.</p></div>
      {error && <p role="alert" style={{ color: '#b91c1c' }}>{error}</p>}
      {message && <p role="status" style={{ color: '#166534' }}>{message}</p>}
      <form onSubmit={save} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
        <label style={field}>Full name<input required maxLength={150} style={control} value={profile.name || ''} onChange={update('name')} /></label>
        <label style={field}>Email<input readOnly style={control} value={profile.email || ''} /></label>
        <label style={field}>Education<input style={control} value={profile.education || ''} onChange={update('education')} /></label>
        <label style={field}>Experience (years)<input type="number" min="0" max="80" step="0.5" style={control} value={profile.experience_years} onChange={update('experience_years')} /></label>
        <label style={field}>Location<input style={control} value={profile.current_location || ''} onChange={update('current_location')} /></label>
        <label style={field}>Skills<textarea rows="3" style={control} value={profile.skills || ''} onChange={update('skills')} /></label>
        <label style={field}>Portfolio URL<input type="url" style={control} value={profile.portfolio_url || ''} onChange={update('portfolio_url')} /></label>
        <label style={field}>LinkedIn URL<input type="url" style={control} value={profile.linkedin_url || ''} onChange={update('linkedin_url')} /></label>
        <button type="submit" disabled={busy} style={{ gridColumn: '1 / -1', padding: 11 }}>{busy ? 'Saving…' : 'Save profile'}</button>
      </form>
    </section>
  );
}
