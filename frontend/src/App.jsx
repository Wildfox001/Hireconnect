import React, { useEffect, useState } from 'react';
import AuthScreen from './components/AuthScreen';
import HiringAnalyticsDashboard from './components/HiringAnalyticsDashboard';
import ResumeUpload from './components/ResumeUpload';
import AdminWorkspace from './components/AdminWorkspace';
import InterviewOfferWorkspace from './components/InterviewOfferWorkspace';
import CandidateProfile from './components/CandidateProfile';
import AccountSettings from './components/AccountSettings';
import {
  adminListCompanies,
  applyToJob,
  createJob,
  deleteJob,
  deleteResume,
  downloadResume,
  fetchCurrentUser,
  getHealth,
  listApplications,
  listCandidates,
  listJobs,
  listResumes,
  respondToOffer,
  updateApplication,
  updateJob,
} from './services/api';

const TOKEN_STORAGE_KEY = 'smart_ats_token';
const STAGES = ['Applied', 'Screening', 'Interview', 'Selected', 'Offered', 'Rejected'];
const OFFER_STATUSES = ['none', 'draft', 'issued', 'accepted', 'declined'];
const JOB_STATUSES = ['published', 'draft', 'closed', 'archived'];
const EMPLOYMENT_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship'];

const fieldStyle = {
  padding: '0.5rem 0.65rem',
  background: '#1f2937',
  color: '#f3f4f6',
  border: '1px solid #374151',
  borderRadius: '6px',
  fontSize: '0.9rem',
};

const cardStyle = {
  background: '#111827',
  border: '1px solid #1f2937',
  borderRadius: '10px',
  padding: '1.25rem',
};

