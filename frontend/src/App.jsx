import { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'

const initialUsers = [
  { name: 'Aarav Sharma', email: 'aarav.sharma@hireconnect.io', role: 'HR Manager', team: 'People & Culture', status: 'Active', lastActive: 'Just now', initials: 'AS', color: 'blue' },
  { name: 'Diya Mehta', email: 'diya.mehta@hireconnect.io', role: 'Recruiter', team: 'Talent Acquisition', status: 'Active', lastActive: '12 min ago', initials: 'DM', color: 'purple' },
  { name: 'Rohan Desai', email: 'rohan.desai@hireconnect.io', role: 'Candidate', team: 'Engineering', status: 'Active', lastActive: '34 min ago', initials: 'RD', color: 'orange' },
  { name: 'Isha Kulkarni', email: 'isha.kulkarni@hireconnect.io', role: 'Hiring Manager', team: 'Product Design', status: 'Active', lastActive: '1 hour ago', initials: 'IK', color: 'green' },
  { name: 'Karan Nair', email: 'karan.nair@hireconnect.io', role: 'Candidate', team: 'Quality Assurance', status: 'Invited', lastActive: 'Pending invite', initials: 'KN', color: 'pink' },
]

const accessModules = [
  { id: 'hr', title: 'HR Dashboard', subtitle: 'Hiring and team operations', description: 'Manage jobs, candidates, interviews, and hiring analytics.', users: '24 HR users', icon: '▦', tone: 'blue', roles: ['Workspace admin', 'HR Manager', 'Recruiter', 'Hiring Manager'], permissions: [{ name: 'View job openings', detail: 'See published and draft positions' }, { name: 'Manage candidates', detail: 'Review profiles and update application stages' }, { name: 'Schedule interviews', detail: 'Create and edit interview schedules' }, { name: 'View hiring analytics', detail: 'Access recruitment reports and metrics' }] },
  { id: 'candidate', title: 'Candidate Portal', subtitle: 'Applications and candidate profiles', description: 'Candidate profiles, application status, and communication preferences.', users: '1,248 candidate accounts', icon: '♙', tone: 'violet', roles: ['Workspace admin', 'HR Manager', 'Recruiter', 'Hiring Manager', 'Candidate'], permissions: [{ name: 'View candidate profiles', detail: 'See candidate profile information' }, { name: 'Manage applications', detail: 'Review and update application status' }, { name: 'Submit applications', detail: 'Allow candidates to apply for open roles' }, { name: 'Manage own profile', detail: 'Allow candidates to update their profile' }] },
  { id: 'admin', title: 'Admin Console', subtitle: 'Users, roles, and workspace settings', description: 'Central control for workspace members and permissions.', users: '12 administrators', icon: '♧', tone: 'mint', roles: ['Workspace admin', 'HR Manager', 'Recruiter', 'Hiring Manager', 'Candidate'], permissions: [{ name: 'Manage workspace users', detail: 'Invite, suspend, and update user accounts' }, { name: 'Manage roles', detail: 'Create roles and change permissions' }, { name: 'Configure modules', detail: 'Connect modules and set access policies' }, { name: 'View audit log', detail: 'Review workspace and account activity' }] },
]

const defaultModuleSettings = {
  hr: { enabled: true, roles: { 'Workspace admin': true, 'HR Manager': true, Recruiter: true, 'Hiring Manager': true }, permissions: { 'View job openings': true, 'Manage candidates': true, 'Schedule interviews': true, 'View hiring analytics': true } },
  candidate: { enabled: true, roles: { 'Workspace admin': true, 'HR Manager': true, Recruiter: true, 'Hiring Manager': false, Candidate: true }, permissions: { 'View candidate profiles': true, 'Manage applications': true, 'Submit applications': true, 'Manage own profile': true } },
  admin: { enabled: true, roles: { 'Workspace admin': true, 'HR Manager': false, Recruiter: false, 'Hiring Manager': false, Candidate: false }, permissions: { 'Manage workspace users': true, 'Manage roles': true, 'Configure modules': true, 'View audit log': true } },
}

const navGroups = [
  { label: 'WORKSPACE', items: [['Overview', '▦'], ['User Management', '♙'], ['Roles & Permissions', '♧'], ['Module Access', '▣']] },
  { label: 'MONITOR', items: [['Audit Log', '◷'], ['System Health', '⌁']] },
]

function Icon({ children, className = '' }) {
  return <span aria-hidden="true" className={`icon ${className}`}>{children}</span>
}

function readModuleSettings() {
  try {
    const saved = JSON.parse(window.localStorage.getItem('hireconnect-module-access-settings') || 'null')
    if (!saved) return defaultModuleSettings
    return Object.fromEntries(accessModules.map(({ id }) => [id, {
      ...defaultModuleSettings[id],
      ...saved[id],
      roles: { ...defaultModuleSettings[id].roles, ...saved[id]?.roles },
      permissions: { ...defaultModuleSettings[id].permissions, ...saved[id]?.permissions },
    }]))
  } catch {
    return defaultModuleSettings
  }
}

function App() {
  const [activePage, setActivePage] = useState('Overview')
  const [users, setUsers] = useState(initialUsers)
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('All roles')
  const [showInvite, setShowInvite] = useState(false)
  const [showRoleForm, setShowRoleForm] = useState(false)
  const [showProfile, setShowProfile] = useState(false)
  const [toast, setToast] = useState('')
  const [openMenu, setOpenMenu] = useState('')
  const topActionsRef = useRef(null)
  const [invite, setInvite] = useState({ name: '', email: '', role: 'Recruiter' })
  const [newRole, setNewRole] = useState('')
  const [selectedModule, setSelectedModule] = useState('')
  const [moduleSettings, setModuleSettings] = useState(readModuleSettings)
  const [moduleDraft, setModuleDraft] = useState(null)

  useEffect(() => {
    try { window.localStorage.setItem('hireconnect-module-access-settings', JSON.stringify(moduleSettings)) } catch { /* Local storage may be unavailable in private browsing. */ }
  }, [moduleSettings])

  useEffect(() => {
    const closeMenus = (event) => {
      if (event.type === 'keydown' && event.key !== 'Escape') return
      if (event.type === 'pointerdown' && topActionsRef.current?.contains(event.target)) return
      setOpenMenu('')
    }
    document.addEventListener('pointerdown', closeMenus)
    document.addEventListener('keydown', closeMenus)
    return () => {
      document.removeEventListener('pointerdown', closeMenus)
      document.removeEventListener('keydown', closeMenus)
    }
  }, [])

  const filteredUsers = useMemo(() => users.filter((user) => {
    const matchesText = `${user.name} ${user.email} ${user.team}`.toLowerCase().includes(query.toLowerCase())
    return matchesText && (roleFilter === 'All roles' || user.role === roleFilter)
  }), [users, query, roleFilter])

  const notify = (message) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 2800)
  }

  const addUser = (event) => {
    event.preventDefault()
    const name = invite.name.trim()
    const email = invite.email.trim()
    if (!name || !email) return
    const initials = name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
    setUsers((current) => [{ name, email, role: invite.role, team: 'New team member', status: 'Invited', lastActive: 'Pending invite', initials, color: 'blue' }, ...current])
    setInvite({ name: '', email: '', role: 'Recruiter' })
    setShowInvite(false)
    setActivePage('User Management')
    notify(`Invitation prepared for ${name}`)
  }

  const addRole = (event) => {
    event.preventDefault()
    if (!newRole.trim()) return
    setNewRole('')
    setShowRoleForm(false)
    notify(`“${newRole.trim()}” role added to the workspace`)
  }

  const openInvite = () => setShowInvite(true)
  const openModuleAccess = (moduleId) => {
    setSelectedModule(moduleId)
    setModuleDraft(JSON.parse(JSON.stringify(moduleSettings[moduleId])))
    setActivePage('Module Access Settings')
  }
  const selectedModuleData = accessModules.find((module) => module.id === selectedModule)
  const moduleSettingsDirty = Boolean(selectedModuleData && moduleDraft && JSON.stringify(moduleDraft) !== JSON.stringify(moduleSettings[selectedModule]))
  const saveModuleAccess = () => {
    if (!selectedModule || !moduleDraft) return
    setModuleSettings((current) => ({ ...current, [selectedModule]: moduleDraft }))
    notify(`${selectedModuleData.title} access settings saved`)
  }
  const closeModuleAccess = () => {
    setModuleDraft(null)
    setSelectedModule('')
    setActivePage('Module Access')
  }
  const pageSubtitle = {
    Overview: 'Manage your workspace, people, and module access from one place.',
    'User Management': 'Invite teammates and manage access across your organization.',
    'Roles & Permissions': 'Control what each role can see and do in HireConnect.',
    'Module Access': 'Keep Candidate and HR workflows connected and available.',
    'Module Access Settings': selectedModuleData ? `Choose who can use ${selectedModuleData.title} and what they can do.` : 'Configure module access for your workspace.',
    'Audit Log': 'Review important activity across your workspace.',
    'System Health': 'Monitor the status of connected workspace services.',
  }[activePage]

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">H</span><span>Hire<span className="brand-light">Connect</span></span></div>
        <div className="workspace-label">ADMIN WORKSPACE</div>
        <nav aria-label="Admin navigation">
          {navGroups.map((group) => <div className="nav-group" key={group.label}>
            <div className="nav-heading">{group.label}</div>
            {group.items.map(([label, icon]) => <button key={label} className={`nav-item ${activePage === label ? 'selected' : ''}`} onClick={() => setActivePage(label)}>
              <Icon>{icon}</Icon><span>{label}</span>{label === 'User Management' && <span className="nav-count">{users.length}</span>}
            </button>)}
          </div>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><span className="help-icon">?</span><div><strong>Need a hand?</strong><p>Visit the admin guide</p></div><span className="arrow">↗</span></div>
            <button className="profile-row" onClick={() => setShowProfile(true)}>
            <span className="avatar avatar-admin">KS</span><span className="profile-text"><strong>Kushal S V</strong><small>Workspace admin</small></span><span className="chevron">⌄</span>
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>HireConnect</span><b>/</b><strong>Admin</strong><b>/</b><strong>{activePage}</strong></div>
          <div className="top-actions" ref={topActionsRef}>
            <label className="global-search"><Icon>⌕</Icon><input aria-label="Search users and settings" placeholder="Search users and settings..." value={query} onChange={(event) => { setQuery(event.target.value); if (event.target.value) setActivePage('User Management') }} /><kbd>⌘ K</kbd></label>
            <div className="header-menu-wrapper notification-wrapper">
              <button className={`notification-button ${openMenu === 'notifications' ? 'active' : ''}`} aria-label="Notifications" aria-expanded={openMenu === 'notifications'} aria-controls="notifications-menu" onClick={() => setOpenMenu((current) => current === 'notifications' ? '' : 'notifications')}>♧<i /></button>
              {openMenu === 'notifications' && <NotificationsMenu onClose={() => setOpenMenu('')} />}
            </div>
            <div className="header-menu-wrapper account-wrapper">
              <button className={`top-profile ${openMenu === 'profile' ? 'active' : ''}`} aria-expanded={openMenu === 'profile'} aria-controls="account-menu" onClick={() => setOpenMenu((current) => current === 'profile' ? '' : 'profile')}><span className="avatar avatar-admin">KS</span><span className="profile-heading"><strong>Kushal S V</strong><small>Administrator</small></span><span className="chevron">⌄</span></button>
              {openMenu === 'profile' && <AccountMenu onSelect={(item) => { setOpenMenu(''); if (item === 'profile') setShowProfile(true); else notify('Account settings opened') }} />}
            </div>
          </div>
        </header>

        <div className="page-content">
          <section className="page-heading">
            <div><div className="eyebrow">TUESDAY, DECEMBER 2, 2026 <span className="live-dot" /> WORKSPACE LIVE</div><h1>{activePage === 'Overview' ? 'Good morning, Kushal' : activePage === 'Module Access Settings' && selectedModuleData ? `${selectedModuleData.title} access settings` : activePage}<span className="wave">{activePage === 'Overview' ? ' 👋' : ''}</span></h1><p>{pageSubtitle}</p></div>
            <div className="heading-actions">{activePage === 'Module Access Settings' ? <><button className="button secondary" onClick={closeModuleAccess}>← Back to modules</button><button className="button primary" onClick={saveModuleAccess} disabled={!moduleSettingsDirty}>{moduleSettingsDirty ? 'Save changes' : 'Saved'}</button></> : <><button className="button secondary" onClick={() => setActivePage('User Management')}><Icon>♙</Icon> Manage users</button><button className="button primary" onClick={openInvite}><span>＋</span> Invite user</button></>}</div>
          </section>

          {(activePage === 'Overview' || activePage === 'User Management') && <section className="stats-grid" aria-label="Workspace statistics">
            <StatCard icon="♙" tone="blue" label="Total users" value="1,284" change="12%" note="vs. last month" />
            <StatCard icon="▣" tone="violet" label="HR team" value="24" change="3" note="new this month" />
            <StatCard icon="♧" tone="mint" label="Candidates" value="1,248" change="8.4%" note="vs. last month" />
            <StatCard icon="♢" tone="amber" label="Pending invites" value={users.filter((user) => user.status === 'Invited').length + 7} change="Needs attention" note="Review invitations" neutral />
          </section>}

          {activePage === 'Overview' && <>
            <div className="overview-grid">
              <section className="panel activity-panel">
                <div className="panel-heading"><div><h2>Workspace activity</h2><p>Platform usage over the last 7 days</p></div><button className="select-pill" onClick={() => notify('Showing the last 7 days')}>Last 7 days <span>⌄</span></button></div>
                <div className="chart-legend"><span><i className="legend-blue" /> Active users</span><span><i className="legend-violet" /> New accounts</span></div>
                <ActivityChart />
              </section>
              <section className="panel role-panel">
                <div className="panel-heading"><div><h2>Users by role</h2><p>Access distribution across the workspace</p></div><button className="dots-button" aria-label="More role options" onClick={() => setActivePage('Roles & Permissions')}>•••</button></div>
                <div className="role-chart-wrap"><div className="donut"><div><strong>1,284</strong><small>Total users</small></div></div><div className="role-legend"><RoleLegend color="blue" label="Candidates" value="1,248" percent="97.2%" /><RoleLegend color="violet" label="HR team" value="24" percent="1.9%" /><RoleLegend color="amber" label="Admins" value="12" percent="0.9%" /></div></div>
              </section>
            </div>

            <div className="overview-grid lower-grid">
              <section className="panel users-panel"><div className="panel-heading"><div><h2>Recent users</h2><p>Latest people added to your workspace</p></div><button className="text-link" onClick={() => setActivePage('User Management')}>View all <span>→</span></button></div><UserTable users={users.slice(0, 4)} compact onInvite={openInvite} /></section>
              <section className="panel modules-panel"><div className="panel-heading"><div><h2>Connected modules</h2><p>Application services status</p></div><button className="text-link" onClick={() => setActivePage('Module Access')}>Manage <span>→</span></button></div><ModuleRow name="HR Dashboard" description="Hiring & team operations" status="Connected" icon="▦" /><ModuleRow name="Candidate Portal" description="Applications & candidate profiles" status="Connected" icon="♙" /><ModuleRow name="Admin Console" description="Users, roles & workspace settings" status="You are here" icon="♧" current /></section>
            </div>
            <section className="panel audit-preview"><div className="panel-heading"><div><h2>Recent activity</h2><p>Important changes across your workspace</p></div><button className="text-link" onClick={() => setActivePage('Audit Log')}>View audit log <span>→</span></button></div><ActivityItem initials="DM" color="purple" title="Diya Mehta invited a new recruiter" meta="User management · 12 minutes ago" /><ActivityItem initials="KS" color="blue" title="You updated Candidate access permissions" meta="Role permissions · 1 hour ago" /></section>
          </>}

          {activePage === 'User Management' && <section className="panel full-panel"><div className="panel-heading"><div><h2>All users <span className="inline-count">{filteredUsers.length}</span></h2><p>Search, filter, and manage workspace access.</p></div><button className="button primary small-button" onClick={openInvite}>＋ Invite user</button></div><div className="table-tools"><label className="table-search"><Icon>⌕</Icon><input placeholder="Search by name, email, or team" value={query} onChange={(event) => setQuery(event.target.value)} /></label><select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} aria-label="Filter by role"><option>All roles</option>{[...new Set(users.map((user) => user.role))].map((role) => <option key={role}>{role}</option>)}</select><button className="button secondary export-button" onClick={() => notify('User list export is ready')}>⇩ Export</button></div><UserTable users={filteredUsers} onInvite={openInvite} /></section>}

          {activePage === 'Roles & Permissions' && <section className="panel full-panel"><div className="panel-heading"><div><h2>Workspace roles</h2><p>Assign clear access levels for every kind of teammate.</p></div><button className="button primary small-button" onClick={() => setShowRoleForm(true)}>＋ Create role</button></div><div className="permissions-table"><div className="permission-head"><span>ROLE</span><span>MEMBERS</span><span>ACCESS SCOPE</span><span>PERMISSIONS</span><span /></div><RoleRow color="blue" name="Workspace admin" members="12 users" scope="All modules" perms="Full access" detail="Manage workspace, users, and every module." onClick={() => notify('Workspace admin permissions selected')} /><RoleRow color="violet" name="HR Manager" members="8 users" scope="HR Dashboard" perms="Manage HR" detail="Manage jobs, candidates, interviews, and HR reports." onClick={() => notify('HR Manager permissions selected')} /><RoleRow color="purple" name="Recruiter" members="16 users" scope="HR Dashboard" perms="Recruiting access" detail="Review applications and manage assigned hiring workflows." onClick={() => notify('Recruiter permissions selected')} /><RoleRow color="mint" name="Candidate" members="1,248 users" scope="Candidate Portal" perms="Own profile" detail="Manage their profile and view their applications." onClick={() => notify('Candidate permissions selected')} /><RoleRow color="amber" name="Hiring Manager" members="24 users" scope="Limited HR" perms="Review candidates" detail="Review candidates for assigned job openings." onClick={() => notify('Hiring Manager permissions selected')} /></div><div className="permission-note"><span>ⓘ</span> Role changes apply across connected modules the next time a user signs in.</div></section>}

          {activePage === 'Module Access' && <section className="module-cards">{accessModules.map((module) => <ModuleCard key={module.id} icon={module.icon} tone={module.tone} title={module.title} subtitle={module.subtitle} description={module.description} users={module.users} enabled={moduleSettings[module.id].enabled} onClick={() => openModuleAccess(module.id)} />)}</section>}

          {activePage === 'Module Access Settings' && selectedModuleData && moduleDraft && <ModuleAccessSettings module={selectedModuleData} settings={moduleDraft} onToggleEnabled={() => setModuleDraft((current) => ({ ...current, enabled: !current.enabled }))} onToggleRole={(role) => { if (role === 'Workspace admin') return; setModuleDraft((current) => ({ ...current, roles: { ...current.roles, [role]: !current.roles[role] } })) }} onTogglePermission={(permission) => setModuleDraft((current) => ({ ...current, permissions: { ...current.permissions, [permission]: !current.permissions[permission] } }))} />}

          {activePage === 'Audit Log' && <section className="panel full-panel"><div className="panel-heading"><div><h2>Audit log</h2><p>Workspace changes for Tuesday, December 1, 2026</p></div><button className="button secondary" onClick={() => notify('Audit log export is ready')}>⇩ Export log</button></div><div className="audit-list"><ActivityItem initials="DM" color="purple" title="Diya Mehta invited a new recruiter" meta="User management · Today at 10:42 AM" /><ActivityItem initials="KS" color="blue" title="You updated Candidate access permissions" meta="Role permissions · Today at 9:55 AM" /><ActivityItem initials="KS" color="blue" title="You signed in to the workspace" meta="Authentication · Today at 9:14 AM" /><ActivityItem initials="AR" color="orange" title="Aarav Sharma updated an interview schedule" meta="HR Dashboard · Today at 8:37 AM" /><ActivityItem initials="KS" color="blue" title="You connected the Candidate Portal module" meta="Module access · Yesterday at 4:18 PM" /></div></section>}

          {activePage === 'System Health' && <section className="panel full-panel"><div className="panel-heading"><div><h2>System health</h2><p>All core HireConnect services are operational.</p></div><span className="status-pill connected"><i /> All systems operational</span></div><div className="health-grid"><HealthCard name="Admin Console" metric="99.98%" metricLabel="uptime this month" /><HealthCard name="HR Dashboard API" metric="118 ms" metricLabel="average response" /><HealthCard name="Candidate Portal" metric="99.95%" metricLabel="uptime this month" /><HealthCard name="User authentication" metric="Operational" metricLabel="last checked just now" /></div></section>}

          <footer className="page-footer"><span>© 2026 HireConnect Admin Workspace</span><span><i className="live-dot" /> All systems operational <b>·</b> v1.0.0</span></footer>
        </div>
      </main>

      {showInvite && <Modal title="Invite a teammate" description="They’ll receive an invitation to join your HireConnect workspace." onClose={() => setShowInvite(false)}><form className="modal-form" onSubmit={addUser}><label>Full name<input autoFocus value={invite.name} onChange={(event) => setInvite({ ...invite, name: event.target.value })} placeholder="e.g. Maya Patel" required /></label><label>Work email<input type="email" value={invite.email} onChange={(event) => setInvite({ ...invite, email: event.target.value })} placeholder="maya@company.com" required /></label><label>Workspace role<select value={invite.role} onChange={(event) => setInvite({ ...invite, role: event.target.value })}><option>Recruiter</option><option>HR Manager</option><option>Hiring Manager</option><option>Candidate</option></select></label><div className="modal-actions"><button type="button" className="button secondary" onClick={() => setShowInvite(false)}>Cancel</button><button type="submit" className="button primary">Prepare invite</button></div></form></Modal>}
      {showRoleForm && <Modal title="Create a workspace role" description="Add a role for your organization. You can configure module permissions afterward." onClose={() => setShowRoleForm(false)}><form className="modal-form" onSubmit={addRole}><label>Role name<input autoFocus value={newRole} onChange={(event) => setNewRole(event.target.value)} placeholder="e.g. Department lead" required /></label><div className="modal-actions"><button type="button" className="button secondary" onClick={() => setShowRoleForm(false)}>Cancel</button><button type="submit" className="button primary">Create role</button></div></form></Modal>}
      {showProfile && <ProfileDialog onClose={() => setShowProfile(false)} />}
      {toast && <div role="status" className="toast"><span>✓</span>{toast}</div>}
    </div>
  )
}

