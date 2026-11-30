import { useState } from 'react';
import './App.css';

function App() {
  const [activeTab, setActiveTab] = useState('jobs');
  const [selectedJob, setSelectedJob] = useState(null);

  // आज का नया फीचर: Search और Location Filter के लिए स्टेट
  const [searchQuery, setSearchQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('All');

  const sampleJobs = [
    {
      id: 1,
      title: 'Frontend React Developer',
      company: 'Qveto Tech',
      location: 'Remote',
      stipend: '₹6,000/mo',
      skills: 'HTML, CSS, JavaScript, React.js',
      description: 'Build responsive candidate interfaces, integrate REST APIs, and maintain clean Git workflows.'
    },
    {
      id: 2,
      title: 'Backend Node.js Intern',
      company: 'HireConnect Systems',
      location: 'Bangalore',
      stipend: '₹8,000/mo',
      skills: 'Node.js, Express, MongoDB',
      description: 'Develop scalable APIs, manage authentication, and structure database schemas.'
    },
    {
      id: 3,
      title: 'Full Stack Web Developer',
      company: 'CloudScale India',
      location: 'Remote',
      stipend: '₹10,000/mo',
      skills: 'MERN Stack, Git, REST APIs',
      description: 'End-to-end feature development for SaaS recruitment tools.'
    },
  ];

  // सर्च और लोकेशन के आधार पर जॉब्स को फ़िल्टर करने का लॉजिक
  const filteredJobs = sampleJobs.filter((job) => {
    const matchesSearch =
      job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.company.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesLocation =
      locationFilter === 'All' || job.location === locationFilter;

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
    const alreadyApplied = applications.some((app) => app.jobTitle === job.title);
    if (alreadyApplied) {
      alert('You have already applied for this job!');
      return;
    }
    const newApp = {
      id: Date.now(),
      jobTitle: job.title,
      company: job.company,
      date: '30 Nov 2026',
      status: 'Applied'
    };
    setApplications([...applications, newApp]);
    alert(`Successfully applied for ${job.title}! Check "My Applications" tab.`);
    setSelectedJob(null);
    setActiveTab('applications');
  };

  return (
    <div>
      <nav className="navbar">
        <h2>HireConnect — Candidate Portal</h2>
        <div className="nav-links">
          <button className={activeTab === 'jobs' ? 'active' : ''} onClick={() => { setActiveTab('jobs'); setSelectedJob(null); }}>
            Available Jobs
          </button>
          <button className={activeTab === 'applications' ? 'active' : ''} onClick={() => setActiveTab('applications')}>
            My Applications ({applications.length})
          </button>
          <button className={activeTab === 'profile' ? 'active' : ''} onClick={() => setActiveTab('profile')}>
            Profile
          </button>
          <button className={activeTab === 'login' ? 'active' : ''} onClick={() => setActiveTab('login')}>
            Login
          </button>
          <button className={activeTab === 'register' ? 'active' : ''} onClick={() => setActiveTab('register')}>
            Register
          </button>
        </div>
      </nav>

      <div className="container">
        {/* 1. Available Jobs with Search & Filter */}
        {activeTab === 'jobs' && !selectedJob && (
          <div>
            <h3>Available Job Openings</h3>
            <p style={{ marginBottom: '15px', color: '#64748b' }}>Search by role or filter by location</p>

            {/* नया Search और Location Filter बार */}
            <div className="filter-bar">
              <input
                type="text"
                placeholder="Search by job title or company..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <select value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)}>
                <option value="All">All Locations</option>
                <option value="Remote">Remote</option>
                <option value="Bangalore">Bangalore</option>
              </select>
            </div>

            {filteredJobs.length === 0 ? (
              <div className="card">
                <p>No jobs match your search criteria.</p>
              </div>
            ) : (
              filteredJobs.map((job) => (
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
              ))
            )}
          </div>
        )}

        {/* Job Details Page */}
        {activeTab === 'jobs' && selectedJob && (
          <div className="card">
            <button className="btn-secondary" style={{ marginBottom: '15px' }} onClick={() => setSelectedJob(null)}>
              ← Back to Jobs
            </button>
            <h2>{selectedJob.title}</h2>
            <p style={{ color: '#64748b', margin: '8px 0 15px' }}>
              <strong>{selectedJob.company}</strong> • {selectedJob.location} • {selectedJob.stipend}
            </p>
            <p style={{ marginBottom: '10px' }}><strong>Required Skills:</strong> {selectedJob.skills}</p>
            <p style={{ marginBottom: '20px', lineHeight: '1.6' }}><strong>Job Description:</strong> {selectedJob.description}</p>
            <button className="btn-primary" onClick={() => handleApply(selectedJob)}>Confirm & Apply</button>
          </div>
        )}

        {/* 2. Track Application Status */}
        {activeTab === 'applications' && (
          <div>
            <h3 style={{ marginBottom: '15px' }}>Track Your Applications</h3>
            {applications.map((app) => (
              <div key={app.id} className="card job-card">
                <div>
                  <h4>{app.jobTitle}</h4>
                  <p>{app.company} • Applied on: {app.date}</p>
                </div>
                <span className={`badge ${app.status === 'Applied' ? 'badge-applied' : 'badge-review'}`}>
                  {app.status}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* 3. Candidate Profile Management */}
        {activeTab === 'profile' && (
          <div className="card" style={{ maxWidth: '550px', margin: '0 auto' }}>
            <h3 style={{ marginBottom: '15px' }}>Manage Candidate Profile</h3>
            <form onSubmit={(e) => { e.preventDefault(); alert('Profile Updated Successfully!'); }}>
              <div className="form-group">
                <label>Full Name</label>
                <input type="text" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Email Address</label>
                <input type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Technical Skills</label>
                <input type="text" value={profile.skills} onChange={(e) => setProfile({ ...profile, skills: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Resume Drive / Portfolio Link</label>
                <input type="url" value={profile.resumeLink} onChange={(e) => setProfile({ ...profile, resumeLink: e.target.value })} required />
              </div>
              <button type="submit" className="btn-primary">Save Profile</button>
            </form>
          </div>
        )}

        {/* 4. Candidate Login */}
        {activeTab === 'login' && (
          <div className="card" style={{ maxWidth: '450px', margin: '0 auto' }}>
            <h3 style={{ marginBottom: '15px' }}>Candidate Login</h3>
            <form onSubmit={(e) => { e.preventDefault(); alert('Login Successful!'); setActiveTab('jobs'); }}>
              <div className="form-group">
                <label>Email Address</label>
                <input type="email" placeholder="harshit@example.com" required />
              </div>
              <div className="form-group">
                <label>Password</label>
                <input type="password" placeholder="Enter your password" required />
              </div>
              <button type="submit" className="btn-primary" style={{ width: '100%' }}>Login</button>
            </form>
          </div>
        )}

        {/* 5. Candidate Registration */}
        {activeTab === 'register' && (
          <div className="card" style={{ maxWidth: '450px', margin: '0 auto' }}>
            <h3 style={{ marginBottom: '15px' }}>Create Candidate Account</h3>
            <form onSubmit={(e) => { e.preventDefault(); alert('Account Created! Please Login.'); setActiveTab('login'); }}>
              <div className="form-group">
                <label>Full Name</label>
                <input type="text" placeholder="Prince Kaushal" required />
              </div>
              <div className="form-group">
                <label>Email Address</label>
