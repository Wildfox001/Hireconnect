const pool = require('../config/db');

const stageLabels = {
  applied: 'Applied', screening: 'Screening', interview: 'Interview',
  selected: 'Selected', offered: 'Offered', hired: 'Selected', rejected: 'Rejected',
};

exports.getHiringAnalytics = async (req, res) => {
  try {
    const values = [];
    const filters = [];
    const add = (sql, value) => { values.push(value); filters.push(sql.replace('?', `$${values.length}`)); };
    if (req.user.role === 'hr') add('j.company_id = ?', req.user.companyId);
    if (req.query.job_id) {
      const id = Number(req.query.job_id);
      if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid job_id filter.' });
      add('j.id = ?', id);
    }
    if (req.query.start_date) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(req.query.start_date)) return res.status(400).json({ error: 'Invalid start_date format. Use YYYY-MM-DD.' });
      add('a.applied_at >= ?::date', req.query.start_date);
    }
    if (req.query.end_date) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(req.query.end_date)) return res.status(400).json({ error: 'Invalid end_date format. Use YYYY-MM-DD.' });
      add("a.applied_at < (?::date + INTERVAL '1 day')", req.query.end_date);
    }
    if (req.query.status) {
      const allowed = Object.values(stageLabels);
      if (!allowed.includes(req.query.status)) return res.status(400).json({ error: 'Invalid status filter.' });
      const internal = req.query.status === 'Selected' ? 'selected' : req.query.status.toLowerCase();
      add('a.status::text = ?', internal);
    }
    const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
    const stats = await pool.query(
      `SELECT COUNT(DISTINCT j.id)::int AS total_jobs,
              COUNT(DISTINCT j.id) FILTER (WHERE j.status='published')::int AS open_jobs,
              COUNT(a.id)::int AS total_applications,
              AVG(EXTRACT(EPOCH FROM (a.hired_at-a.applied_at))/86400) FILTER (WHERE a.hired_at IS NOT NULL) AS avg_days,
              COUNT(a.id) FILTER (WHERE a.offer_status IN ('issued','accepted','declined'))::int AS offers_extended,
              COUNT(a.id) FILTER (WHERE a.offer_status='accepted')::int AS offers_accepted
       FROM jobs j LEFT JOIN applications a ON a.job_id=j.id ${where}`,
      values
    );
    const stageResults = await pool.query(
      `SELECT a.status::text AS stage, COUNT(*)::int AS count
       FROM applications a JOIN jobs j ON j.id=a.job_id ${where}
       GROUP BY a.status`, values
    );
    const jobs = await pool.query(
      `SELECT j.id, j.job_title AS title FROM jobs j ${req.user.role === 'hr' ? 'WHERE j.company_id=$1' : ''} ORDER BY title`,
      req.user.role === 'hr' ? [req.user.companyId] : []
    );
    const summary = stats.rows[0];
    const stages = Object.fromEntries(['Applied','Screening','Interview','Selected','Offered','Rejected'].map((stage) => [stage, 0]));
    for (const item of stageResults.rows) {
      const label = stageLabels[item.stage];
      if (label) stages[label] += Number(item.count);
    }
    const extended = Number(summary.offers_extended || 0);
    return res.json({
      definitions: {
        time_to_hire: 'Average elapsed days from application to hire.',
        offer_acceptance_rate: 'Accepted offers divided by issued, accepted, and declined offers.',
      },
      summary: {
        total_jobs: Number(summary.total_jobs || 0),
        open_jobs: Number(summary.open_jobs || 0),
        total_applications: Number(summary.total_applications || 0),
        avg_time_to_hire_days: summary.avg_days == null ? null : Number(Number(summary.avg_days).toFixed(1)),
        offer_acceptance_rate: extended ? Number(((Number(summary.offers_accepted) / extended) * 100).toFixed(1)) : null,
      },
      stage_breakdown: stages,
      jobs: jobs.rows,
    });
  } catch (error) {
    console.error('Analytics error:', error);
    return res.status(500).json({ error: 'Failed to load hiring analytics.' });
  }
};