const App = () => {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY) || '');
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));
  const [health, setHealth] = useState({ status: 'checking', database: 'checking' });

  const [activeTab, setActiveTab] = useState('');
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [banner, setBanner] = useState({ type: '', message: '' });
  const [analyticsRefresh, setAnalyticsRefresh] = useState(0);
  const [jobSearch, setJobSearch] = useState('');
  const [jobLocation, setJobLocation] = useState('All');

  // HR Job creation form
  const [jobForm, setJobForm] = useState({
    title: '',
    department: '',
    location: 'Remote',
    employment_type: 'Full-time',
    description: '',
    status: 'published',
  });

  // HR Pipeline filters
  const [pipelineFilter, setPipelineFilter] = useState({ job_id: '', stage: '' });

  // HR Upload target candidate
  const [selectedCandidateId, setSelectedCandidateId] = useState('');

  // Candidate Apply form state keyed by job_id
  const [applyNotes, setApplyNotes] = useState({});
  const [applyResumeChoice, setApplyResumeChoice] = useState({});

  const isStaff = user && (user.role === 'hr' || user.role === 'admin');
  const candidateJobs = jobs.filter((job) => {
    const query = jobSearch.trim().toLowerCase();
    const matchesSearch = !query || `${job.title} ${job.department} ${job.description || ''}`.toLowerCase().includes(query);
    return matchesSearch && (jobLocation === 'All' || job.location === jobLocation);
  });

  const notify = (type, message) => {
    setBanner({ type, message });
  };

  useEffect(() => {
    getHealth()
      .then((h) => setHealth(h))
      .catch(() => setHealth({ status: 'error', database: 'disconnected' }));
  }, []);

  useEffect(() => {
    if (!token) {
      setUser(null);
      setAuthChecking(false);
      return;
    }

    setAuthChecking(true);
    fetchCurrentUser(token)
      .then(({ user: currentUser }) => {
        setUser(currentUser);
        setActiveTab(currentUser.role === 'candidate' ? 'jobs' : currentUser.role === 'admin' ? 'admin' : 'analytics');
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken('');
        setUser(null);
      })
      .finally(() => setAuthChecking(false));
  }, [token]);

  const loadWorkspaceData = async () => {
    if (!token || !user) return;
    try {
      const promises = [
        listJobs(token),
        listApplications(token, isStaff ? pipelineFilter : {}),
        listResumes(token),
      ];

      if (isStaff) {
        promises.push(listCandidates(token));
      }
      const [jobsData, appsData, resumesData, candidatesData] = await Promise.all(promises);
      setJobs(jobsData);
      setApplications(appsData);
      setResumes(resumesData);
      if (isStaff && candidatesData) {
        setCandidates(candidatesData);
        if (!selectedCandidateId && candidatesData.length > 0) {
          setSelectedCandidateId(String(candidatesData[0].id));
        }
      }
    } catch (err) {
      notify('error', err.message);
    }
  };

  useEffect(() => {
    loadWorkspaceData();
  }, [user, token, pipelineFilter]);

  useEffect(() => {
    if (user?.role !== 'admin' || activeTab !== 'jobs') return;
    adminListCompanies(token).then(setCompanies).catch((err) => notify('error', err.message));
  }, [user, token, activeTab]);

  const handleAuthenticated = (newToken, newUser) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
    setToken(newToken);
    setUser(newUser);
    setActiveTab(newUser.role === 'candidate' ? 'jobs' : newUser.role === 'admin' ? 'admin' : 'analytics');
    setBanner({ type: '', message: '' });
  };

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken('');
    setUser(null);
    setJobs([]);
    setApplications([]);
    setResumes([]);
    setCandidates([]);
    setCompanies([]);
    setBanner({ type: '', message: '' });
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    try {
      await createJob(jobForm, token);
      setJobForm({
        company_id: jobForm.company_id,
        title: '',
        department: '',
        location: 'Remote',
        employment_type: 'Full-time',
        description: '',
        status: 'published',
      });
      notify('success', 'Job posting created.');
      setAnalyticsRefresh((n) => n + 1);
      await loadWorkspaceData();
    } catch (err) {
      notify('error', err.message);
    }
  };

  const handleJobStatusChange = async (jobId, status) => {
    try {
      await updateJob(jobId, { status }, token);
      notify('success', 'Job status updated.');
      setAnalyticsRefresh((n) => n + 1);
      await loadWorkspaceData();
    } catch (err) {
      notify('error', err.message);
    }
  };

  const handleDeleteJob = async (jobId) => {
    try {
      await deleteJob(jobId, token);
      notify('success', 'Job deleted.');
      setAnalyticsRefresh((n) => n + 1);
      await loadWorkspaceData();
    } catch (err) {
      notify('error', err.message);
    }
  };

  const handleApply = async (jobId) => {
    try {
      const resumeId = applyResumeChoice[jobId] ? Number(applyResumeChoice[jobId]) : null;
      const notes = applyNotes[jobId] || '';
      await applyToJob({ job_id: jobId, resume_id: resumeId, notes }, token);
      notify('success', 'Application submitted successfully.');
      setApplyNotes((prev) => ({ ...prev, [jobId]: '' }));
      await loadWorkspaceData();
    } catch (err) {
      notify('error', err.message);
    }
  };

  const handleUpdateApplication = async (appId, updates) => {
    try {
      await updateApplication(appId, updates, token);
      notify('success', 'Application updated.');
      setAnalyticsRefresh((n) => n + 1);
      await loadWorkspaceData();
    } catch (err) {
      notify('error', err.message);
    }
  };

  const handleOfferResponse = async (appId, decision) => {
    try {
      await respondToOffer(appId, decision, token);
      notify('success', `Offer ${decision}.`);
      setAnalyticsRefresh((n) => n + 1);
      await loadWorkspaceData();
    } catch (err) {
      notify('error', err.message);
    }
  };

  const handleDownloadResume = async (id, filename) => {
    try {
      await downloadResume(id, filename, token);
    } catch (err) {
      notify('error', err.message);
    }
  };

  const handleDeleteResume = async (id) => {
    try {
      await deleteResume(id, token);
      notify('success', 'Resume deleted.');
      await loadWorkspaceData();
    } catch (err) {
      notify('error', err.message);
    }
  };

  if (authChecking) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: '#9ca3af' }}>Verifying session...</p>
      </div>
    );
  }

  if (!token || !user) {
    return <AuthScreen health={health} onAuthenticated={handleAuthenticated} />;
  }

  const tabs = isStaff
    ? [
        ...(user.role === 'admin' ? [{ id: 'admin', label: 'Admin Console' }] : []),
        { id: 'analytics', label: 'Hiring Analytics' },
        { id: 'jobs', label: `Jobs (${jobs.length})` },
        { id: 'pipeline', label: `Candidate Pipeline (${applications.length})` },
        { id: 'interviews', label: 'Interviews & Offers' },
        { id: 'resumes', label: `Resume Vault (${resumes.length})` },
      ]
    : [
        { id: 'jobs', label: `Open Jobs (${jobs.length})` },
        { id: 'applications', label: `My Applications (${applications.length})` },
        { id: 'interviews', label: 'Interviews & Offers' },
        { id: 'profile', label: 'Profile' },
        { id: 'resumes', label: `My Resumes (${resumes.length})` },
      ];
  tabs.push({ id: 'account', label: 'Account Settings' });

  return (
    <div style={{ maxWidth: '1140px', margin: '0 auto', padding: '1.75rem 1.25rem' }}>
      <header
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          paddingBottom: '1rem',
          marginBottom: '1.25rem',
          borderBottom: '1px solid #1f2937',
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: '1.55rem' }}>Smart Recruitment &amp; ATS</h1>
          <p style={{ margin: '0.35rem 0 0', color: '#9ca3af', fontSize: '0.88rem' }}>
            Signed in as <strong>{user.name}</strong> ({user.email}) &middot;{' '}
            <span style={{ color: '#38bdf8', fontWeight: 600 }}>{user.role.toUpperCase()}</span> &middot; DB:{' '}
            <strong style={{ color: health.database === 'connected' ? '#34d399' : '#f87171' }}>
              {health.database}
            </strong>
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          style={{
            padding: '0.45rem 0.9rem',
            background: '#1f2937',
            color: '#f3f4f6',
            border: '1px solid #374151',
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: 600,
          }}
        >
          Sign Out
        </button>
      </header>

      <nav style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.25rem' }}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => { setActiveTab(tab.id); setBanner({ type: '', message: '' }); }}
            style={{
              padding: '0.5rem 0.95rem',
              borderRadius: '6px',
              border: '1px solid #374151',
              background: activeTab === tab.id ? '#0284c7' : '#111827',
              color: '#f3f4f6',
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {banner.message && (
        <div
          style={{
            marginBottom: '1.25rem',
            padding: '0.75rem 1rem',
            borderRadius: '8px',
            background: banner.type === 'error' ? '#450a0a' : '#052e16',
            border: `1px solid ${banner.type === 'error' ? '#dc2626' : '#16a34a'}`,
            color: banner.type === 'error' ? '#fca5a5' : '#86efac',
          }}
        >
          {banner.message}
        </div>
      )}

      {/* HR / ADMIN: ANALYTICS */}
      {isStaff && activeTab === 'analytics' && (
        <HiringAnalyticsDashboard token={token} refreshTrigger={analyticsRefresh} />
      )}

      {user.role === 'admin' && activeTab === 'admin' && <AdminWorkspace token={token} />}

      {activeTab === 'account' && <AccountSettings key={user.id} user={user} token={token} onUpdate={(username) => setUser((current) => ({ ...current, username }))} />}

      {activeTab === 'interviews' && <InterviewOfferWorkspace token={token} role={user.role} />}

      {user.role === 'candidate' && activeTab === 'profile' && <CandidateProfile token={token} />}

      {/* HR / ADMIN: JOBS MANAGEMENT */}
      {isStaff && activeTab === 'jobs' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
          <form onSubmit={handleCreateJob} style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <h2 style={{ margin: 0 }}>Create Job Posting</h2>
            {user.role === 'admin' && <select
              required
              aria-label="Company for job posting"
              value={jobForm.company_id || ''}
              onChange={(e) => setJobForm({ ...jobForm, company_id: e.target.value })}
              style={fieldStyle}
            >
              <option value="">Select a company</option>
              {companies.map((company) => <option key={company.id} value={company.id}>{company.company_name}</option>)}
            </select>}
            <input
              type="text"
              required
              placeholder="Job Title (e.g. Senior Backend Engineer)"
              value={jobForm.title}
              onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
              style={fieldStyle}
            />
            <input
              type="text"
              required
              placeholder="Department (e.g. Engineering)"
              value={jobForm.department}
              onChange={(e) => setJobForm({ ...jobForm, department: e.target.value })}
              style={fieldStyle}
            />
            <div style={{ display: 'flex', gap: '0.6rem' }}>
              <input
                type="text"
                placeholder="Location"
                value={jobForm.location}
                onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })}
                style={{ ...fieldStyle, flex: 1 }}
              />
              <select
                value={jobForm.employment_type}
                onChange={(e) => setJobForm({ ...jobForm, employment_type: e.target.value })}
                style={fieldStyle}
              >
                {EMPLOYMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <select
              value={jobForm.status}
              onChange={(e) => setJobForm({ ...jobForm, status: e.target.value })}
              style={fieldStyle}
            >
              {JOB_STATUSES.map((s) => <option key={s} value={s}>Status: {s}</option>)}
            </select>
            <textarea
              rows={3}
              placeholder="Role summary and requirements..."
              value={jobForm.description}
              onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
              style={{ ...fieldStyle, resize: 'vertical' }}
            />
            <button
              type="submit"
              style={{ padding: '0.6rem 1rem', background: '#0284c7', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}
            >
              Publish Job
            </button>
          </form>

          <div style={cardStyle}>
            <h2 style={{ marginTop: 0 }}>All Job Postings ({jobs.length})</h2>
            {jobs.length === 0 ? (
              <p style={{ color: '#9ca3af' }}>No jobs created yet. Use the form to create your first job opening.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {jobs.map((job) => (
                  <div key={job.id} style={{ padding: '0.9rem', background: '#1f2937', borderRadius: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                      <div>
                        <strong style={{ fontSize: '1.05rem' }}>{job.title}</strong>
                        <div style={{ color: '#9ca3af', fontSize: '0.85rem', marginTop: '0.2rem' }}>
                          {job.department} &middot; {job.location} &middot; {job.employment_type} &middot; {job.application_count} applicant(s)
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
                        <select
                          aria-label={`Status for ${job.title}`}
                          value={job.status}
                          onChange={(e) => handleJobStatusChange(job.id, e.target.value)}
                          style={{ ...fieldStyle, padding: '0.3rem 0.45rem', fontSize: '0.82rem' }}
                        >
                          {JOB_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                        <button
                          type="button"
                          onClick={() => handleDeleteJob(job.id)}
                          style={{ padding: '0.3rem 0.55rem', background: '#991b1b', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer', fontSize: '0.8rem' }}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                    {job.description && (
                      <p style={{ margin: '0.55rem 0 0', color: '#d1d5db', fontSize: '0.88rem' }}>{job.description}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* HR / ADMIN: CANDIDATE PIPELINE */}
      {isStaff && activeTab === 'pipeline' && (
        <div style={cardStyle}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
            <h2 style={{ margin: 0 }}>Candidate Pipeline</h2>
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <select
                value={pipelineFilter.job_id}
                onChange={(e) => setPipelineFilter({ ...pipelineFilter, job_id: e.target.value })}
                style={fieldStyle}
              >
                <option value="">All Jobs</option>
                {jobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
              </select>
              <select
                value={pipelineFilter.stage}
                onChange={(e) => setPipelineFilter({ ...pipelineFilter, stage: e.target.value })}
                style={fieldStyle}
              >
                <option value="">All Stages</option>
                {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          {applications.length === 0 ? (
            <p style={{ color: '#9ca3af' }}>No candidate applications match the current filters.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {applications.map((app) => (
                <div key={app.id} style={{ padding: '1rem', background: '#1f2937', borderRadius: '8px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '1rem', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>
                      {app.candidate_name} <span style={{ color: '#9ca3af', fontWeight: 400 }}>({app.candidate_email})</span>
                    </div>
                    <div style={{ color: '#38bdf8', fontSize: '0.9rem', marginTop: '0.2rem' }}>
                      {app.job_title} &middot; {app.job_department}
                    </div>
                    {app.notes && (
                      <div style={{ color: '#d1d5db', fontSize: '0.85rem', marginTop: '0.35rem' }}>
                        Note: {app.notes}
                      </div>
                    )}
                    <div style={{ color: '#9ca3af', fontSize: '0.8rem', marginTop: '0.3rem' }}>
                      Applied: {new Date(app.applied_at).toLocaleString()}
                      {app.hired_at ? ` · Hired: ${new Date(app.hired_at).toLocaleString()}` : ''}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
                    {app.resume_id && (
                      <button
                        type="button"
                        onClick={() => handleDownloadResume(app.resume_id, app.resume_filename)}
                        style={{ padding: '0.4rem 0.7rem', background: '#0369a1', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.85rem' }}
                      >
                        Resume ({app.resume_filename})
                      </button>
                    )}

                    <select
                      aria-label={`Stage for ${app.candidate_name}`}
                      value={app.stage}
                      onChange={(e) => handleUpdateApplication(app.id, { stage: e.target.value })}
                      style={fieldStyle}
                    >
                      {STAGES.map((s) => <option key={s} value={s}>Stage: {s}</option>)}
                    </select>

                    <select
                      aria-label={`Offer status for ${app.candidate_name}`}
                      value={app.offer_status}
                      onChange={(e) => handleUpdateApplication(app.id, { offer_status: e.target.value })}
                      style={fieldStyle}
                    >
                      {OFFER_STATUSES.map((o) => <option key={o} value={o}>Offer: {o}</option>)}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CANDIDATE: OPEN JOBS BOARD */}
      {!isStaff && activeTab === 'jobs' && (
        <div style={cardStyle}>
          <h2 style={{ marginTop: 0 }}>Open Positions ({candidateJobs.length})</h2>
          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
            <input aria-label="Search jobs" placeholder="Search jobs or departments" value={jobSearch} onChange={(e) => setJobSearch(e.target.value)} style={{ ...fieldStyle, flex: '1 1 240px' }} />
            <select aria-label="Filter jobs by location" value={jobLocation} onChange={(e) => setJobLocation(e.target.value)} style={fieldStyle}>
              <option value="All">All locations</option>
              {[...new Set(jobs.map((job) => job.location).filter(Boolean))].map((location) => <option key={location} value={location}>{location}</option>)}
            </select>
          </div>
          {candidateJobs.length === 0 ? (
            <p style={{ color: '#9ca3af' }}>No open jobs published right now. Check back soon.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {candidateJobs.map((job) => (
                <div key={job.id} style={{ padding: '1rem', background: '#1f2937', borderRadius: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
                    <div>
                      <h3 style={{ margin: 0 }}>{job.title}</h3>
                      <div style={{ color: '#9ca3af', fontSize: '0.88rem', marginTop: '0.2rem' }}>
                        {job.department} &middot; {job.location} &middot; {job.employment_type}
                      </div>
                    </div>
                    {job.has_applied && (
                      <span style={{ padding: '0.3rem 0.7rem', background: '#065f46', color: '#6ee7b7', borderRadius: '999px', fontSize: '0.82rem', fontWeight: 600 }}>
                        Applied
                      </span>
                    )}
                  </div>

                  {job.description && (
                    <p style={{ color: '#d1d5db', margin: '0.65rem 0' }}>{job.description}</p>
                  )}

                  {!job.has_applied && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginTop: '0.85rem', alignItems: 'center' }}>
                      <select
                        value={applyResumeChoice[job.id] || ''}
                        onChange={(e) => setApplyResumeChoice({ ...applyResumeChoice, [job.id]: e.target.value })}
                        style={fieldStyle}
                      >
                        <option value="">No resume attached (optional)</option>
                        {resumes.map((r) => (
                          <option key={r.id} value={r.id}>{r.original_filename}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        placeholder="Short cover note (optional)"
                        value={applyNotes[job.id] || ''}
                        onChange={(e) => setApplyNotes({ ...applyNotes, [job.id]: e.target.value })}
                        style={{ ...fieldStyle, flex: 1, minWidth: '200px' }}
                      />
                      <button
                        type="button"
                        onClick={() => handleApply(job.id)}
                        style={{ padding: '0.5rem 0.95rem', background: '#0284c7', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}
                      >
                        Apply Now
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CANDIDATE: MY APPLICATIONS */}
      {!isStaff && activeTab === 'applications' && (
        <div style={cardStyle}>
          <h2 style={{ marginTop: 0 }}>My Applications ({applications.length})</h2>
          {applications.length === 0 ? (
            <p style={{ color: '#9ca3af' }}>You have not applied to any jobs yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {applications.map((app) => (
                <div key={app.id} style={{ padding: '1rem', background: '#1f2937', borderRadius: '8px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
                  <div>
                    <strong style={{ fontSize: '1.05rem' }}>{app.job_title}</strong>
                    <div style={{ color: '#9ca3af', fontSize: '0.86rem', marginTop: '0.2rem' }}>
                      {app.job_department} &middot; {app.job_location} &middot; Applied {new Date(app.applied_at).toLocaleDateString()}
                    </div>
                    <div style={{ marginTop: '0.45rem', display: 'flex', gap: '0.6rem', flexWrap: 'wrap', fontSize: '0.85rem' }}>
                      <span style={{ padding: '0.2rem 0.6rem', background: '#1e3a8a', color: '#93c5fd', borderRadius: '999px' }}>
                        Stage: {app.stage}
                      </span>
                      <span style={{ padding: '0.2rem 0.6rem', background: '#374151', color: '#e5e7eb', borderRadius: '999px' }}>
                        Offer: {app.offer_status}
                      </span>
                    </div>
                  </div>

                  {app.offer_status === 'issued' && (
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        type="button"
                        onClick={() => handleOfferResponse(app.id, 'accepted')}
                        style={{ padding: '0.45rem 0.85rem', background: '#15803d', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}
                      >
                        Accept Offer
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOfferResponse(app.id, 'declined')}
                        style={{ padding: '0.45rem 0.85rem', background: '#991b1b', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}
                      >
                        Decline Offer
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* RESUMES (SHARED FOR CANDIDATE & HR/ADMIN) */}
      {activeTab === 'resumes' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
          <div style={cardStyle}>
            {isStaff && (
              <div style={{ marginBottom: '1rem' }}>
                <label htmlFor="target-candidate-select" style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.85rem', color: '#9ca3af' }}>
                  Select Candidate:
                </label>
                {candidates.length === 0 ? (
                  <p style={{ color: '#9ca3af', margin: 0 }}>No candidate accounts registered yet.</p>
                ) : (
                  <select
                    id="target-candidate-select"
                    value={selectedCandidateId}
                    onChange={(e) => setSelectedCandidateId(e.target.value)}
                    style={{ ...fieldStyle, width: '100%' }}
                  >
                    {candidates.map((c) => (
                      <option key={c.id} value={c.id}>{c.name} ({c.email})</option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {(!isStaff || selectedCandidateId) && (
              <ResumeUpload
                candidateId={isStaff ? Number(selectedCandidateId) : user.id}
                token={token}
                onUploadSuccess={loadWorkspaceData}
              />
            )}
          </div>

          <div style={cardStyle}>
            <h2 style={{ marginTop: 0 }}>{isStaff ? 'Candidate Resumes' : 'My Uploaded Resumes'} ({resumes.length})</h2>
            {resumes.length === 0 ? (
              <p style={{ color: '#9ca3af' }}>No resumes uploaded yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {resumes.map((r) => (
                  <div
                    key={r.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.75rem',
                      padding: '0.75rem',
                      background: '#1f2937',
                      borderRadius: '8px',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600 }}>{r.original_filename}</div>
                      <small style={{ color: '#9ca3af' }}>
                        {r.candidate_name} &middot; {(r.file_size_bytes / 1024).toFixed(1)} KB
                        {r.job_title ? ` · Applied to: ${r.job_title}` : ''}
                      </small>
                    </div>
                    <div style={{ display: 'flex', gap: '0.45rem' }}>
                      <button
                        type="button"
                        onClick={() => handleDownloadResume(r.id, r.original_filename)}
                        style={{ padding: '0.35rem 0.7rem', background: '#0284c7', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer' }}
                      >
                        Download
                      </button>
                      {user.role !== 'hr' && <button
                        type="button"
                        onClick={() => handleDeleteResume(r.id)}
                        style={{ padding: '0.35rem 0.7rem', background: '#991b1b', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer' }}
                      >
                        Delete
                      </button>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
