import { useMemo, useRef, useState } from 'react';

const tones = ['blue', 'violet', 'amber', 'teal', 'indigo', 'rose'];

export default function RecruitmentBoard({ applications, jobs, stages, ready, onMove, onReview, onDownload }) {
  const [search, setSearch] = useState('');
  const [job, setJob] = useState('');
  const [dragged, setDragged] = useState(null);
  const [over, setOver] = useState('');
  const [pending, setPending] = useState(null);
  const lanesRef = useRef(null);
  const filtered = useMemo(() => applications.filter((item) => {
    const query = search.trim().toLowerCase();
    return (!job || String(item.job_id) === job) && (!query || `${item.candidate_name} ${item.candidate_email} ${item.job_title}`.toLowerCase().includes(query));
  }), [applications, search, job]);

  async function move(id, stage) {
    const item = applications.find((entry) => entry.id === id);
    setDragged(null); setOver('');
    if (!item || item.stage === stage || pending !== null) return;
    setPending(id);
    try { await onMove(id, { stage }); } finally { setPending(null); }
  }

  return <section className="recruitment-board">
    <div className="workspace-page-heading"><div className="portal-eyebrow">Recruitment workspace</div><h1>Recruitment pipeline</h1><p>Track candidates from first application through offer.</p></div>
    <div className="board-toolbar">
      <label>Find a candidate<input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, email or job" /></label>
      <label>Job opening<select value={job} onChange={(e) => setJob(e.target.value)}><option value="">All jobs</option>{jobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}</select></label>
      <span className="board-total">{ready ? `${filtered.length} applications` : 'Loading…'}</span>
      {(search || job) && <button className="board-secondary" onClick={() => { setSearch(''); setJob(''); }}>Clear filters</button>}
    </div>
    <div className="board-navigation"><p className="board-hint">Drag a card to another stage, or use its stage menu.</p>
      <div className="board-scroll-controls"><button className="board-secondary" aria-label="Scroll to earlier stages" onClick={() => lanesRef.current?.scrollBy({ left: -560, behavior: 'smooth' })}>←</button>
        <button className="board-secondary" aria-label="Scroll to later stages" onClick={() => lanesRef.current?.scrollBy({ left: 560, behavior: 'smooth' })}>→</button></div>
    </div>
    <div className="board-lanes" ref={lanesRef} tabIndex={0} aria-label="Recruitment stages">
      {stages.map((stage, index) => {
        const entries = filtered.filter((item) => item.stage === stage);
        return <section key={stage} className={`board-lane tone-${tones[index]} ${over === stage ? 'is-over' : ''}`}
          onDragOver={(e) => { if (dragged !== null) { e.preventDefault(); setOver(stage); } }}
          onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(''); }}
          onDrop={(e) => { e.preventDefault(); if (dragged !== null) move(dragged, stage); }}>
          <header><span className="board-dot" /><h2>{stage}</h2><span className="board-count">{entries.length}</span></header>
          <div className="board-card-list">{entries.map((item) => <article className="board-card" key={item.id} draggable={pending === null}
            onDragStart={(e) => { setDragged(item.id); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(item.id)); }}
            onDragEnd={() => { setDragged(null); setOver(''); }}>
            <div className="board-person"><span className="board-avatar" aria-hidden="true">{(item.candidate_name || '?').trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span><div><strong>{item.candidate_name}</strong><small>{item.candidate_email}</small></div></div>
            <p className="board-job">{item.job_title}</p>
            {item.applied_at && <small className="board-date">Applied {new Date(item.applied_at).toLocaleDateString()}</small>}
            <label className="board-stage-label">Move to stage<select value={stage} disabled={pending !== null} onChange={(e) => move(item.id, e.target.value)}>{stages.map((s) => <option key={s}>{s}</option>)}</select></label>
            {item.resume_id && <button className="board-secondary" onClick={() => onDownload(item.resume_id, item.resume_filename)}>Download resume</button>}
          </article>)}
          {!entries.length && <div className="board-empty">{ready ? 'No candidates in this stage' : 'Loading…'}</div>}</div>
          <button className="board-review" onClick={() => onReview(stage)}>Review {stage.toLowerCase()} →</button>
        </section>;
      })}
    </div>
  </section>;
}
