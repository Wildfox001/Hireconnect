import { useState } from 'react';
import './App.css';

function App() {
  const [activeTab, setActiveTab] = useState('jobs');
  const [selectedJob, setSelectedJob] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('All');
  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [registerData, setRegisterData] = useState({ name: '', email: '', skills: '', password: '' });
  const [formError, setFormError] = useState('');

  const sampleJobs = [
    { id: 1, title: 'Frontend React Developer', company: 'Qveto Tech', location: 'Remote', stipend: '₹6,000/mo', skills: 'HTML, CSS, JavaScript, React.js', description: 'Build responsive candidate interfaces and integrate REST APIs.' },
    { id: 2, title: 'Backend Node.js Intern', company: 'HireConnect Systems', location: 'Bangalore', stipend: '₹8,000/mo', skills: 'Node.js, Express, MongoDB', description: 'Develop scalable APIs and structure database schemas.' },
    { id: 3, title: 'Full Stack Web Developer', company: 'CloudScale India', location: 'Remote', stipend: '₹10,000/mo', skills: 'MERN Stack, Git, REST APIs', description: 'End-to-end feature development for SaaS recruitment tools.' }
  ];

  const filteredJobs = sampleJobs.filter((job) => {
    const matchesSearch = job.title.toLowerCase().includes(searchQuery.toLowerCase()) || job.company.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesLocation = locationFilter === 'All' || job.location === locationFilter;
    return matchesSearch && matchesLocation;
  });

  const [applications, setApplications] = useState([
    { id: 101, jobTitle: 'Frontend React Developer', company: 'Qveto Tech', date: '28 Nov 2026', status: 'Under Review' }
  ]);

  const [profile, setProfile] = useState({
    name: 'Prince Kaushal',
    email: 'harshit@example.com',
    skills: 'HTML, CSS, JavaScript, React',
    resumeLink: 'https://google.com'
  });

  const handleApply = (job) => {
    if (applications.some((app) => app.jobTitle === job.title)) {
      alert('Already applied!');
      return;
    }
    setApplications([...applications, { id: Date.now(), jobTitle: job.title, company: job.company, date: '05 Dec 2026', status: 'Applied' }]);
    alert('Applied successfully!');
    setSelectedJob(null);
    setActiveTab('applications');
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    if (!loginData.email.includes('@')) return setFormError('Enter a valid email.');
    if (loginData.password.length < 6) return setFormError('Password must be 6+ chars.');
    setFormError('');
    alert('Login Successful!');
    setActiveTab('jobs');
  };

  const handleRegisterSubmit = (e) => {
    e.preventDefault();
    if (registerData.name.trim().length < 3) return setFormError('Name must be 3+ chars.');
    if (!registerData.email.includes('@')) return setFormError('Enter a valid email.');
    if (registerData.password.length < 6) return setFormError('Password must be 6+ chars.');
    setFormError('');
    alert('Registered! Please Login.');
    setActiveTab('login');
  };

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSelectedJob(null);
    setFormError('');
  };

  return (
    <div>
      <nav className="navbar">
        <h2>HireConnect — Candidate Portal</h2>
        <div className="nav-links">
          <button className={activeTab === 'jobs' ? 'active' : ''} onClick={() => switchTab('jobs')}>Available Jobs</button>
          <button className={activeTab === 'applications' ? 'active' : ''} onClick={() => switchTab('applications')}>My Applications ({applications.length})</button>
          <button className={activeTab === 'profile' ? 'active' : ''} onClick={() => switchTab('profile')}>Profile</button>
          <button className={activeTab === 'login' ? 'active' : ''} onClick={() => switchTab('login')}>Login</button>
          <button className={activeTab === 'register' ? 'active' : ''} onClick={() => switchTab('register')}>Register</button>
        </div>
      </nav>

      <div className="container">
        {activeTab === 'jobs' && !selectedJob && (
          <div>
            <h3>Available Job Openings</h3>
            <div className="filter-bar">
              <input type="text" placeholder="Search job or company..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
              <select value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)}>
                <option value="All">All Locations</option>
                <option value="Remote">Remote</option>
                <option value="Bangalore">Bangalore</option>
              </select>
            </div>
            {filteredJobs.map((job) => (
              <div key={job.id} className="card job-card">
                <div>
                  <h4>{job.title}</h4>
                  <p>{job.company} • {job.location} • <strong>{job.stipend}</strong></p>
                </div>
                <div>
                  <button className="btn-secondary" onClick={() => setSelectedJob(job)}>View Details</button>
                  <button className="btn-primary" onClick={() => handleApply(job)}>Apply Now</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'jobs' && selectedJob && (
          <div className="card">
            <button className="btn-secondary" onClick={() => setSelectedJob(null)}>← Back</button>
            <h2>{selectedJob.title}</h2>
            <p>{selectedJob.company} • {selectedJob.location} • {selectedJob.stipend}</p>
            <p><strong>Skills:</strong> {selectedJob.skills}</p>
            <p>{selectedJob.description}</p>
            <button className="btn-primary" onClick={() => handleApply(selectedJob)}>Confirm & Apply</button>
          </div>
        )}

        {activeTab === 'applications' && (
          <div>
            <h3>Track Your Applications</h3>
            {applications.map((app) => (
              <div key={app.id} className="card job-card">
                <div><h4>{app.jobTitle}</h4><p>{app.company} • {app.date}</p></div>
                <span className={`badge ${app.status === 'Applied' ? 'badge-applied' : 'badge-review'}`}>{app.status}</span>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="card" style={{ maxWidth: '550px', margin: '0 auto' }}>
            <h3>Manage Profile</h3>
            <form onSubmit={(e) => { e.preventDefault(); alert('Profile Saved!'); }}>
              <div className="form-group"><label>Name</label><input type="text" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} required /></div>
              <div className="form-group"><label>Email</label><input type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} required /></div>
              <div className="form-group"><label>Skills</label><input type="text" value={profile.skills} onChange={(e) => setProfile({ ...profile, skills: e.target.value })} required /></div>
              <div className="form-group"><label>Resume Link</label><input type="url" value={profile.resumeLink} onChange={(e) => setProfile({ ...profile, resumeLink: e.target.value })} required /></div>
              <button type="submit" className="btn-primary">Save</button>
            </form>
          </div>
        )}

        {activeTab === 'login' && (
          <div className="card" style={{ maxWidth: '450px', margin: '0 auto' }}>
            <h3>Candidate Login</h3>
            {formError && <div className="error-msg">{formError}</div>}
            <form onSubmit={handleLoginSubmit} noValidate>
              <div className="form-group"><label>Email</label><input type="email" value={loginData.email} onChange={(e) => setLoginData({ ...loginData, email: e.target.value })} /></div>
              <div className="form-group"><label>Password</label><input type="password" value={loginData.password} onChange={(e) => setLoginData({ ...loginData, password: e.target.value })} /></div>
              <button type="submit" className="btn-primary" style={{ width: '100%' }}>Login</button>
            </form>
          </div>
        )}

        {activeTab === 'register' && (
          <div className="card" style={{ maxWidth: '450px', margin: '0 auto' }}>
            <h3>Register</h3>
            {formError && <div className="error-msg">{formError}</div>}
            <form onSubmit={handleRegisterSubmit} noValidate>
              <div className="form-group"><label>Name</label><input type="text" value={registerData.name} onChange={(e) => setRegisterData({ ...registerData, name: e.target.value })} /></div>
              <div className="form-group"><label>Email</label><input type="email" value={registerData.email} onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })} /></div>
              <div className="form-group"><label>Skills</label><input type="text" value={registerData.skills} onChange={(e) => setRegisterData({ ...registerData, skills: e.target.value })} /></div>
              <div className="form-group"><label>Password</label><input type="password" value={registerData.password} onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })} /></div>
              <button type="submit" className="btn-primary" style={{ width: '100%' }}>Register</button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
