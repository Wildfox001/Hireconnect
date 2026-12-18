import { useEffect, useState } from 'react';
import { issueOffer, listApplications, listInterviews, listOffers, respondToOfferRecord, scheduleInterview, updateInterview } from '../services/api';

const card = { background: '#111827', border: '1px solid #263244', borderRadius: 10, padding: 18, marginBottom: 14 };
const field = { padding: '9px 10px', background: '#1f2937', color: '#f3f4f6', border: '1px solid #374151', borderRadius: 6 };

export default function InterviewOfferWorkspace({ token, role }) {
  const staff = role === 'hr' || role === 'admin';
  const [applications, setApplications] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [offers, setOffers] = useState([]);
  const [schedule, setSchedule] = useState({ application_id: '', scheduled_at: '', meeting_link: '' });
  const [offer, setOffer] = useState({ application_id: '', salary: '', expiry_date: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function refresh() {
    const tasks = [listInterviews(token), listOffers(token)];
    if (staff) tasks.push(listApplications(token));
    const [nextInterviews, nextOffers, nextApplications = []] = await Promise.all(tasks);
    setInterviews(nextInterviews);
    setOffers(nextOffers);
    setApplications(nextApplications);
    setSchedule((current) => ({ ...current, application_id: current.application_id || String(nextApplications[0]?.id || '') }));
    setOffer((current) => ({ ...current, application_id: current.application_id || String(nextApplications[0]?.id || '') }));
  }

  useEffect(() => {
    refresh().catch((err) => setError(err.message));
  }, [token, role]);

  async function run(action, successMessage) {
    setBusy(true); setError(''); setMessage('');
    try { await action(); await refresh(); setMessage(successMessage); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return (
    <section>
      <h2>Interviews &amp; offers</h2>
      <p style={{ color: '#9ca3af' }}>Schedule interviews and manage offers through the recruitment pipeline.</p>
      {error && <p role="alert" style={{ color: '#fca5a5' }}>{error}</p>}
      {message && <p role="status" style={{ color: '#86efac' }}>{message}</p>}

      {staff && <div style={card}>
        <h3>Schedule an interview</h3>
        <form onSubmit={(event) => { event.preventDefault(); run(async () => { await scheduleInterview({ ...schedule, application_id: Number(schedule.application_id) }, token); setSchedule((current) => ({ ...current, scheduled_at: '', meeting_link: '' })); }, 'Interview scheduled.'); }} style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <select required style={field} value={schedule.application_id} onChange={(event) => setSchedule({ ...schedule, application_id: event.target.value })}>
            <option value="">Choose candidate application</option>
            {applications.map((item) => <option key={item.id} value={item.id}>{item.candidate_name} · {item.job_title}</option>)}
          </select>
          <input required type="datetime-local" style={field} value={schedule.scheduled_at} onChange={(event) => setSchedule({ ...schedule, scheduled_at: event.target.value })} />
          <input style={field} placeholder="Meeting link (optional)" value={schedule.meeting_link} onChange={(event) => setSchedule({ ...schedule, meeting_link: event.target.value })} />
          <button disabled={busy || !applications.length}>Schedule</button>
        </form>
      </div>}

      <div style={card}>
        <h3>Interview schedule ({interviews.length})</h3>
        {interviews.map((item) => <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', padding: '10px 0', borderTop: '1px solid #263244', flexWrap: 'wrap' }}>
          <div><strong>{item.job_title}</strong><div style={{ color: '#9ca3af' }}>{staff ? `${item.candidate_name} · ` : ''}{new Date(item.scheduled_at).toLocaleString()} · {item.duration_minutes || 60} min</div>{item.meeting_link && <a href={item.meeting_link} target="_blank" rel="noreferrer">Join meeting</a>}</div>
          <span>{item.status}</span>
          {staff && <select aria-label={`Update interview ${item.id}`} style={field} value={item.status} disabled={busy} onChange={(event) => run(() => updateInterview(item.id, { status: event.target.value }, token), 'Interview updated.')}>
            {['scheduled', 'rescheduled', 'completed', 'cancelled', 'no_show'].map((status) => <option key={status}>{status}</option>)}
          </select>}
        </div>)}
        {interviews.length === 0 && <p style={{ color: '#9ca3af' }}>No interviews scheduled yet.</p>}
      </div>

      {staff && <div style={card}>
        <h3>Issue an offer</h3>
        <form onSubmit={(event) => { event.preventDefault(); run(async () => { await issueOffer({ ...offer, application_id: Number(offer.application_id), salary: offer.salary === '' ? null : Number(offer.salary) }, token); setOffer((current) => ({ ...current, salary: '', expiry_date: '' })); }, 'Offer issued.'); }} style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <select required style={field} value={offer.application_id} onChange={(event) => setOffer({ ...offer, application_id: event.target.value })}>
            <option value="">Choose candidate application</option>
            {applications.map((item) => <option key={item.id} value={item.id}>{item.candidate_name} · {item.job_title}</option>)}
          </select>
          <input type="number" min="0" step="0.01" style={field} placeholder="Annual salary (INR)" value={offer.salary} onChange={(event) => setOffer({ ...offer, salary: event.target.value })} />
          <input type="date" style={field} value={offer.expiry_date} onChange={(event) => setOffer({ ...offer, expiry_date: event.target.value })} />
          <button disabled={busy || !applications.length}>Issue offer</button>
        </form>
      </div>}

      <div style={card}>
        <h3>Offers ({offers.length})</h3>
        {offers.map((item) => <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', padding: '10px 0', borderTop: '1px solid #263244', flexWrap: 'wrap' }}>
          <div><strong>{item.job_title}</strong><div style={{ color: '#9ca3af' }}>{staff ? `${item.candidate_name} · ` : ''}{item.salary == null ? 'Salary not specified' : `${item.currency_code} ${Number(item.salary).toLocaleString()}`} · {item.status}</div>{item.expiry_date && <small>Expires {new Date(item.expiry_date).toLocaleDateString()}</small>}</div>
          {!staff && item.status === 'issued' && <div style={{ display: 'flex', gap: 8 }}><button disabled={busy} onClick={() => run(() => respondToOfferRecord(item.id, 'accepted', token), 'Offer accepted.')}>Accept</button><button disabled={busy} onClick={() => run(() => respondToOfferRecord(item.id, 'declined', token), 'Offer declined.')}>Decline</button></div>}
        </div>)}
        {offers.length === 0 && <p style={{ color: '#9ca3af' }}>No offers have been issued.</p>}
      </div>
    </section>
  );
}
