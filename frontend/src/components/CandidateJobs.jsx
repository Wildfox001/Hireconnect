import { useState } from 'react';

export default function CandidateJobs({ jobs, allJobs, search, setSearch, location, setLocation, resumes, notes, setNotes, choices, setChoices, apply, ready }) {
  const [selectedId, setSelectedId] = useState(null);
  const selected = jobs.find((job) => job.id === selectedId);
  const locations = [...new Set(allJobs.map((job) => job.location).filter(Boolean))];
  if (selected) return <section>
    <button className="candidate-back" onClick={() => setSelectedId(null)}>← Back to jobs</button>
    <article className="candidate-job-card" style={{ marginTop: 16 }}>
      <h2>{selected.title}</h2>
      <p>{selected.company_name || selected.department} · {selected.location} · {selected.employment_type}</p>
      <h3>Job details</h3><p>{selected.description || 'No description provided.'}</p>
      {selected.has_applied ? <strong>Application submitted</strong> : <form onSubmit={(e) => { e.preventDefault(); apply(selected.id); }} style={{ display: 'grid', gap: 10 }}>
        <label>Resume <select value={choices[selected.id] || ''} onChange={(e) => setChoices((old) => ({ ...old, [selected.id]: e.target.value }))}>
          <option value="">No resume attached (optional)</option>
          {resumes.map((r) => <option key={r.id} value={r.id}>{r.original_filename}</option>)}
        </select></label>
        <label>Cover note <input placeholder="Optional note" value={notes[selected.id] || ''} onChange={(e) => setNotes((old) => ({ ...old, [selected.id]: e.target.value }))} /></label>
        <div className="candidate-job-actions"><button type="submit" className="primary">Confirm &amp; Apply</button></div>
      </form>}
    </article>
  </section>;
  return <section>
    <div className="candidate-page-heading"><div className="portal-eyebrow">Explore opportunities</div><h1>Available Job Openings</h1><p>Discover roles and track your next application.</p></div>
    <div className="candidate-job-actions" style={{ marginBottom: 18 }}>
      <input aria-label="Search jobs" placeholder="Search jobs or departments" value={search} onChange={(e) => setSearch(e.target.value)} />
      <select aria-label="Filter by location" value={location} onChange={(e) => setLocation(e.target.value)}>
        <option value="All">All locations</option>{locations.map((l) => <option key={l}>{l}</option>)}
      </select>
    </div>
    {jobs.map((job) => <article className="candidate-job-card" key={job.id}>
      <div className="candidate-job-heading"><span className="job-mark" aria-hidden="true">▤</span><div><h3>{job.title}</h3><p>{job.company_name || job.department} · {job.location} · {job.employment_type}</p></div></div>
      {job.description && <p className="job-summary">{job.description}</p>}
      <div className="candidate-job-actions">
        <button onClick={() => setSelectedId(job.id)}>View Details</button>
        <button className="primary" disabled={job.has_applied} onClick={() => setSelectedId(job.id)}>{job.has_applied ? 'Applied' : 'Apply Now'}</button>
      </div>
    </article>)}
    {!jobs.length && <div className="portal-empty">
      <span className="job-mark" aria-hidden="true">▤</span>
      <strong>{!ready ? 'Loading opportunities…' : search || location !== 'All' ? 'No matching jobs' : 'No open jobs yet'}</strong>
      <p>{!ready ? 'Fetching the latest job openings.' : search || location !== 'All' ? 'Try a different search or location.' : 'New published roles will appear here.'}</p>
      {ready && (search || location !== 'All') && <button onClick={() => { setSearch(''); setLocation('All'); }}>Clear filters</button>}
    </div>}
  </section>;
}
