
import { useMemo, useState } from 'react'
import './App.css'

const initialCandidates = [
  {
    id: 1, name: 'Aarav Sharma', initials: 'AS',
    role: 'Frontend Developer', email: 'aarav@example.com',
    experience: '3 years', location: 'Bangalore',
    status: 'Applied', date: 'Nov 25, 2026',
    phone: '+91 98765 43210',
    education: 'B.Tech Computer Science',
    skills: ['React', 'JavaScript', 'CSS', 'HTML']
  },
  {
    id: 2, name: 'Diya Mehta', initials: 'DM',
    role: 'Software Engineer', email: 'diya@example.com',
    experience: '4 years', location: 'Mumbai',
    status: 'Screening', date: 'Nov 24, 2026',
    phone: '+91 98765 43211',
    education: 'B.E. Information Science',
    skills: ['Java', 'Spring Boot', 'SQL']
  },
  {
    id: 3, name: 'Rohan Desai', initials: 'RD',
    role: 'Product Analyst', email: 'rohan@example.com',
    experience: '2 years', location: 'Pune',
    status: 'Interview', date: 'Nov 24, 2026',
    phone: '+91 98765 43212',
    education: 'MBA Business Analytics',
    skills: ['Excel', 'SQL', 'Power BI']
  },
  {
    id: 4, name: 'Isha Kulkarni', initials: 'IK',
    role: 'UI/UX Designer', email: 'isha@example.com',
    experience: '5 years', location: 'Bangalore',
    status: 'Selected', date: 'Nov 23, 2026',
    phone: '+91 98765 43213',
    education: 'B.Des Interaction Design',
    skills: ['Figma', 'Prototyping', 'User Research']
  },
  {
    id: 5, name: 'Karan Nair', initials: 'KN',
    role: 'Backend Developer', email: 'karan@example.com',
    experience: '3 years', location: 'Chennai',
    status: 'Offered', date: 'Nov 22, 2026',
    phone: '+91 98765 43214',
    education: 'B.Tech Computer Science',
    skills: ['Node.js', 'Python', 'PostgreSQL']
  },
  {
    id: 6, name: 'Meera Joshi', initials: 'MJ',
    role: 'Frontend Developer', email: 'meera@example.com',
    experience: '2 years', location: 'Hyderabad',
    status: 'Applied', date: 'Nov 21, 2026',
    phone: '+91 98765 43215',
    education: 'B.Tech Computer Science',
    skills: ['React', 'TypeScript', 'CSS']
  },
  {
    id: 7, name: 'Arjun Rao', initials: 'AR',
    role: 'QA Engineer', email: 'arjun@example.com',
    experience: '4 years', location: 'Bangalore',
    status: 'Screening', date: 'Nov 20, 2026',
    phone: '+91 98765 43216',
    education: 'B.E. Computer Science',
    skills: ['Selenium', 'Cypress', 'Testing']
  }
]

const initialJobs = [
  {
    id: 1, title: 'Frontend Developer',
    department: 'Engineering', location: 'Bangalore',
    type: 'Full-time', applicants: 56,
    status: 'Published', date: 'Nov 25, 2026'
  },
  {
    id: 2, title: 'Backend Developer',
    department: 'Engineering', location: 'Remote',
    type: 'Full-time', applicants: 48,
    status: 'Published', date: 'Nov 23, 2026'
  },
  {
    id: 3, title: 'UI/UX Designer',
    department: 'Design', location: 'Bangalore',
    type: 'Full-time', applicants: 32,
    status: 'Published', date: 'Nov 21, 2026'
  },
  {
    id: 4, title: 'Product Analyst',
    department: 'Product', location: 'Hybrid',
    type: 'Full-time', applicants: 27,
    status: 'Draft', date: 'Nov 20, 2026'
  },
  {
    id: 5, title: 'QA Engineer',
    department: 'Quality Assurance',
    location: 'Bangalore', type: 'Full-time',
    applicants: 21, status: 'Published',
    date: 'Nov 18, 2026'
  }
]

const stages = ['Applied', 'Screening', 'Interview', 'Selected', 'Offered']

const navigation = [
  { id: 'overview', label: 'Overview', icon: '▦', group: 'WORKSPACE' },
  { id: 'jobs', label: 'Job Management', icon: '▣', group: 'WORKSPACE' },
  { id: 'applications', label: 'Applications', icon: '▤', group: 'WORKSPACE' },
  { id: 'candidates', label: 'Candidates', icon: '♙', group: 'WORKSPACE' },
  { id: 'pipeline', label: 'Recruitment Pipeline', icon: '⑂', group: 'WORKSPACE' },
  { id: 'interviews', label: 'Interviews', icon: '▦', group: 'MANAGEMENT' },
  { id: 'analytics', label: 'Hiring Analytics', icon: '▥', group: 'MANAGEMENT' }
]

