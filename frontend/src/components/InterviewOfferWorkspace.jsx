import { useState } from 'react';
import { useLiveRefresh } from '../services/liveRefresh';
import { downloadOfferLetter, issueOffer, listApplications, listInterviews, listOffers, respondToOfferRecord, scheduleInterview, updateInterview } from '../services/api';

function localDateTime(value) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export default function InterviewOfferWorkspace({ token, role }) {
  const staff = role === 'hr' || role === 'admin';
  const [applications, setApplications] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [offers, setOffers] = useState([]);
  const [schedule, setSchedule] = useState({ application_id: '', scheduled_at: '', meeting_link: '', duration_minutes: 60, interview_type: 'Video' });
  const [offer, setOffer] = useState({ application_id: '', salary: '', expiry_date: '', start_date: '' });
  const [editing, setEditing] = useState(null);
  const [newTime, setNewTime] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  async function refresh() {
    const [nextInterviews, nextOffers, nextApplications = []] = await Promise.all([
      listInterviews(token), listOffers(token), ...(staff ? [listApplications(token)] : []),
    ]);
    setInterviews(nextInterviews);
    setOffers(nextOffers);
    setApplications(nextApplications);
    setLoaded(true);
  }

  useLiveRefresh(() => refresh().catch((err) => setError(err.message)), Boolean(token));

  async function run(action, success) {
    setBusy(true); setError(''); setMessage('');
    try { await action(); await refresh(); setMessage(success); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  function applicationOptions() {
    return <><option value="">Choose an application</option>{applications.map((item) =>
      <option key={item.id} value={item.id}>{item.candidate_name} · {item.job_title}</option>)}</>;
  }

  return <section className="interview-workspace">
    <div className="workspace-page-heading"><div className="portal-eyebrow">Recruitment</div><h1>Interviews &amp; offers</h1><p>Coordinate interviews and manage offer decisions in one place.</p></div>
    {error && <p className="workspace-error" role="alert">{error}</p>}
    {message && <p className="workspace-success" role="status">{message}</p>}
    <div className="workspace-metrics"><div><small>Upcoming interviews</small><strong>{interviews.filter((i) => ['scheduled', 'rescheduled'].includes(i.status) && new Date(i.scheduled_at) >= new Date()).length}</strong></div><div><small>Offers awaiting response</small><strong>{offers.filter((o) => o.status === 'issued').length}</strong></div></div>
    {staff && <section className="portal-panel"><h2>Schedule an interview</h2><p>Choose an application and set the interview details.</p>
      <form className="workspace-form" onSubmit={(e) => { e.preventDefault(); run(async () => {
        await scheduleInterview({ ...schedule, application_id: Number(schedule.application_id), duration_minutes: Number(schedule.duration_minutes), scheduled_at: new Date(schedule.scheduled_at).toISOString() }, token);
        setSchedule({ application_id: '', scheduled_at: '', meeting_link: '', duration_minutes: 60, interview_type: 'Video' });
      }, 'Interview scheduled.'); }}>
        <label>Application<select required value={schedule.application_id} onChange={(e) => setSchedule({ ...schedule, application_id: e.target.value })}>{applicationOptions()}</select></label>
        <label>Date and time<input required type="datetime-local" value={schedule.scheduled_at} onChange={(e) => setSchedule({ ...schedule, scheduled_at: e.target.value })} /></label>
        <label>Type<select value={schedule.interview_type} onChange={(e) => setSchedule({ ...schedule, interview_type: e.target.value })}>{['Video', 'Phone', 'In-person'].map((v) => <option key={v}>{v}</option>)}</select></label>
        <label>Duration in minutes<input type="number" min="5" max="480" required value={schedule.duration_minutes} onChange={(e) => setSchedule({ ...schedule, duration_minutes: e.target.value })} /></label>
        <label>Meeting link<input type="url" placeholder="https://..." value={schedule.meeting_link} onChange={(e) => setSchedule({ ...schedule, meeting_link: e.target.value })} /></label>
        <button type="submit" disabled={busy || !applications.length}>Schedule interview</button>
      </form>
    </section>}
    <section className="portal-panel"><h2>Interview schedule</h2><p>{interviews.length} interviews recorded.</p>
      {!loaded && <p>Loading interviews…</p>}
      {loaded && !interviews.length && <p>No interviews scheduled yet.</p>}
      <div className="workspace-records">{interviews.map((item) => <article className="workspace-record" key={item.id}>
        <div><strong>{item.job_title}</strong><p>{staff && `${item.candidate_name} · `}{new Date(item.scheduled_at).toLocaleString()} · {item.duration_minutes || 60} min · {item.interview_type || 'Video'}</p>
          {item.meeting_link && /^https?:\/\//i.test(item.meeting_link) && <a href={item.meeting_link} target="_blank" rel="noreferrer">Join meeting ↗</a>}</div>
        <span className="record-status">{item.status}</span>
        {staff && <div className="record-actions">
          {['scheduled', 'rescheduled'].includes(item.status) && <><button className="record-button" disabled={busy} onClick={() => { setEditing(item.id); setNewTime(localDateTime(item.scheduled_at)); }}>Reschedule</button>
            <button className="record-button" disabled={busy} onClick={() => run(() => updateInterview(item.id, { status: 'completed' }, token), 'Interview completed.')}>Complete</button>
            <button className="record-button danger" disabled={busy} onClick={() => { if (window.confirm('Cancel this interview?')) run(() => updateInterview(item.id, { status: 'cancelled' }, token), 'Interview cancelled.'); }}>Cancel</button></>}
        </div>}
        {editing === item.id && <form className="record-actions" onSubmit={(e) => { e.preventDefault(); run(async () => { await updateInterview(item.id, { status: 'rescheduled', scheduled_at: new Date(newTime).toISOString() }, token); setEditing(null); }, 'Interview rescheduled.'); }}>
          <label>New time <input type="datetime-local" required value={newTime} onChange={(e) => setNewTime(e.target.value)} /></label><button type="submit" disabled={busy}>Save</button><button type="button" className="record-button" onClick={() => setEditing(null)}>Close</button>
        </form>}
      </article>)}</div>
    </section>
    {staff && <section className="portal-panel"><h2>Issue an offer</h2><p>Record compensation and the proposed start date.</p>
      <form className="workspace-form" onSubmit={(e) => { e.preventDefault(); run(async () => {
        await issueOffer({ ...offer, application_id: Number(offer.application_id), salary: offer.salary === '' ? null : Number(offer.salary) }, token);
        setOffer({ application_id: '', salary: '', expiry_date: '', start_date: '' });
      }, 'Offer issued.'); }}>
        <label>Application<select required value={offer.application_id} onChange={(e) => setOffer({ ...offer, application_id: e.target.value })}>{applicationOptions()}</select></label>
        <label>Annual salary (INR)<input type="number" min="0" step="0.01" value={offer.salary} onChange={(e) => setOffer({ ...offer, salary: e.target.value })} /></label>
        <label>Start date<input type="date" value={offer.start_date} onChange={(e) => setOffer({ ...offer, start_date: e.target.value })} /></label>
        <label>Respond by<input type="date" value={offer.expiry_date} onChange={(e) => setOffer({ ...offer, expiry_date: e.target.value })} /></label>
        <button type="submit" disabled={busy || !applications.length}>Issue offer</button>
      </form>
    </section>}
    <section className="portal-panel"><h2>Offers</h2><p>{offers.length} offers recorded.</p>
      {!loaded && <p>Loading offers…</p>}
      {loaded && !offers.length && <p>No offers have been issued.</p>}
      <div className="workspace-records">{offers.map((item) => <article className="workspace-record" key={item.id}>
        <div><strong>{item.job_title}</strong><p>{staff && `${item.candidate_name} · `}{item.salary == null ? 'Salary not specified' : `${item.currency_code} ${Number(item.salary).toLocaleString()}`}</p>
          {item.start_date && <small>Starts {new Date(item.start_date).toLocaleDateString()}</small>} {item.expiry_date && <small> · Respond by {new Date(item.expiry_date).toLocaleDateString()}</small>}</div>
        <span className="record-status">{item.status}</span>
        <div className="record-actions">{item.status !== 'withdrawn' && <button className="record-button" disabled={busy} onClick={() => run(() => downloadOfferLetter(item.id, token), 'Offer letter downloaded.')}>Download letter</button>}
          {!staff && item.status === 'issued' && <><button disabled={busy} onClick={() => run(() => respondToOfferRecord(item.id, 'accepted', token), 'Offer accepted.')}>Accept</button>
            <button className="record-button danger" disabled={busy} onClick={() => { if (window.confirm('Decline this offer?')) run(() => respondToOfferRecord(item.id, 'declined', token), 'Offer declined.'); }}>Decline</button></>}
        </div>
      </article>)}</div>
    </section>
  </section>;
}
