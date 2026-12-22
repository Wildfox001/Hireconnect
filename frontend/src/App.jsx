import React, { useCallback, useEffect, useRef, useState } from 'react';
import AuthScreen from './components/AuthScreen';
import HiringAnalyticsDashboard from './components/HiringAnalyticsDashboard';
import ResumeUpload from './components/ResumeUpload';
import AdminWorkspace from './components/AdminWorkspace';
import InterviewOfferWorkspace from './components/InterviewOfferWorkspace';
import CandidateProfile from './components/CandidateProfile';
import AccountSettings from './components/AccountSettings';
import { PortalShell, WorkspaceOverview, AccessGuide, AuditLog } from './components/PortalShell';
import CandidateJobs from './components/CandidateJobs';
import RecruitmentBoard from './components/RecruitmentBoard';
import { useLiveRefresh } from './services/liveRefresh';
import { applyPreferences, readPreferences } from './services/preferences';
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
const JOB_STATUSES = ['published', 'draft', 'closed', 'archived'];
const EMPLOYMENT_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship'];

const fieldStyle = {
  padding: '0.5rem 0.65rem',
  background: '#f1f5f9',
  color: '#24344d',
  border: '1px solid #cbd5e1',
  borderRadius: '6px',
  fontSize: '0.9rem',
};

const cardStyle = {
  background: '#ffffff',
  border: '1px solid #dce5f1',
  borderRadius: '16px',
  boxShadow: '0 3px 12px #213b6410',
  padding: '1.5rem',
};