function StatusBadge({ status }) {
  return (
    <span className={`status status-${status.toLowerCase()}`}>
      {status}
    </span>
  )
}

/* SIDEBAR */

function Sidebar({ activePage, setActivePage, onProfile }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">H</div>
        <span>Hire<span>Connect</span></span>
      </div>

      <div className="workspace-label">RECRUITMENT WORKSPACE</div>

      {navigation.map((item, index) => (
        <div key={item.id}>
          {(index === 0 || navigation[index - 1].group !== item.group) && (
            <p className="nav-group">{item.group}</p>
          )}

          <button
            className={`nav-item ${activePage === item.id ? 'active' : ''}`}
            onClick={() => setActivePage(item.id)}
          >
            <span className="nav-icon">{item.icon}</span>
            {item.label}
            {item.id === 'applications' && (
              <span className="nav-count">248</span>
            )}
          </button>
        </div>
      ))}

      <div className="sidebar-bottom">
        <div className="company-card">
          <div className="company-logo">A</div>
          <div>
            <strong>Acme Technologies</strong>
            <small>Company workspace</small>
          </div>
        </div>

        <button className="sidebar-profile" onClick={onProfile}>
          <div className="avatar profile-avatar">HM</div>
          <div className="profile-info">
            <strong>HR Manager</strong>
            <small>HR Administrator</small>
          </div>
          <span className="profile-menu">⌄</span>
        </button>
      </div>
    </aside>
  )
}

/* HEADER, SEARCH AND DROPDOWNS */

