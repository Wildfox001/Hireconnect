const db = require('../config/db');

exports.getHiringAnalytics = async (req, res) => {
  try {
    const { job_id, start_date, end_date, status } = req.query;

    const conditions = [];
    const params = [];

    if (job_id) {
      const parsedJobId = Number(job_id);
      if (!Number.isInteger(parsedJobId) || parsedJobId <= 0) {
        return res.status(400).json({ error: 'Invalid job_id filter.' });
      }
      conditions.push('a.job_id = ?');
      params.push(parsedJobId);
    }
    const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
    if (start_date) {
      if (!DATE_REGEX.test(start_date)) {
        return res.status(400).json({ error: 'Invalid start_date format. Use YYYY-MM-DD.' });
      }
      conditions.push('a.applied_at >= ?');
      params.push(`${start_date} 00:00:00`);
    }
    if (end_date) {
      if (!DATE_REGEX.test(end_date)) {
        return res.status(400).json({ error: 'Invalid end_date format. Use YYYY-MM-DD.' });
      }
      conditions.push('a.applied_at <= ?');
      params.push(`${end_date} 23:59:59`);
    }
    if (status) {
      conditions.push('a.stage = ?');
      params.push(status);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const [[jobStats]] = await db.execute(
      `SELECT COUNT(*) AS total_jobs,
              SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS open_jobs
       FROM jobs`
    );

    const [stageRows] = await db.execute(
      `SELECT a.stage, COUNT(*) AS count
       FROM applications a
       ${whereClause}
       GROUP BY a.stage`,
      params
    );

    const [[kpiRow]] = await db.execute(
      `SELECT
         COUNT(*) AS total_applications,
         AVG(CASE WHEN a.hired_at IS NOT NULL AND a.hired_at >= a.applied_at
                  THEN DATEDIFF(a.hired_at, a.applied_at) END) AS avg_time_to_hire_days,
         SUM(CASE WHEN a.offer_status IN ('issued', 'accepted', 'declined') THEN 1 ELSE 0 END) AS offers_extended,
         SUM(CASE WHEN a.offer_status = 'accepted' THEN 1 ELSE 0 END) AS offers_accepted
       FROM applications a
       ${whereClause}`,
      params
    );

    const [jobsList] = await db.execute('SELECT id, title FROM jobs ORDER BY title ASC');

    const stages = ['Applied', 'Screening', 'Interview', 'Selected', 'Offered', 'Rejected'];
    const stageCounts = Object.fromEntries(stages.map((s) => [s, 0]));
    stageRows.forEach((r) => { stageCounts[r.stage] = Number(r.count); });

    const offersExtended = Number(kpiRow.offers_extended || 0);
    const offersAccepted = Number(kpiRow.offers_accepted || 0);
    const offerAcceptanceRate = offersExtended > 0
      ? Number(((offersAccepted / offersExtended) * 100).toFixed(1))
      : null;

    return res.json({
      definitions: {
        time_to_hire: 'Average days between applied_at and hired_at for hired candidates with valid dates.',
        offer_acceptance_rate: 'Accepted offers divided by total issued/accepted/declined offers.',
      },
      summary: {
        total_jobs: Number(jobStats.total_jobs || 0),
        open_jobs: Number(jobStats.open_jobs || 0),
        total_applications: Number(kpiRow.total_applications || 0),
        avg_time_to_hire_days: kpiRow.avg_time_to_hire_days !== null
          ? Number(Number(kpiRow.avg_time_to_hire_days).toFixed(1))
          : null,
        offer_acceptance_rate: offerAcceptanceRate,
      },
      stage_breakdown: stageCounts,
      jobs: jobsList,
    });
  } catch (error) {
    console.error('Analytics error:', error);
    return res.status(500).json({ error: 'Failed to load hiring analytics.' });
  }
};