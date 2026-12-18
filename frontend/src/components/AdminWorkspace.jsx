import { useEffect, useState } from 'react';
import {
  adminCreateCompany,
  adminCreateAdmin,
  adminCreateHrInvitation,
  adminListInvitations,
  adminListCompanies,
  adminListUsers,
  adminRevokeInvitation,
  adminUpdateUserStatus,
} from '../services/api';

const panel = { background: '#111827', border: '1px solid #263244', borderRadius: 10, padding: 20, marginBottom: 18 };
const field = { padding: '9px 11px', background: '#1f2937', color: '#f3f4f6', border: '1px solid #374151', borderRadius: 6 };

export default function AdminWorkspace({ token }) {
  const [users, setUsers] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [companyName, setCompanyName] = useState('');
  const [admin, setAdmin] = useState({ fullName: '', username: '', email: '', password: '' });
  const [invite, setInvite] = useState({ email: '', companyId: '' });
  const [inviteUrl, setInviteUrl] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function refresh() {
    const [nextUsers, nextCompanies, nextInvitations] = await Promise.all([adminListUsers(token), adminListCompanies(token), adminListInvitations(token)]);
    setUsers(nextUsers);
    setCompanies(nextCompanies);
    setInvitations(nextInvitations);
    setInvite((current) => ({ ...current, companyId: current.companyId || String(nextCompanies[0]?.id || '') }));
  }

  useEffect(() => {
    refresh().catch((err) => setError(err.message));
  }, [token]);

  async function submit(action) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await action();
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h2>Admin workspace</h2>
      <p style={{ color: '#9ca3af' }}>Manage organizations, invite HR teammates, and activate or suspend accounts.</p>
      {error && <p role="alert" style={{ color: '#fca5a5' }}>{error}</p>}
      {message && <p role="status" style={{ color: '#86efac' }}>{message}</p>}

      <div style={panel}>
        <h3>Create admin account</h3>
        <form onSubmit={(event) => { event.preventDefault(); submit(async () => { await adminCreateAdmin(admin, token); setAdmin({ fullName: '', username: '', email: '', password: '' }); setMessage('Admin account created.'); }); }} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input required style={field} placeholder="Full name" value={admin.fullName} onChange={(e) => setAdmin({ ...admin, fullName: e.target.value })} />
          <input required style={field} placeholder="Username" minLength={3} maxLength={30} pattern="[A-Za-z0-9_]{3,30}" value={admin.username} onChange={(e) => setAdmin({ ...admin, username: e.target.value })} />
          <input required style={field} type="email" placeholder="Email" value={admin.email} onChange={(e) => setAdmin({ ...admin, email: e.target.value })} />
          <input required style={field} type="password" autoComplete="new-password" minLength={8} placeholder="Password" value={admin.password} onChange={(e) => setAdmin({ ...admin, password: e.target.value })} />
          <button disabled={busy} type="submit">Create admin</button>
        </form>
      </div>

      <div style={panel}>
        <h3>Create company</h3>
        <form onSubmit={(event) => { event.preventDefault(); submit(async () => { await adminCreateCompany({ company_name: companyName }, token); setCompanyName(''); setMessage('Company created.'); }); }} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input style={field} required maxLength={150} placeholder="Company name" value={companyName} onChange={(event) => setCompanyName(event.target.value)} />
          <button disabled={busy} type="submit">Create company</button>
        </form>
      </div>

      <div style={panel}>
        <h3>Invite HR teammate</h3>
        <form onSubmit={(event) => { event.preventDefault(); submit(async () => { setInviteUrl(await adminCreateHrInvitation({ email: invite.email, companyId: Number(invite.companyId) }, token)); setMessage('Invitation created. Send the link to your teammate.'); }); }} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input style={field} type="email" required placeholder="HR email" value={invite.email} onChange={(event) => setInvite({ ...invite, email: event.target.value })} />
          <select style={field} required value={invite.companyId} onChange={(event) => setInvite({ ...invite, companyId: event.target.value })}>
            <option value="">Choose company</option>
            {companies.map((company) => <option key={company.id} value={company.id}>{company.company_name}</option>)}
          </select>
          <button disabled={busy || companies.length === 0} type="submit">Create invitation</button>
        </form>
        {inviteUrl && <p style={{ overflowWrap: 'anywhere' }}>Invite URL: <a href={inviteUrl}>{inviteUrl}</a></p>}
        <h4>Recent invitations</h4>
        {invitations.map((item) => <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, borderTop: '1px solid #263244', padding: '8px 0', flexWrap: 'wrap' }}>
          <span>{item.invited_email} · {item.company_name} · {item.status}</span>
          {item.status === 'pending' && <button disabled={busy} onClick={() => submit(async () => { await adminRevokeInvitation(item.id, token); setMessage('Invitation revoked.'); })}>Revoke</button>}
        </div>)}
        {invitations.length === 0 && <p style={{ color: '#9ca3af' }}>No invitations yet.</p>}
      </div>

      <div style={panel}>
        <h3>People ({users.length})</h3>
        <div style={{ display: 'grid', gap: 10 }}>
          {users.map((user) => <div key={user.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, padding: 12, background: '#1f2937', borderRadius: 7, flexWrap: 'wrap' }}>
            <div><strong>{user.full_name}</strong><div style={{ color: '#9ca3af' }}>{user.username} · {user.email} · {user.role_name} {user.company_id ? `· Company ${user.company_id}` : ''}</div></div>
            {user.role_name === 'admin' ? <span>{user.status}</span> : <select aria-label={`Status for ${user.full_name}`} style={field} value={user.status} disabled={busy} onChange={(event) => submit(async () => { await adminUpdateUserStatus(user.id, event.target.value, token); setMessage('Account status updated.'); })}>
              {['active', 'pending', 'suspended'].map((status) => <option key={status} value={status}>{status}</option>)}
            </select>}
          </div>)}
          {users.length === 0 && <p style={{ color: '#9ca3af' }}>No candidate or HR accounts yet.</p>}
        </div>
      </div>
    </section>
  );
}
