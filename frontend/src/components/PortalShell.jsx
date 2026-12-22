import { useState } from 'react';
import { adminListCompanies, adminListUsers, listAuditEvents } from '../services/api';
import { useLiveRefresh } from '../services/liveRefresh';
import './portal.css';

const adminGroups = [
  ['Workspace', [['overview', 'Overview', '▦'], ['users', 'User Management', '♙'], ['roles', 'Roles & Permissions', '♧'], ['modules', 'Module Access', '▣']]],
  ['Recruitment', [['analytics', 'Hiring Analytics', '▥'], ['jobs', 'Job Management', '▤'], ['pipeline', 'Applications', '▤'], ['board', 'Recruitment Pipeline', '⑂'], ['interviews', 'Interviews & Offers', '▦'], ['resumes', 'Resume Vault', '▧']]],
  ['Monitor', [['audit', 'Audit Log', '◷'], ['health', 'System Health', '⌁']]],
];
const hrGroups = [
  ['Workspace', [['overview', 'Overview', '▦'], ['jobs', 'Job Management', '▤'], ['pipeline', 'Applications', '▥'], ['candidates', 'Candidates', '♙'], ['board', 'Recruitment Pipeline', '⑂'], ['interviews', 'Interviews & Offers', '▦']]],
  ['Management', [['analytics', 'Hiring Analytics', '▥'], ['resumes', 'Resume Vault', '▧']]],
];

const iconPaths = {
  overview: 'M3 3h8v8H3z M14 3h7v5h-7z M14 11h7v10h-7z M3 14h8v7H3z',
  users: 'M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M20 21v-2a4 4 0 0 0-3-3.9 M16 3.1a4 4 0 0 1 0 7.8',
  roles: 'M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z M9 12l2 2 4-5',
  modules: 'M3 3h8v8H3z M14 3h7v8h-7z M3 14h8v7H3z M14 14h7v7h-7z',
  analytics: 'M3 20h18 M6 16v-5 M12 16V5 M18 16V8',
  jobs: 'M3 7h18v13H3z M8 7V4h8v3 M3 12h18 M10 12v2h4v-2',
  pipeline: 'M5 5v13 M5 9h7a5 5 0 0 1 5 5v4 M2 3h6v4H2z M14 18h6v4h-6z M2 18h6v4H2z',
  board: 'M3 4h18v16H3z M9 4v16 M15 4v16',
  candidates: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M4 21a8 8 0 0 1 16 0',
  interviews: 'M4 6h16v15H4z M8 3v6 M16 3v6 M4 11h16 M9 15h3',
  resumes: 'M6 3h9l4 4v14H6z M14 3v5h5 M9 12h7 M9 16h7',
  audit: 'M12 3a9 9 0 1 0 9 9 M12 7v5l4 2 M17 3h4v4',
  health: 'M2 12h5l3-8 4 16 3-8h5',
};
function PortalIcon({ id }) {
  return <svg className="portal-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={iconPaths[id] || iconPaths.modules} /></svg>;
}