const App = () => {
  useEffect(() => { applyPreferences(readPreferences()); }, []);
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
  const [lastSync, setLastSync] = useState(null);
  const [syncError, setSyncError] = useState('');
  const requestVersion = useRef(0);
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
  const [editingJobId, setEditingJobId] = useState(null);

  // HR Pipeline filters
  const [pipelineFilter, setPipelineFilter] = useState({ job_id: '', stage: '' });

  // HR Upload target candidate
  const [selectedCandidateId, setSelectedCandidateId] = useState('');
  const [resumeApplicationId, setResumeApplicationId] = useState('');

  // Candidate Apply form state keyed by job_id
  const [applyNotes, setApplyNotes] = useState({});
  const [applyResumeChoice, setApplyResumeChoice] = useState({});

  const isStaff = user && (user.role === 'hr' || user.role === 'admin');
  const candidateJobs = jobs.filter((job) => {
    const query = jobSearch.trim().toLowerCase();
    const matchesSearch = !query || `${job.title} ${job.department} ${job.description || ''}`.toLowerCase().includes(query);
    return matchesSearch && (jobLocation === 'All' || job.location === jobLocation);
  });
  const pipelineApplications = applications.filter((app) =>
    (!pipelineFilter.job_id || String(app.job_id) === String(pipelineFilter.job_id)) &&
    (!pipelineFilter.stage || app.stage === pipelineFilter.stage)
  );

  const notify = (type, message) => {
    setBanner({ type, message });
  };

  useLiveRefresh(() => {
    getHealth()
      .then((h) => setHealth(h))
      .catch(() => setHealth({ status: 'error', database: 'disconnected' }));
  });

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
        setActiveTab(currentUser.role === 'candidate' ? 'jobs' : 'overview');
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken('');
        setUser(null);
      })
      .finally(() => setAuthChecking(false));
  }, [token]);

  const loadWorkspaceData = useCallback(async () => {
    if (!token || !user) return;
    const version = ++requestVersion.current;
    const tasks = [listJobs(token), listApplications(token), listResumes(token)];
    if (isStaff) tasks.push(listCandidates(token));
    const results = await Promise.allSettled(tasks);
    if (version !== requestVersion.current) return;
    const setters = [setJobs, setApplications, setResumes, (items) => {
      setCandidates(items);
      setSelectedCandidateId((current) => items.some((item) => String(item.id) === current) ? current : String(items[0]?.id || ''));
    }];
    results.forEach((result, index) => { if (result.status === 'fulfilled') setters[index](result.value); });
    const failed = results.filter((result) => result.status === 'rejected');
    setSyncError(failed.length ? 'Some workspace data could not refresh. ' + failed[0].reason.message : '');
    if (!failed.length) setLastSync(new Date());
  }, [token, user?.id, isStaff]);

  useEffect(() => () => { requestVersion.current += 1; }, [token, user?.id]);
  useLiveRefresh(loadWorkspaceData, Boolean(token && user));

  useEffect(() => {
    if (user?.role !== 'admin' || activeTab !== 'jobs') return;
    adminListCompanies(token).then(setCompanies).catch((err) => notify('error', err.message));
  }, [user, token, activeTab]);

  const handleAuthenticated = (newToken, newUser) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
    setToken(newToken);
    setUser(newUser);
    setActiveTab(newUser.role === 'candidate' ? 'jobs' : 'overview');
    setBanner({ type: '', message: '' });
  };

  const handleLogout = () => {
    requestVersion.current += 1;
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken('');
    setUser(null);
    setJobs([]);
    setApplications([]);
    setResumes([]);
    setCandidates([]);
    setCompanies([]);
    setSelectedCandidateId('');
    setResumeApplicationId('');
    setLastSync(null);
    setSyncError('');
    setBanner({ type: '', message: '' });
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    try {
      if (editingJobId) await updateJob(editingJobId, jobForm, token);
      else await createJob(jobForm, token);
      setJobForm({
        company_id: jobForm.company_id,
        title: '',
        department: '',
        location: 'Remote',
        employment_type: 'Full-time',
        description: '',
        status: 'published',
      });
      notify('success', editingJobId ? 'Job posting updated.' : 'Job posting created.');
      setEditingJobId(null);
      setAnalyticsRefresh((n) => n + 1);
      await loadWorkspaceData();
    } catch (err) {
      notify('error', err.message);
    }
  };

  const editJob = (job) => {
    setEditingJobId(job.id);
    setJobForm({ company_id: job.company_id, title: job.title, department: job.department,
      location: job.location, employment_type: job.employment_type, description: job.description || '', status: job.status });
  };
  const cancelJobEdit = () => {
    setEditingJobId(null);
    setJobForm({ title: '', department: '', location: 'Remote', employment_type: 'Full-time', description: '', status: 'published' });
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
      return true;
    } catch (err) {
      notify('error', err.message);
      return false;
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
        <p style={{ color: '#64748b' }}>Verifying session...</p>
      </div>
    );
  }

  if (!token || !user) {
    return <AuthScreen health={health} onAuthenticated={handleAuthenticated} />;
  }

  const navigate = (id) => { setActiveTab(id); setBanner({ type: '', message: '' }); };
  return (
    <PortalShell user={user} active={activeTab} navigate={navigate} logout={handleLogout} lastSync={lastSync}
      refresh={() => { window.dispatchEvent(new Event('hireconnect:changed')); loadWorkspaceData(); }}>
      {syncError && <p className="portal-sync-warning" role="alert">{syncError}</p>}
      {banner.message && (
        <div
          style={{
            marginBottom: '1.25rem',
            padding: '0.75rem 1rem',
            borderRadius: '8px',
            background: banner.type === 'error' ? '#fef2f2' : '#f0fdf4',
            border: `1px solid ${banner.type === 'error' ? '#dc2626' : '#16a34a'}`,
            color: banner.type === 'error' ? '#b91c1c' : '#166534',
          }}
        >
          {banner.message}
        </div>
      )}

      {/* HR / ADMIN: ANALYTICS */}
      {isStaff && activeTab === 'analytics' && (
        <HiringAnalyticsDashboard token={token} refreshTrigger={analyticsRefresh} />
      )}

      {isStaff && activeTab === 'overview' && <WorkspaceOverview user={user} jobs={jobs} applications={applications} resumes={resumes} navigate={navigate} token={token} ready={Boolean(lastSync)} />}
      {user.role === 'admin' && activeTab === 'users' && <AdminWorkspace token={token} />}
      {user.role === 'admin' && activeTab === 'audit' && <AuditLog token={token} />}
      {user.role === 'admin' && ['roles', 'modules', 'health'].includes(activeTab) && <AccessGuide section={activeTab} health={health} navigate={navigate} />}
      {isStaff && activeTab === 'candidates' && <section className="portal-panel"><h2>Candidate directory</h2><p>Candidates available to your workspace.</p>
        {candidates.map((c) => <details className="portal-directory-entry" key={c.id}>
          <summary><strong>{c.name || c.full_name}</strong> · {c.email}</summary>
          <p>Skills · {c.skills || 'Not provided'}</p>
          <p>Education · {c.education || 'Not provided'}</p>
          <p>Location · {c.current_location || 'Not provided'} · Experience · {c.experience_years ?? 'Not provided'}</p>
        </details>)}
        {!candidates.length && <p>No candidates available.</p>}
        <button className="portal-action" onClick={() => navigate('pipeline')}>Open applications →</button>
      </section>}
      {isStaff && activeTab === 'board' && <RecruitmentBoard applications={applications} jobs={jobs} stages={STAGES} ready={Boolean(lastSync)}
        onMove={handleUpdateApplication} onDownload={handleDownloadResume}
        onReview={(stage) => { setPipelineFilter({ job_id: '', stage }); navigate('pipeline'); }} />}

      {activeTab === 'account' && <AccountSettings key={user.id} user={user} token={token} onSignOut={handleLogout} onUpdate={(username) => setUser((current) => ({ ...current, username }))} />}

      {activeTab === 'interviews' && <InterviewOfferWorkspace token={token} role={user.role} />}

      {user.role === 'candidate' && activeTab === 'profile' && <CandidateProfile token={token} onSaved={(profile) => setUser((current) => ({ ...current, name: profile.name }))} />}

      {/* HR / ADMIN: JOBS MANAGEMENT */}
      {isStaff && activeTab === 'jobs' && (
        <section>
        <div className="workspace-page-heading"><div className="portal-eyebrow">Recruitment</div><h1>Job Management</h1><p>Create and maintain your published and draft openings.</p></div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
          <form onSubmit={handleCreateJob} style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <h2 style={{ margin: 0 }}>{editingJobId ? 'Edit Job Posting' : 'Create Job Posting'}</h2>
            {user.role === 'admin' && <select
              required
              disabled={Boolean(editingJobId)}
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
              aria-label="Job title"
              placeholder="Job Title (e.g. Senior Backend Engineer)"
              value={jobForm.title}
              onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
              style={fieldStyle}
            />
            <input
              type="text"
              required
              aria-label="Department"
              placeholder="Department (e.g. Engineering)"
              value={jobForm.department}
              onChange={(e) => setJobForm({ ...jobForm, department: e.target.value })}
              style={fieldStyle}
            />
            <div style={{ display: 'flex', gap: '0.6rem' }}>
              <input
                type="text"
                aria-label="Location"
                placeholder="Location"
                value={jobForm.location}
                onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })}
                style={{ ...fieldStyle, flex: 1 }}
              />
              <select
                aria-label="Employment type"
                value={jobForm.employment_type}
                onChange={(e) => setJobForm({ ...jobForm, employment_type: e.target.value })}
                style={fieldStyle}
              >
                {EMPLOYMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <select
              aria-label="Job status"
              value={jobForm.status}
              onChange={(e) => setJobForm({ ...jobForm, status: e.target.value })}
              style={fieldStyle}
            >
              {JOB_STATUSES.map((s) => <option key={s} value={s}>Status: {s}</option>)}
            </select>
            <textarea
              aria-label="Job description"
              rows={3}
              placeholder="Role summary and requirements..."
              value={jobForm.description}
              onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
              style={{ ...fieldStyle, resize: 'vertical' }}
            />
            <button
              type="submit"
              style={{ padding: '0.6rem 1rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}
            >
              {editingJobId ? 'Save changes' : 'Create job posting'}
            </button>
            {editingJobId && <button type="button" onClick={cancelJobEdit}>Cancel edit</button>}
          </form>

          <div style={cardStyle}>
            <h2 style={{ marginTop: 0 }}>All Job Postings ({jobs.length})</h2>
            {jobs.length === 0 ? (
              <p style={{ color: '#64748b' }}>No jobs created yet. Use the form to create your first job opening.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {jobs.map((job) => (
                  <div key={job.id} style={{ padding: '0.9rem', background: '#f1f5f9', borderRadius: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                      <div>
                        <strong style={{ fontSize: '1.05rem' }}>{job.title}</strong>
                        <div style={{ color: '#64748b', fontSize: '0.85rem', marginTop: '0.2rem' }}>
                          {job.department} &middot; {job.location} &middot; {job.employment_type} &middot; {job.application_count} applicant(s)
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
                        <button type="button" onClick={() => editJob(job)}>Edit</button>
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
                      <p style={{ margin: '0.55rem 0 0', color: '#475569', fontSize: '0.88rem' }}>{job.description}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        </section>
      )}

      {/* HR / ADMIN: CANDIDATE PIPELINE */}
      {isStaff && activeTab === 'pipeline' && (
        <section>
        <div className="workspace-page-heading"><div className="portal-eyebrow">Recruitment</div><h1>Applications</h1><p>Review candidates and update their hiring stages.</p></div>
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

          {pipelineApplications.length === 0 ? (
            <p style={{ color: '#64748b' }}>No candidate applications match the current filters.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {pipelineApplications.map((app) => (
                <div key={app.id} style={{ padding: '1rem', background: '#f1f5f9', borderRadius: '8px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '1rem', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>
                      {app.candidate_name} <span style={{ color: '#64748b', fontWeight: 400 }}>({app.candidate_email})</span>
                    </div>
                    <div style={{ color: '#2563eb', fontSize: '0.9rem', marginTop: '0.2rem' }}>
                      {app.job_title} &middot; {app.job_department}
                    </div>
                    {app.notes && (
                      <div style={{ color: '#475569', fontSize: '0.85rem', marginTop: '0.35rem' }}>
                        Note: {app.notes}
                      </div>
                    )}
                    <div style={{ color: '#64748b', fontSize: '0.8rem', marginTop: '0.3rem' }}>
                      Applied: {new Date(app.applied_at).toLocaleString()}
                      {app.hired_at ? ` · Hired: ${new Date(app.hired_at).toLocaleString()}` : ''}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
                    {app.resume_id && (
                      <button
                        type="button"
                        onClick={() => handleDownloadResume(app.resume_id, app.resume_filename)}
                        style={{ padding: '0.4rem 0.7rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.85rem' }}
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

                    <button type="button" onClick={() => navigate('interviews')}>Offer: {app.offer_status}</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        </section>
      )}

      {!isStaff && activeTab === 'jobs' && <CandidateJobs jobs={candidateJobs} allJobs={jobs}
        search={jobSearch} setSearch={setJobSearch} location={jobLocation} setLocation={setJobLocation}
        resumes={resumes} notes={applyNotes} setNotes={setApplyNotes} choices={applyResumeChoice}
        setChoices={setApplyResumeChoice} apply={handleApply} ready={Boolean(lastSync)} />}

      {/* CANDIDATE: MY APPLICATIONS */}
      {!isStaff && activeTab === 'applications' && (
        <div style={cardStyle}>
          <h2 style={{ marginTop: 0 }}>My Applications ({applications.length})</h2>
          {applications.length === 0 ? (
            <p style={{ color: '#64748b' }}>You have not applied to any jobs yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {applications.map((app) => (
                <div key={app.id} style={{ padding: '1rem', background: '#f1f5f9', borderRadius: '8px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
                  <div>
                    <strong style={{ fontSize: '1.05rem' }}>{app.job_title}</strong>
                    <div style={{ color: '#64748b', fontSize: '0.86rem', marginTop: '0.2rem' }}>
                      {app.job_department} &middot; {app.job_location} &middot; Applied {new Date(app.applied_at).toLocaleDateString()}
                    </div>
                    <div style={{ marginTop: '0.45rem', display: 'flex', gap: '0.6rem', flexWrap: 'wrap', fontSize: '0.85rem' }}>
                      <span style={{ padding: '0.2rem 0.6rem', background: '#dbeafe', color: '#1e40af', borderRadius: '999px' }}>
                        Stage: {app.stage}
                      </span>
                      <span style={{ padding: '0.2rem 0.6rem', background: '#cbd5e1', color: '#334155', borderRadius: '999px' }}>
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
        <section>
        <div className="workspace-page-heading"><div className="portal-eyebrow">Documents</div><h1>{isStaff ? 'Resume Vault' : 'My Resumes'}</h1><p>Upload, view and manage resume files.</p></div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
          <div style={cardStyle}>
            {isStaff && (
              <div style={{ marginBottom: '1rem' }}>
                <label htmlFor="target-candidate-select" style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.85rem', color: '#64748b' }}>
                  Select Candidate:
                </label>
                {candidates.length === 0 ? (
                  <p style={{ color: '#64748b', margin: 0 }}>No candidate accounts registered yet.</p>
                ) : (
                  <select
                    id="target-candidate-select"
                    value={selectedCandidateId}
                    onChange={(e) => { setSelectedCandidateId(e.target.value); setResumeApplicationId(''); }}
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
              <>
              <label className="resume-association">Attach to application (optional)
                <select value={resumeApplicationId} onChange={(e) => setResumeApplicationId(e.target.value)}>
                  <option value="">Keep in resume vault only</option>
                  {applications.filter((app) => !isStaff || String(app.candidate_id) === selectedCandidateId).map((app) =>
                    <option key={app.id} value={app.id}>{app.job_title} · {new Date(app.applied_at).toLocaleDateString()}</option>)}
                </select>
                {resumeApplicationId && <small>This replaces the current resume on that application.</small>}
              </label>
              <ResumeUpload
                maxSizeMb={health.max_resume_mb || 5}
                candidateId={isStaff ? Number(selectedCandidateId) : user.id}
                applicationId={resumeApplicationId || null}
                token={token}
                onUploadSuccess={() => { setResumeApplicationId(''); loadWorkspaceData(); }}
              />
              </>
            )}
          </div>

          <div style={cardStyle}>
            <h2 style={{ marginTop: 0 }}>{isStaff ? 'Candidate Resumes' : 'My Uploaded Resumes'} ({resumes.length})</h2>
            {resumes.length === 0 ? (
              <p style={{ color: '#64748b' }}>No resumes uploaded yet.</p>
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
                      background: '#f1f5f9',
                      borderRadius: '8px',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600 }}>{r.original_filename}</div>
                      <small style={{ color: '#64748b' }}>
                        {r.candidate_name} &middot; {(r.file_size_bytes / 1024).toFixed(1)} KB
                        {r.job_title ? ` · Applied to: ${r.job_title}` : ''}
                      </small>
                    </div>
                    <div style={{ display: 'flex', gap: '0.45rem' }}>
                      <button
                        type="button"
                        onClick={() => handleDownloadResume(r.id, r.original_filename)}
                        style={{ padding: '0.35rem 0.7rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer' }}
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
        </section>
      )}
    </PortalShell>
  );
};

export default App;