function Header({
  title,
  search,
  setSearch,
  candidates,
  jobs,
  onSelect,
  onJobSelect,
  onProfile
}) {
  const [showResults, setShowResults] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)
  const [showUserMenu, setShowUserMenu] = useState(false)

  const query = search.trim().toLowerCase()

  const candidateResults = candidates.filter(candidate =>
    `${candidate.name} ${candidate.role} ${candidate.email} ${candidate.location}`
      .toLowerCase().includes(query)
  ).slice(0, 5)

  const jobResults = jobs.filter(job =>
    `${job.title} ${job.department} ${job.location}`
      .toLowerCase().includes(query)
  ).slice(0, 4)

  function closeMenus() {
    setShowNotifications(false)
    setShowUserMenu(false)
  }

  return (
    <header className="topbar">
      <div className="breadcrumb">
        HireConnect <span>/</span> {title}
      </div>

      <div className="topbar-actions">

        <div className="global-search search-container">
          <span>⌕</span>

          <input
            value={search}
            onChange={e => {
              setSearch(e.target.value)
              setShowResults(true)
              closeMenus()
            }}
            onFocus={() => setShowResults(true)}
            onKeyDown={e => {
              if (e.key === 'Escape') setShowResults(false)

              if (e.key === 'Enter' && candidateResults.length > 0) {
                onSelect(candidateResults[0])
                setShowResults(false)
              }
            }}
            placeholder="Search candidates, jobs..."
            aria-label="Search candidates and jobs"
          />

          {search && (
            <button
              className="search-clear"
              onClick={() => {
                setSearch('')
                setShowResults(false)
              }}
              aria-label="Clear search"
            >
              ×
            </button>
          )}

          {showResults && query && (
            <div className="search-dropdown">
              <p className="search-label">CANDIDATES</p>

              {candidateResults.map(candidate => (
                <button
                  key={candidate.id}
                  className="search-result"
                  onClick={() => {
                    onSelect(candidate)
                    setShowResults(false)
                  }}
                >
                  <span className="avatar candidate-avatar">
                    {candidate.initials}
                  </span>
                  <span className="search-result-info">
                    <strong>{candidate.name}</strong>
                    <small>{candidate.role}</small>
                  </span>
                  <span>→</span>
                </button>
              ))}

              {candidateResults.length === 0 && (
                <p className="search-empty">No candidates found.</p>
              )}

              <div className="search-divider" />
              <p className="search-label">JOBS</p>

              {jobResults.map(job => (
                <button
                  key={job.id}
                  className="search-result"
                  onClick={() => {
                    onJobSelect()
                    setShowResults(false)
                  }}
                >
                  <span className="job-symbol">▣</span>
                  <span className="search-result-info">
                    <strong>{job.title}</strong>
                    <small>{job.department} · {job.location}</small>
                  </span>
                  <span>→</span>
                </button>
              ))}

              {jobResults.length === 0 && (
                <p className="search-empty">No matching jobs found.</p>
              )}
            </div>
          )}
        </div>

        <div className="header-menu-wrapper">
          <button
            className={`icon-button notification-button ${showNotifications ? 'menu-active' : ''}`}
            onClick={() => {
              setShowNotifications(!showNotifications)
              setShowUserMenu(false)
              setShowResults(false)
            }}
            aria-label="Notifications"
          >
            ♧
            <span className="notification-dot" />
          </button>

          {showNotifications && (
            <div className="header-dropdown notification-dropdown">
              <div className="dropdown-heading">
                <strong>Notifications</strong>
                <span className="status status-applied">3 new</span>
              </div>

              <div className="notification-item">
                <span className="notification-icon blue">♙</span>
                <div>
                  <strong>New application received</strong>
                  <small>Aarav Sharma applied for Frontend Developer.</small>
                  <small>Today · 10 minutes ago</small>
                </div>
              </div>

              <div className="notification-item">
                <span className="notification-icon purple">▦</span>
                <div>
                  <strong>Interview reminder</strong>
                  <small>Rohan Desai has an upcoming interview.</small>
                  <small>Today · 1 hour ago</small>
                </div>
              </div>

              <div className="notification-item">
                <span className="notification-icon green">✓</span>
                <div>
                  <strong>Candidate shortlisted</strong>
                  <small>Isha Kulkarni moved to Selected.</small>
                  <small>Yesterday</small>
                </div>
              </div>

              <button
                className="dropdown-footer"
                onClick={() => setShowNotifications(false)}
              >
                Close notifications
              </button>
            </div>
          )}
        </div>

        <div className="header-menu-wrapper">
          <button
            className="topbar-user"
            onClick={() => {
              setShowUserMenu(!showUserMenu)
              setShowNotifications(false)
              setShowResults(false)
            }}
          >
            <div className="avatar">HM</div>
            <span>HR Manager</span>
            <span>⌄</span>
          </button>

          {showUserMenu && (
            <div className="header-dropdown user-dropdown">
              <div className="user-menu-heading">
                <div className="avatar">HM</div>
                <div>
                  <strong>HR Manager</strong>
                  <small>hr@acmetech.com</small>
                </div>
              </div>

              <button onClick={() => {
                setShowUserMenu(false)
                onProfile()
              }}>
                <span>♙</span> My profile
              </button>

              <button onClick={() => {
                setShowUserMenu(false)
                onProfile()
              }}>
                <span>⚙</span> Account settings
              </button>

              <div className="search-divider" />

              <button className="logout-option" onClick={() => {
                setShowUserMenu(false)
                window.alert('Sign-out will be enabled after authentication integration.')
              }}>
                <span>↪</span> Sign out
              </button>
            </div>
          )}
        </div>

      </div>
    </header>
  )
}

/* COMMON COMPONENTS */

function PageHeading({ eyebrow, title, subtitle, action }) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {action}
    </div>
  )
}

function StatCard({ icon, label, value, change, note, color }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}>{icon}</div>
      <div className="stat-content">
        <p>{label}</p>
        <div className="stat-bottom">
          <strong>{value}</strong>
          <span className="stat-change">{change}</span>
        </div>
        <small>{note}</small>
      </div>
    </div>
  )
}

/* CANDIDATE TABLE */