export function PortalShell({ user, active, navigate, logout, children, banner, lastSync, refresh }) {
  const candidate = user.role === 'candidate';
  const groups = user.role === 'admin' ? adminGroups : hrGroups;
  const candidateLinks = [['jobs', 'Available Jobs'], ['applications', 'My Applications'], ['interviews', 'Interviews & Offers'], ['profile', 'Profile'], ['resumes', 'My Resumes'], ['account', 'Account Settings']];
  const [menuOpen, setMenuOpen] = useState(false);
  const name = user.name || user.full_name || user.username;
  if (candidate) return <div className="candidate-portal">
    <header className="candidate-nav">
      <div className="candidate-brand">HireConnect <span>Candidate Portal</span></div>
      <button className="portal-menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen}>Menu</button>
      <nav className={menuOpen ? 'candidate-links open' : 'candidate-links'}>
        {candidateLinks.map(([id, label]) => <button key={id} className={active === id ? 'selected' : ''} onClick={() => { navigate(id); setMenuOpen(false); }}>{label}</button>)}
        <button onClick={logout}>Sign out</button>
      </nav>
    </header>
    <main className="candidate-content"><div className="candidate-welcome"><div><div className="portal-eyebrow">Candidate workspace</div><p className="portal-identity">Signed in as {name}</p></div><button className="sync-button" onClick={refresh}>↻ Refresh</button></div>{banner}{children}</main>
  </div>;
  const title = [...groups.flatMap(([, items]) => items), ['account', 'Account Settings']].find(([id]) => id === active)?.[1] || 'Overview';
  return <div className="staff-portal">
    <aside className={menuOpen ? 'portal-sidebar open' : 'portal-sidebar'}>
      <div className="portal-brand"><span className="portal-mark">H</span> HireConnect</div>
      <div className="portal-workspace">{user.role === 'admin' ? 'ADMIN WORKSPACE' : 'HR WORKSPACE'}</div>
      <nav>{groups.map(([group, items]) => <div className="portal-nav-group" key={group}>
        <div className="portal-nav-heading">{group}</div>
        {items.map(([id, label]) => <button key={id} aria-current={active === id ? 'page' : undefined} className={active === id ? 'portal-nav-item selected' : 'portal-nav-item'} onClick={() => { navigate(id); setMenuOpen(false); }}><PortalIcon id={id} />{label}</button>)}
      </div>)}</nav>
      <div className="portal-sidebar-bottom">
        <button className={active === 'account' ? 'portal-nav-item selected' : 'portal-nav-item'} onClick={() => { navigate('account'); setMenuOpen(false); }}>⚙ Account Settings</button>
        <div className="portal-profile"><span className="portal-avatar">{String(name || 'U')[0].toUpperCase()}</span><span><strong>{name}</strong><small>{user.role.toUpperCase()}</small></span></div>
        <button className="portal-nav-item" onClick={logout}>Sign out</button>
      </div>
    </aside>
    <div className="portal-main">
      <header className="portal-topbar"><button className="portal-menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen}>Menu</button><span>Workspace <b> / </b> {title}</span><div className="portal-top-actions">{lastSync && <small className="sync-time">Updated {lastSync.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small>}<button className="sync-button" onClick={refresh} title="Refresh workspace">↻ Refresh</button><button className="portal-top-profile" onClick={() => navigate('account')}>{name} · {user.role.toUpperCase()}</button></div></header>
      <main className="portal-content">{banner}{children}</main>
    </div>
  </div>;
}