function StatCard({ icon, tone, label, value, change, note, neutral = false }) {
  return <article className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><div className="stat-copy"><span>{label}</span><div className="stat-value-row"><strong>{value}</strong><span className={`stat-change ${neutral ? 'neutral' : ''}`}>{!neutral && '↑ '}{change}</span></div><small>{note}</small></div><span className="stat-menu">•••</span></article>
}

function ActivityChart() {
  const bars = [[27, 17], [40, 21], [33, 15], [61, 30], [47, 22], [72, 36], [54, 26]]
  return <div className="activity-chart"><div className="chart-y"><span>800</span><span>600</span><span>400</span><span>200</span><span>0</span></div><div className="chart-main"><div className="chart-gridlines"><i /><i /><i /><i /><i /></div><div className="bar-area">{bars.map(([active, invited], index) => <div className="bar-group" key={index}><div className="bar-pair"><i className="bar active-bar" style={{ height: `${active * 1.55}px` }} /><i className="bar invited-bar" style={{ height: `${invited * 1.55}px` }} /></div><span>{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][index]}</span></div>)}</div></div></div>
}

function RoleLegend({ color, label, value, percent }) { return <div className="role-legend-row"><span><i className={`legend-${color}`} />{label}</span><span><strong>{value}</strong><small>{percent}</small></span></div> }