function ApplicationsTable({ candidates, onSelect }) {
  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>Candidate</th>
            <th>Role applied</th>
            <th>Applied date</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {candidates.map(candidate => (
            <tr
              key={candidate.id}
              className="clickable-row"
              onClick={() => onSelect(candidate)}
              tabIndex={0}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onSelect(candidate)
                }
              }}
            >
              <td>
                <div className="candidate-cell">
                  <div className="avatar candidate-avatar">
                    {candidate.initials}
                  </div>
                  <div>
                    <button
                      className="candidate-name-button"
                      onClick={e => {
                        e.stopPropagation()
                        onSelect(candidate)
                      }}
                    >
                      {candidate.name}
                    </button>
                    <small>{candidate.email}</small>
                  </div>
                </div>
              </td>

              <td>{candidate.role}</td>
              <td>{candidate.date}</td>
              <td><StatusBadge status={candidate.status} /></td>

              <td>
                <button
                  className="more-button"
                  aria-label={`View ${candidate.name}`}
                  onClick={e => {
                    e.stopPropagation()
                    onSelect(candidate)
                  }}
                >
                  •••
                </button>
              </td>
            </tr>
          ))}

          {candidates.length === 0 && (
            <tr>
              <td colSpan="5" className="empty-state">
                No candidates found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

/* OVERVIEW */

function Overview({
  candidates,
  jobs,
  onNavigate,
  onCreateJob,
  onSelect
}) {
  const counts = [120, 72, 32, 16, 8] // Current-stage counts; total = 248
  const activeJobs = jobs.filter(j => j.status === 'Published').length

  return (
    <>
      <div className="demo-data-banner" role="note">
        <strong>DEMO DATA</strong>
        <span>Sample candidates, jobs and recruitment metrics for the HireConnect UI prototype.</span>
      </div>

      <PageHeading
        eyebrow="TUESDAY, DECEMBER 1, 2026"
        title="Good morning, HR Manager 👋"
        subtitle="Here's what's happening with your recruitment today."
        action={
          <button className="primary-button" onClick={onCreateJob}>
            ＋ Create job
          </button>
        }
      />

      <div className="stats-grid">
        <StatCard icon="▣" label="Active Jobs" value={activeJobs} change="↑ 3" note="vs. last 7 days" color="blue" />
        <StatCard icon="♙" label="Total Applications" value="248" change="↑ 18%" note="vs. last 7 days" color="purple" />
        <StatCard icon="✧" label="Shortlisted" value="36" change="↑ 6" note="vs. last 7 days" color="green" />
        <StatCard icon="▦" label="Interviews Scheduled" value="18" change="↑ 4" note="vs. last 7 days" color="orange" />
      </div>

      <div className="overview-grid">
        <section className="panel pipeline-panel">
          <div className="panel-heading">
            <div>
              <h2>Recruitment pipeline</h2>
              <p>Current stage per candidate · 248 total applications</p>
            </div>
            <button className="text-button" onClick={() => onNavigate('pipeline')}>
              View pipeline →
            </button>
          </div>

          <div className="pipeline-flow">
            {stages.map((stage, index) => (
              <div className="pipeline-step" key={stage}>
                <div className={`pipeline-number stage-${index}`}>
                  {counts[index]}
                </div>
                <strong>{stage}</strong>
                <small>candidates</small>
                {index !== 4 && <span className="pipeline-arrow">→</span>}
              </div>
            ))}
          </div>
        </section>

        <section className="panel activity-panel">
          <div className="panel-heading">
            <div>
              <h2>Application overview</h2>
              <p>248 demo applications · mutually exclusive current stages</p>
            </div>
          </div>

          <div className="chart-layout">
            <div className="donut-chart">
              <div>
                <strong>248</strong>
                <span>Applications</span>
              </div>
            </div>

            <div className="chart-legend">
              {stages.map((stage, index) => (
                <div key={stage}>
                  <i className={`legend-dot dot-${index}`} />
                  <span>{stage}</span>
                  <strong>{counts[index]}</strong>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="panel recent-panel">
          <div className="panel-heading">
            <div>
              <h2>Recent applications</h2>
              <p>Latest candidates across all job openings</p>
            </div>
            <button className="secondary-button" onClick={() => onNavigate('applications')}>
              View all →
            </button>
          </div>
          <ApplicationsTable
            candidates={candidates.slice(0, 5)}
            onSelect={onSelect}
          />
        </section>

        <section className="panel jobs-preview">
          <div className="panel-heading">
            <div>
              <h2>Active job openings</h2>
              <p>Your currently published positions</p>
            </div>
            <button className="secondary-button" onClick={() => onNavigate('jobs')}>
              Manage jobs →
            </button>
          </div>

          <div className="job-preview-list">
            {jobs.filter(job => job.status === 'Published').slice(0, 5).map(job => (
              <div className="job-preview-item" key={job.id}>
                <div className="job-symbol">▣</div>
                <div className="job-preview-info">
                  <strong>{job.title}</strong>
                  <small>{job.department} · {job.location}</small>
                </div>
                <strong>{job.applicants}</strong>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  )
}

/* JOB MANAGEMENT */

function JobsPage({ jobs, setJobs, onCreateJob }) {
  const [filter, setFilter] = useState('All')

  const filtered = jobs.filter(job =>
    filter === 'All' || job.status === filter
  )

  function toggleJob(id) {
    setJobs(current => current.map(job =>
      job.id === id
        ? {
            ...job,
            status: job.status === 'Published' ? 'Closed' : 'Published'
          }
        : job
    ))
  }

  return (
    <>
      <PageHeading
        eyebrow="WORKSPACE"
        title="Job Management"
        subtitle="Create, manage and track your company's job openings."
        action={
          <button className="primary-button" onClick={onCreateJob}>
            ＋ Create job
          </button>
        }
      />

      <section className="panel page-panel">
        <div className="panel-heading">
          <div>
            <h2>All job openings</h2>
            <p>Manage your recruitment requirements</p>
          </div>

          <div className="filter-tabs">
            {['All', 'Published', 'Draft', 'Closed'].map(item => (
              <button
                key={item}
                className={filter === item ? 'selected' : ''}
                onClick={() => setFilter(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Job title</th>
                <th>Department</th>
                <th>Location</th>
                <th>Applicants</th>
                <th>Status</th>
                <th>Posted</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map(job => (
                <tr key={job.id}>
                  <td>
                    <strong>{job.title}</strong>
                    <small className="table-subtitle">{job.type}</small>
                  </td>
                  <td>{job.department}</td>
                  <td>{job.location}</td>
                  <td>{job.applicants}</td>
                  <td><StatusBadge status={job.status} /></td>
                  <td>{job.date}</td>
                  <td>
                    <button
                      className="text-button"
                      onClick={() => toggleJob(job.id)}
                    >
                      {job.status === 'Published' ? 'Close' : 'Publish'}
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan="7" className="empty-state">No jobs found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}

/* CANDIDATE SEARCH AND FILTERS */

function CandidatesPage({ candidates, onSelect }) {
  const [status, setStatus] = useState('All')
  const [location, setLocation] = useState('All')
  const [experience, setExperience] = useState('All')

  const filtered = candidates.filter(candidate =>
    (status === 'All' || candidate.status === status) &&
    (location === 'All' || candidate.location === location) &&
    (experience === 'All' || candidate.experience === experience)
  )

  return (
    <>
      <PageHeading
        eyebrow="TALENT DATABASE"
        title="Candidates"
        subtitle="Search, review and manage your candidate pool."
      />

      <section className="panel page-panel">
        <div className="panel-heading">
          <div>
            <h2>Candidate directory</h2>
            <p>{filtered.length} candidates displayed</p>
          </div>

          <div className="filter-tabs">
            <select value={status} onChange={e => setStatus(e.target.value)}>
              <option value="All">All statuses</option>
              {stages.map(s => <option key={s}>{s}</option>)}
            </select>

            <select value={location} onChange={e => setLocation(e.target.value)}>
              <option value="All">All locations</option>
              {[...new Set(candidates.map(c => c.location))].map(l => (
                <option key={l}>{l}</option>
              ))}
            </select>

            <select value={experience} onChange={e => setExperience(e.target.value)}>
              <option value="All">All experience</option>
              {[...new Set(candidates.map(c => c.experience))].map(e => (
                <option key={e}>{e}</option>
              ))}
            </select>
          </div>
        </div>

        <ApplicationsTable candidates={filtered} onSelect={onSelect} />
      </section>
    </>
  )
}

/* APPLICATIONS */

function ApplicationsPage({ candidates, onSelect }) {
  const [status, setStatus] = useState('All')

  const filtered = candidates.filter(candidate =>
    status === 'All' || candidate.status === status
  )

  return (
    <>
      <PageHeading
        eyebrow="WORKSPACE"
        title="Applications"
        subtitle="Review incoming applications and follow candidate progress."
      />

      <section className="panel page-panel">
        <div className="panel-heading">
          <div>
            <h2>All applications</h2>
            <p>{filtered.length} sample applications</p>
          </div>

          <select value={status} onChange={e => setStatus(e.target.value)}>
            <option value="All">All statuses</option>
            {stages.map(s => <option key={s}>{s}</option>)}
          </select>
        </div>

        <ApplicationsTable candidates={filtered} onSelect={onSelect} />
      </section>
    </>
  )
}

/* RECRUITMENT PIPELINE */

function PipelinePage({ candidates, onSelect }) {
  return (
    <>
      <PageHeading
        eyebrow="WORKSPACE"
        title="Recruitment Pipeline"
        subtitle="Track candidates through every stage of your hiring process."
      />

      <div className="kanban-board">
        {stages.map((stage, index) => {
          const items = candidates.filter(c => c.status === stage)

          return (
            <section className="kanban-column" key={stage}>
              <div className="kanban-heading">
                <span className={`kanban-dot dot-${index}`} />
                <strong>{stage}</strong>
                <span>{items.length}</span>
              </div>

              {items.map(candidate => (
                <button
                  className="kanban-card"
                  key={candidate.id}
                  onClick={() => onSelect(candidate)}
                >
                  <div className="candidate-cell">
                    <div className="avatar candidate-avatar">
                      {candidate.initials}
                    </div>
                    <strong>{candidate.name}</strong>
                  </div>
                  <p>{candidate.role}</p>
                  <small>{candidate.experience} experience · {candidate.location}</small>
                </button>
              ))}

              {items.length === 0 && (
                <p className="empty-state">No candidates yet</p>
              )}
            </section>
          )
        })}
      </div>
    </>
  )
}

/* INTERVIEWS */

function InterviewsPage({ candidates, onSelect }) {
  const interviews = [
    { id: 1, candidate: candidates.find(c => c.id === 3), day: '02', month: 'DEC', time: '10:30 AM', type: 'Technical round' },
    { id: 2, candidate: candidates.find(c => c.id === 2), day: '02', month: 'DEC', time: '02:00 PM', type: 'Technical round' },
    { id: 3, candidate: candidates.find(c => c.id === 1), day: '03', month: 'DEC', time: '11:00 AM', type: 'HR round' }
  ].filter(item => item.candidate)

  return (
    <>
      <PageHeading
        eyebrow="MANAGEMENT"
        title="Interviews"
        subtitle="Coordinate interview schedules and upcoming conversations."
      />

      <section className="panel page-panel">
        <div className="panel-heading">
          <div>
            <h2>Upcoming interviews</h2>
            <p>Interview schedule preview</p>
          </div>
          <span className="status status-interview">18 scheduled</span>
        </div>

        {interviews.map(item => (
          <div className="interview-row" key={item.id}>
            <div className="calendar-date">
              <strong>{item.day}</strong>
              <small>{item.month}</small>
            </div>

            <div className="interview-info">
              <strong>{item.candidate.name}</strong>
              <small>{item.candidate.role} · {item.type}</small>
            </div>

            <span>{item.time}</span>

            <button
              className="secondary-button"
              onClick={() => onSelect(item.candidate)}
            >
              View candidate
            </button>
          </div>
        ))}
      </section>
    </>
  )
}

/* ANALYTICS */

function AnalyticsPage() {
  const metrics = [
    ['Applications received', '248', '+18%'],
    ['Candidates shortlisted', '36', '+12%'],
    ['Interviews completed', '18', '+8%'],
    ['Offers extended', '8', '+5%']
  ]

  return (
    <>
      <PageHeading
        eyebrow="MANAGEMENT"
        title="Hiring Analytics"
        subtitle="Understand recruitment performance and hiring trends."
      />

      <div className="stats-grid compact-stats">
        {metrics.map((m, i) => (
          <StatCard
            key={m[0]}
            icon={['▤', '✧', '▦', '✓'][i]}
            label={m[0]}
            value={m[1]}
            change={m[2]}
            note="vs. previous period"
            color={['blue', 'purple', 'orange', 'green'][i]}
          />
        ))}
      </div>

      <section className="panel page-panel">
        <div className="panel-heading">
          <div>
            <h2>Recruitment funnel</h2>
            <p>Sample candidate distribution by current stage · totals 248</p>
          </div>
        </div>

        {stages.map((stage, i) => (
          <div className="funnel-row" key={stage}>
            <span>{stage}</span>
            <div className="funnel-track">
              <div style={{ width: `${[100, 62, 35, 18, 9][i]}%` }} />
            </div>
            <strong>{[120, 72, 32, 16, 8][i]}</strong>
          </div>
        ))}

        <p className="chart-disclaimer">
          All figures on this dashboard are illustrative demonstration data, not live recruitment records.
        </p>
      </section>
    </>
  )
}

/* CREATE JOB MODAL */

function CreateJobModal({ onClose, onSave }) {
  const [form, setForm] = useState({
    title: '',
    department: 'Engineering',
    location: 'Bangalore',
    type: 'Full-time',
    description: ''
  })

  function update(e) {
    setForm(current => ({
      ...current,
      [e.target.name]: e.target.value
    }))
  }

  function submit(e) {
    e.preventDefault()
    if (!form.title.trim()) return
    onSave(form)
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" onMouseDown={e => e.stopPropagation()}>
        <div className="modal-heading">
          <div>
            <h2>Create a job opening</h2>
            <p>Add the basic details for a new position.</p>
          </div>
          <button className="icon-button" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={submit}>
          <label>
            Job title
            <input
              name="title"
              value={form.title}
              onChange={update}
              placeholder="e.g. Product Designer"
              required
            />
          </label>

          <div className="form-row">
            <label>
              Department
              <select name="department" value={form.department} onChange={update}>
                <option>Engineering</option>
                <option>Design</option>
                <option>Product</option>
                <option>Marketing</option>
                <option>Human Resources</option>
              </select>
            </label>

            <label>
              Location
              <select name="location" value={form.location} onChange={update}>
                <option>Bangalore</option>
                <option>Remote</option>
                <option>Hybrid</option>
                <option>Mumbai</option>
              </select>
            </label>
          </div>

          <label>
            Employment type
            <select name="type" value={form.type} onChange={update}>
              <option>Full-time</option>
              <option>Part-time</option>
              <option>Contract</option>
              <option>Internship</option>
            </select>
          </label>

          <label>
            Job description
            <textarea
              name="description"
              value={form.description}
              onChange={update}
              placeholder="Briefly describe the role..."
              rows="4"
            />
          </label>

          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={onClose}>
              Cancel
            </button>
            <button className="primary-button" type="submit">
              Save as draft
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

/* CANDIDATE PROFILE MODAL */

function CandidateModal({ candidate, onClose, onUpdateStatus }) {
  if (!candidate) return null

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className="modal candidate-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="candidate-modal-title"
        onMouseDown={e => e.stopPropagation()}
      >
        <div className="modal-heading">
          <div>
            <h2 id="candidate-modal-title">Candidate profile</h2>
            <p>Candidate information and application details</p>
          </div>
          <button className="icon-button" onClick={onClose}>✕</button>
        </div>

        <div className="candidate-profile-heading">
          <div className="avatar large-avatar">{candidate.initials}</div>
          <div>
            <h2>{candidate.name}</h2>
            <p>{candidate.role}</p>
            <StatusBadge status={candidate.status} />
          </div>
        </div>

        <div className="profile-section">
          <h3>Contact information</h3>
          <div className="profile-details">
            <div>
              <small>Email address</small>
              <strong>{candidate.email}</strong>
            </div>
            <div>
              <small>Phone number</small>
              <strong>{candidate.phone}</strong>
            </div>
            <div>
              <small>Location</small>
              <strong>{candidate.location}</strong>
            </div>
            <div>
              <small>Experience</small>
              <strong>{candidate.experience}</strong>
            </div>
            <div>
              <small>Education</small>
              <strong>{candidate.education}</strong>
            </div>
            <div>
              <small>Applied date</small>
              <strong>{candidate.date}</strong>
            </div>
          </div>
        </div>

        <div className="profile-section">
          <h3>Skills</h3>
          <div className="skill-list">
            {candidate.skills.map(skill => (
              <span key={skill}>{skill}</span>
            ))}
          </div>
        </div>

        <div className="profile-section">
          <h3>Application details</h3>
          <div className="profile-details">
            <div>
              <small>Position applied</small>
              <strong>{candidate.role}</strong>
            </div>
            <div>
              <small>Current stage</small>
              <StatusBadge status={candidate.status} />
            </div>
          </div>

          <label className="stage-select-label">
            Update recruitment stage
            <select
              value={candidate.status}
              onChange={e => onUpdateStatus(candidate.id, e.target.value)}
            >
              {stages.map(stage => (
                <option key={stage}>{stage}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="modal-actions">
          <button className="secondary-button" onClick={onClose}>
            Close profile
          </button>
        </div>
      </section>
    </div>
  )
}

/* HR MANAGER PROFILE MODAL */

function ProfileModal({ onClose }) {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section className="modal" onMouseDown={e => e.stopPropagation()}>
        <div className="modal-heading">
          <div>
            <h2>HR Manager profile</h2>
            <p>Account information</p>
          </div>
          <button className="icon-button" onClick={onClose}>✕</button>
        </div>

        <div className="candidate-profile-heading">
          <div className="avatar large-avatar profile-avatar">HM</div>
          <div>
            <h2>HR Manager</h2>
            <p>HR Administrator</p>
            <StatusBadge status="Published" />
          </div>
        </div>

        <div className="profile-details profile-details-spaced">
          <div>
            <small>Email</small>
            <strong>hr@acmetech.com</strong>
          </div>
          <div>
            <small>Company</small>
            <strong>Acme Technologies</strong>
          </div>
          <div>
            <small>Account role</small>
            <strong>HR</strong>
          </div>
          <div>
            <small>Workspace</small>
            <strong>Recruitment</strong>
          </div>
        </div>

        <p className="chart-disclaimer">
          Profile information is demonstration data. Account editing will be
          connected to authentication and user management later.
        </p>

        <div className="modal-actions">
          <button className="secondary-button" onClick={onClose}>Close</button>
        </div>
      </section>
    </div>
  )
}

/* MAIN APPLICATION */

function App() {
  const [activePage, setActivePage] = useState('overview')
  const [search, setSearch] = useState('')
  const [jobs, setJobs] = useState(initialJobs)
  const [candidates, setCandidates] = useState(initialCandidates)

  const [showJobModal, setShowJobModal] = useState(false)
  const [selectedCandidate, setSelectedCandidate] = useState(null)
  const [showProfile, setShowProfile] = useState(false)

  const titles = {
    overview: 'Overview',
    jobs: 'Job Management',
    applications: 'Applications',
    candidates: 'Candidates',
    pipeline: 'Recruitment Pipeline',
    interviews: 'Interviews',
    analytics: 'Hiring Analytics'
  }

  const filteredCandidates = useMemo(() => {
    const query = search.trim().toLowerCase()

    if (!query) return candidates

    return candidates.filter(candidate =>
      `${candidate.name} ${candidate.role} ${candidate.email} ${candidate.location}`
        .toLowerCase()
        .includes(query)
    )
  }, [candidates, search])

  const filteredJobs = useMemo(() => {
    const query = search.trim().toLowerCase()

    if (!query) return jobs

    return jobs.filter(job =>
      `${job.title} ${job.department} ${job.location}`
        .toLowerCase()
        .includes(query)
    )
  }, [jobs, search])

  function saveJob(form) {
    setJobs(current => [
      ...current,
      {
        ...form,
        id: Date.now(),
        applicants: 0,
        status: 'Draft',
        date: 'Dec 01, 2026'
      }
    ])

    setShowJobModal(false)
    setSearch('')
    setActivePage('jobs')
  }

  function updateCandidateStatus(id, status) {
    setCandidates(current =>
      current.map(candidate =>
        candidate.id === id ? { ...candidate, status } : candidate
      )
    )

    setSelectedCandidate(current =>
      current && current.id === id ? { ...current, status } : current
    )
  }

  function openCandidate(candidate) {
    setSelectedCandidate(candidate)
    setSearch('')
  }

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        setActivePage={page => {
          setActivePage(page)
          setSearch('')
        }}
        onProfile={() => setShowProfile(true)}
      />

      <main className="main-area">
        <Header
          title={titles[activePage]}
          search={search}
          setSearch={setSearch}
          candidates={candidates}
          jobs={jobs}
          onSelect={openCandidate}
          onJobSelect={() => {
            setActivePage('jobs')
            setSearch('')
          }}
          onProfile={() => setShowProfile(true)}
        />

        <div className="page-content">
          {activePage === 'overview' && (
            <Overview
              candidates={filteredCandidates}
              jobs={filteredJobs}
              onNavigate={page => {
                setActivePage(page)
                setSearch('')
              }}
              onCreateJob={() => setShowJobModal(true)}
              onSelect={openCandidate}
            />
          )}

          {activePage === 'jobs' && (
            <JobsPage
              jobs={filteredJobs}
              setJobs={setJobs}
              onCreateJob={() => setShowJobModal(true)}
            />
          )}

          {activePage === 'applications' && (
            <ApplicationsPage
              candidates={filteredCandidates}
              onSelect={openCandidate}
            />
          )}

          {activePage === 'candidates' && (
            <CandidatesPage
              candidates={filteredCandidates}
              onSelect={openCandidate}
            />
          )}

          {activePage === 'pipeline' && (
            <PipelinePage
              candidates={filteredCandidates}
              onSelect={openCandidate}
            />
          )}

          {activePage === 'interviews' && (
            <InterviewsPage
              candidates={candidates}
              onSelect={openCandidate}
            />
          )}

          {activePage === 'analytics' && <AnalyticsPage />}
        </div>

        <footer className="app-footer">
          <span>© 2026 HireConnect</span>
          <span>Recruitment workspace · UI prototype</span>
        </footer>
      </main>

      {showJobModal && (
        <CreateJobModal
          onClose={() => setShowJobModal(false)}
          onSave={saveJob}
        />
      )}

      {selectedCandidate && (
        <CandidateModal
          candidate={selectedCandidate}
          onClose={() => setSelectedCandidate(null)}
          onUpdateStatus={updateCandidateStatus}
        />
      )}

      {showProfile && (
        <ProfileModal onClose={() => setShowProfile(false)} />
      )}
    </div>
  )
}

export default App
