const pool = require('../config/db');

const employmentTypes = {
  'Full-time': 'full_time',
  'Part-time': 'part_time',
  Contract: 'contract',
  Internship: 'internship',
};
const statuses = new Set(['draft', 'published', 'closed', 'archived']);

function scopedJobQuery(user, jobId) {
  const params = [];
  const filters = [];
  if (user.role === 'hr') {
    params.push(user.companyId);
    filters.push(`j.company_id = $${params.length}`);
  }
  if (jobId) {
    params.push(jobId);
    filters.push(`j.id = $${params.length}`);
  }
  return { params, where: filters.length ? `WHERE ${filters.join(' AND ')}` : '' };
}

exports.listJobs = async (req, res) => {
  try {
    const profile = req.user.role === 'candidate'
      ? await pool.query('SELECT id FROM candidate_profiles WHERE user_id = $1', [req.user.id])
      : { rows: [] };
    const profileId = profile.rows[0]?.id || null;
    const { params, where: scopeWhere } = scopedJobQuery(req.user);
    const filters = scopeWhere ? [scopeWhere.replace(/^WHERE /, '')] : [];
    if (req.user.role === 'candidate') filters.push("j.status = 'published'");
    const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
    let appliedExpression = 'false';
    if (req.user.role === 'candidate') {
      params.push(profileId);
      appliedExpression = `EXISTS (SELECT 1 FROM applications own_app WHERE own_app.job_id = j.id AND own_app.candidate_profile_id = $${params.length})`;
    }
    const result = await pool.query(
      `SELECT j.id, j.job_title AS title, j.department, j.location,
              CASE j.employment_type::text
                WHEN 'full_time' THEN 'Full-time' WHEN 'part_time' THEN 'Part-time'
                WHEN 'contract' THEN 'Contract' WHEN 'internship' THEN 'Internship'
                ELSE 'Full-time' END AS employment_type,
              j.description, j.requirements, j.status, j.company_id, j.created_by,
              j.created_at, COUNT(DISTINCT a.id)::int AS application_count,
              ${appliedExpression} AS has_applied
       FROM jobs j LEFT JOIN applications a ON a.job_id = j.id
       ${where}
       GROUP BY j.id ORDER BY j.created_at DESC, j.id DESC`,
      params
    );
    // Keep the candidate profile filter in the aggregate; staff still sees all candidate activity.
    const jobs = result.rows.map((job) => ({
      ...job,
      has_applied: Boolean(job.has_applied),
    }));
    return res.json({ jobs });
  } catch (error) {
    console.error('List jobs error:', error);
    return res.status(500).json({ error: 'Failed to load jobs.' });
  }
};

exports.createJob = async (req, res) => {
  try {
    const title = String(req.body?.title || '').trim();
    const department = String(req.body?.department || '').trim();
    const location = String(req.body?.location || 'Remote').trim();
    const employmentType = String(req.body?.employment_type || 'Full-time').trim();
    const description = String(req.body?.description || '').trim();
    const status = String(req.body?.status || 'published').trim().toLowerCase();
    let companyId = req.user.role === 'hr' ? req.user.companyId : Number(req.body?.company_id);
    if (req.user.role === 'admin' && !companyId) {
      const company = await pool.query('SELECT id FROM companies ORDER BY id LIMIT 1');
      companyId = company.rows[0]?.id;
    }
    if (!title || !department || !companyId) return res.status(400).json({ error: 'Job title, department, and company are required.' });
    if (!employmentTypes[employmentType] || !statuses.has(status)) return res.status(400).json({ error: 'Invalid employment type or job status.' });
    const result = await pool.query(
      `INSERT INTO jobs (company_id, created_by, job_title, department, description, location, employment_type, status, published_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7::employment_type, $8::job_status, CASE WHEN $8 = 'published' THEN NOW() ELSE NULL END)
       RETURNING id, job_title AS title, department, location, $7::text AS employment_type, description, status, company_id, created_at`,
      [companyId, req.user.id, title, department, description || 'No description provided.', location, employmentTypes[employmentType], status]
    );
    return res.status(201).json({ job: { ...result.rows[0], employment_type: employmentType, application_count: 0, has_applied: false } });
  } catch (error) {
    console.error('Create job error:', error);
    return res.status(500).json({ error: 'Failed to create job.' });
  }
};

exports.updateJob = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid job ID.' });
    const scope = scopedJobQuery(req.user, id);
    const existing = await pool.query(`SELECT * FROM jobs j ${scope.where}`, scope.params);
    if (!existing.rowCount) return res.status(404).json({ error: 'Job not found.' });
    const current = existing.rows[0];
    const title = req.body?.title !== undefined ? String(req.body.title).trim() : current.job_title;
    const department = req.body?.department !== undefined ? String(req.body.department).trim() : current.department;
    const location = req.body?.location !== undefined ? String(req.body.location).trim() : current.location;
    const typeLabel = req.body?.employment_type !== undefined ? String(req.body.employment_type) : ({ full_time: 'Full-time', part_time: 'Part-time', contract: 'Contract', internship: 'Internship' }[current.employment_type]);
    const status = req.body?.status !== undefined ? String(req.body.status).toLowerCase() : current.status;
    const description = req.body?.description !== undefined ? String(req.body.description).trim() : current.description;
    if (!title || !department || !employmentTypes[typeLabel] || !statuses.has(status)) return res.status(400).json({ error: 'Invalid job details.' });
    const result = await pool.query(
      `UPDATE jobs SET job_title=$1, department=$2, location=$3, employment_type=$4::employment_type,
       status=$5::job_status, description=$6, published_at=CASE WHEN $5='published' THEN COALESCE(published_at,NOW()) ELSE NULL END,
       updated_at=NOW() WHERE id=$7 RETURNING id, job_title AS title, department, location, status, company_id, created_at`,
      [title, department, location, employmentTypes[typeLabel], status, description || 'No description provided.', id]
    );
    return res.json({ job: { ...result.rows[0], employment_type: typeLabel } });
  } catch (error) {
    console.error('Update job error:', error);
    return res.status(500).json({ error: 'Failed to update job.' });
  }
};

exports.deleteJob = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid job ID.' });
    const scope = scopedJobQuery(req.user, id);
    const result = await pool.query(`DELETE FROM jobs j ${scope.where} RETURNING j.id`, scope.params);
    if (!result.rowCount) return res.status(404).json({ error: 'Job not found.' });
    return res.json({ message: 'Job deleted.' });
  } catch (error) {
    console.error('Delete job error:', error);
    return res.status(500).json({ error: 'Failed to delete job.' });
  }
};