function UserTable({ users, compact = false, onInvite }) {
  if (!users.length) return <div className="empty-state"><span>⌕</span><strong>No users found</strong><p>Try another name or role filter.</p><button className="button secondary" onClick={onInvite}>Invite a user</button></div>
  return <div className="user-table-wrap"><table className="user-table"><thead><tr><th>USER</th><th>ROLE</th><th>TEAM</th><th>STATUS</th>{!compact && <th>LAST ACTIVE</th>}<th /></tr></thead><tbody>{users.map((user) => <tr key={user.email}><td><div className="user-cell"><span className={`avatar avatar-${user.color}`}>{user.initials}</span><span><strong>{user.name}</strong><small>{user.email}</small></span></div></td><td><span className="role-badge">{user.role}</span></td><td>{user.team}</td><td><span className={`status-pill ${user.status === 'Active' ? 'connected' : 'pending'}`}><i />{user.status}</span></td>{!compact && <td className="last-active">{user.lastActive}</td>}<td><button className="row-more" aria-label={`More options for ${user.name}`} onClick={() => window.alert(`${user.name} · ${user.role}\nStatus: ${user.status}`)}>•••</button></td></tr>)}</tbody></table></div>
}

function ModuleRow({ name, description, status, icon, current = false }) { return <div className="module-row"><span className={`module-icon ${current ? 'mint' : 'blue'}`}>{icon}</span><span className="module-copy"><strong>{name}</strong><small>{description}</small></span><span className={`status-pill ${current ? 'current' : 'connected'}`}><i />{status}</span></div> }
function ActivityItem({ initials, color, title, meta }) { return <div className="activity-item"><span className={`avatar avatar-${color}`}>{initials}</span><div><strong>{title}</strong><small>{meta}</small></div><button className="row-more" aria-label="Activity details">•••</button></div> }
function RoleRow({ color, name, members, scope, perms, detail, onClick }) { return <button className="permission-row" onClick={onClick}><span className="permission-role"><span className={`role-icon ${color}`}>♧</span><span><strong>{name}</strong><small>{detail}</small></span></span><span className="member-count">{members}</span><span>{scope}</span><span><span className="permission-chip">{perms}</span></span><span className="row-chevron">›</span></button> }
function ModuleCard({ icon, tone, title, subtitle, description, users, enabled, onClick }) { return <article className="module-card panel"><span className={`module-icon large ${tone}`}>{icon}</span><span className={`status-pill ${enabled ? 'connected' : 'disabled'}`}><i />{enabled ? 'Connected' : 'Disabled'}</span><h2>{title}</h2><h3>{subtitle}</h3><p>{description}</p><div className="module-card-bottom"><span>♙ {users}</span><button className="button secondary" onClick={onClick}>Access settings <span>→</span></button></div></article> }
function ModuleAccessSettings({ module, settings, onToggleEnabled, onToggleRole, onTogglePermission }) {
  const allowedCount = module.roles.filter((role) => settings.roles[role]).length
  return <div className="module-settings-layout">
    <section className="panel module-status-panel"><div className={`module-icon large ${module.tone}`}>{module.icon}</div><div className="module-status-copy"><span className="eyebrow-small">MODULE STATUS</span><strong>{settings.enabled ? 'Available to your workspace' : 'Disabled for your workspace'}</strong><small>{module.description}</small></div><Switch checked={settings.enabled} onClick={onToggleEnabled} label={`${module.title} enabled`} /></section>
    <div className="settings-columns">
      <section className="panel settings-section"><div className="panel-heading"><div><h2>Who can access this module?</h2><p>{allowedCount} of {module.roles.length} roles currently have access</p></div><span className="settings-section-icon">♙</span></div><div className="access-role-list">{module.roles.map((role) => <div className="access-role-row" key={role}><span className={`role-icon ${role === 'Workspace admin' ? 'blue' : module.tone}`}>♙</span><span className="access-role-copy"><strong>{role}</strong><small>{role === 'Workspace admin' ? 'Required · full administrative access' : role === 'Candidate' ? 'Candidate accounts and profile owners' : `Members assigned the ${role} role`}</small></span>{role === 'Workspace admin' && <span className="required-label">Required</span>}<Switch checked={Boolean(settings.roles[role])} onClick={() => onToggleRole(role)} label={`${role} access`} disabled={role === 'Workspace admin'} /></div>)}</div><div className="settings-note"><span>ⓘ</span> Workspace admins must retain access to prevent locking the team out of this module.</div></section>
      <section className="panel settings-section"><div className="panel-heading"><div><h2>What can these roles do?</h2><p>Choose the capabilities available within {module.title}.</p></div><span className="settings-section-icon">♧</span></div><div className="access-permission-list">{module.permissions.map((permission) => <div className="access-permission-row" key={permission.name}><span className="permission-check">✓</span><span className="access-role-copy"><strong>{permission.name}</strong><small>{permission.detail}</small></span><Switch checked={Boolean(settings.permissions[permission.name])} onClick={() => onTogglePermission(permission.name)} label={`${permission.name} permission`} /></div>)}</div><div className="settings-note"><span>ⓘ</span> Permission updates apply to every role with access to this module.</div></section>
    </div>
  </div>
}
function Switch({ checked, onClick, label, disabled = false }) { return <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} className={`access-switch ${checked ? 'on' : ''}`} onClick={onClick}><span /></button> }
function HealthCard({ name, metric, metricLabel }) { return <article className="health-card"><div><span className="live-dot" /><strong>{name}</strong></div><b>{metric}</b><small>{metricLabel}</small></article> }
function NotificationsMenu({ onClose }) {
  const notifications = [
    { icon: '♙', tone: 'blue', title: 'New teammate joined', detail: 'Maya Patel accepted your Recruiter invitation.', time: 'Today · 10 minutes ago' },
    { icon: '⚙', tone: 'violet', title: 'Role permissions updated', detail: 'Candidate access settings were changed.', time: 'Today · 1 hour ago' },
    { icon: '✓', tone: 'mint', title: 'Module connected', detail: 'Candidate Portal is connected to your workspace.', time: 'Yesterday' },
  ]
  return <section className="dropdown-popover notification-popover" id="notifications-menu" role="dialog" aria-label="Notifications"><div className="popover-heading"><h2>Notifications</h2><span>3 new</span></div><div className="notification-list">{notifications.map((item) => <article className="notification-item" key={item.title}><span className={`notification-icon ${item.tone}`}>{item.icon}</span><div><strong>{item.title}</strong><p>{item.detail}</p><small>{item.time}</small></div></article>)}</div><button className="close-notifications" onClick={onClose}>Close notifications</button></section>
}
function AccountMenu({ onSelect }) {
  return <section className="dropdown-popover account-popover" id="account-menu" role="menu" aria-label="Administrator account"><div className="account-summary"><span className="avatar avatar-admin">KS</span><span><strong>Kushal S V</strong><small>kushal@hireconnect.io</small></span></div><div className="account-actions"><button role="menuitem" onClick={() => onSelect('profile')}><span>♙</span>My profile</button><button role="menuitem" onClick={() => onSelect('settings')}><span>⚙</span>Account settings</button></div><div className="account-divider" /><button className="signout-action" role="menuitem" onClick={() => onSelect('signout')}><span>↪</span>Sign out</button></section>
}
function ProfileDialog({ onClose }) {
  return <div className="profile-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="profile-dialog" role="dialog" aria-modal="true" aria-labelledby="profile-title"><button className="profile-dialog-x" aria-label="Close profile" onClick={onClose}>×</button><h2 id="profile-title">Kushal S V profile</h2><p className="profile-dialog-subtitle">Account information</p><div className="profile-identity"><span className="avatar avatar-admin">KS</span><div><h3>Kushal S V</h3><p>Workspace Administrator</p><span className="profile-status">Published</span></div></div><div className="profile-details"><div><span>Email</span><strong>kushal@hireconnect.io</strong></div><div><span>Company</span><strong>HireConnect</strong></div><div><span>Account role</span><strong>Workspace admin</strong></div><div><span>Workspace</span><strong>Admin</strong></div></div><p className="profile-dialog-note">Profile information is demonstration data. Account editing will be connected to authentication and user management later.</p><div className="profile-dialog-actions"><button className="button secondary" onClick={onClose}>Close</button></div></section></div>
}
function Modal({ title, description, onClose, children }) { return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button className="modal-close" aria-label="Close" onClick={onClose}>×</button><span className="modal-mark">H</span><h2 id="modal-title">{title}</h2><p>{description}</p>{children}</section></div> }

export default App