export function WorkspaceOverview({ user, jobs, applications, resumes, navigate, token, ready }) {
  const [people, setPeople] = useState(null);
  const [companies, setCompanies] = useState(null);
  const [error, setError] = useState('');
  useLiveRefresh(() => {
    if (user.role !== 'admin') return;
    Promise.all([adminListUsers(token), adminListCompanies(token)])
      .then(([u, c]) => { setPeople(u); setCompanies(c); })
      .catch((err) => setError(err.message));
  }, Boolean(token && user.role === 'admin'));
  const stats = [
    ['Open jobs', jobs.filter((j) => j.status === 'published').length, 'jobs'],
    ['Applications', applications.length, 'pipeline'],
    ['Resume files', resumes.length, 'resumes'],
    ...(user.role === 'admin' ? [['Workspace users', people?.length ?? '—', 'users']] : []),
  ];
  return <section>
    <div className="portal-heading"><div className="portal-eyebrow">{user.role === 'admin' ? 'Admin workspace' : 'HR workspace'}</div><h1>Good to see you, {user.name}</h1><p>Here’s what’s happening across your recruitment workspace.</p></div>
    {error && <p role="alert">{error}</p>}
    <div className="portal-stats">{stats.map(([label, value, id]) => <button className="portal-stat" key={label} onClick={() => navigate(id)}><span>{label}</span><strong>{ready || id === 'users' ? value : '—'}</strong><small>View details →</small></button>)}</div>
    <div className="overview-grid"><div className="portal-panel"><h2>Recruitment pipeline</h2><p>Application progress across your workspace.</p>
      {['Applied', 'Screening', 'Interview', 'Selected', 'Offered', 'Rejected'].map((stage) => {
        const count = applications.filter((a) => a.stage === stage).length;
        return <div className="portal-stage" key={stage}><span>{stage}</span><div><i style={{ width: `${applications.length ? count / applications.length * 100 : 0}%` }} /></div><strong>{ready ? count : '—'}</strong></div>;
      })}
      <button className="portal-action" onClick={() => navigate('board')}>Open pipeline board →</button>
    </div>
    <div className="portal-panel"><h2>Recent applications</h2><p>Latest submissions in your workspace.</p>
      {!ready && <p>Loading activity…</p>}
      {ready && !applications.length && <p>No applications yet.</p>}
      {applications.slice(0, 5).map((a) => <div className="overview-activity" key={a.id}>
        <span className="overview-avatar">{String(a.candidate_name || '?')[0].toUpperCase()}</span>
        <div><strong>{a.candidate_name}</strong><small>{a.job_title}</small></div><span className="record-status">{a.stage}</span>
      </div>)}
      <button className="portal-action" onClick={() => navigate('pipeline')}>View applications →</button>
    </div></div>
    <div className="portal-panel"><h2>Quick actions</h2><div className="overview-actions">
      {[['jobs', 'Manage job openings', 'Publish and update roles'], ['board', 'Review pipeline', 'Move candidates through stages'], ['interviews', 'Interviews & offers', 'Coordinate hiring decisions'], ['resumes', 'Resume vault', 'Review candidate documents']].map(([id, title, detail]) =>
        <button key={id} onClick={() => navigate(id)}><strong>{title} →</strong><small>{detail}</small></button>)}
    </div></div>
    {user.role === 'admin' && <div className="portal-panel"><h2>Connected modules</h2><p>{companies ? `${companies.length} companies in this workspace.` : 'Loading companies…'}</p>
      <div className="portal-actions"><button onClick={() => navigate('users')}>User Management</button><button onClick={() => navigate('modules')}>Module Access</button></div>
    </div>}
  </section>;
}

export function AccessGuide({ section, health, navigate }) {
  const roles = [
    ['Admin', 'Manage accounts, companies and invitations, and access recruitment tools.'],
    ['HR', 'Manage jobs, applications, interviews and resumes within the assigned company.'],
    ['Candidate', 'Browse jobs and manage their own applications, profile and resumes.'],
  ];
  if (section === 'health') return <div className="portal-panel"><h1>System Health</h1><p>Current backend and database connection status.</p><div className="portal-stage"><strong>API</strong><span>{health.status}</span></div><div className="portal-stage"><strong>Database</strong><span>{health.database}</span></div></div>;
  if (section === 'roles') return <div className="portal-panel"><h1>Roles &amp; Permissions</h1><p>Access is enforced by the server for each account role.</p>{roles.map(([role, detail]) => <div className="portal-stage" key={role}><strong>{role}</strong><span>{detail}</span></div>)}</div>;
  return <div className="portal-panel"><h1>Module Access</h1><p>Available modules depend on the role assigned to each account.</p>{roles.map(([role, detail]) => <div className="portal-stage" key={role}><strong>{role}</strong><span>{detail}</span></div>)}<button className="portal-action" onClick={() => navigate('users')}>Manage accounts</button></div>;
}

export function AuditLog({ token }) {
  const [events, setEvents] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  function refresh() {
    setLoading(true); setError('');
    listAuditEvents(token).then(setEvents).catch((err) => setError(err.message)).finally(() => setLoading(false));
  }
  useLiveRefresh(refresh, Boolean(token));
  return <section className="portal-panel"><h1>Audit Log</h1><p>Recent successful changes made by signed-in users.</p>
    <button className="portal-action" onClick={refresh}>Refresh</button>
    {error && <p role="alert">{error}</p>}
    {loading ? <p>Loading activity…</p> : events.length ? events.map((event) => <div className="portal-stage" key={event.id}>
      <strong>{event.actor_name || 'Former user'}</strong><span>{event.action} {event.resource_path}</span><small>{new Date(event.created_at).toLocaleString()}</small>
    </div>) : <p>No recorded changes yet.</p>}
  </section>;
}
