const db = require('../config/db');

const VALID_STATUSES = ['draft', 'published', 'closed', 'archived'];
const VALID_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship'];

exports.listJobs = async (req, res) => {
  try {
    const isStaff = req.user.role === 'hr' || req.user.role === 'admin';
    const whereClause = isStaff ? '' : "WHERE j.status = 'published'";

    const [rows] = await db.execute(
      `SELECT
         j.id,
         j.title,
         j.department,
         j.location,
         j.employment_type,
         j.description,
         j.status,
         j.created_by,
         j.created_at,
         COUNT(DISTINCT a.id) AS application_count,
         MAX(CASE WHEN a.candidate_id = ? THEN 1 ELSE 0 END) AS has_applied
       FROM jobs j
       LEFT JOIN applications a ON a.job_id = j.id
       ${whereClause}
       GROUP BY j.id
       ORDER BY j.created_at DESC, j.id DESC`,
      [Number(req.user.id)]
    );

    const jobs = rows.map((row) => ({
      ...row,
      application_count: Number(row.application_count || 0),
      has_applied: Boolean(row.has_applied),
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
    const description = String(req.body?.description || '').trim() || null;
    const status = String(req.body?.status || 'published').trim().toLowerCase();

    if (!title || !department) {
      return res.status(400).json({ error: 'Job title and department are required.' });
    }
    if (!VALID_TYPES.includes(employmentType)) {
      return res.status(400).json({ error: 'Invalid employment_type.' });
    }
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Invalid job status.' });
    }

    const [result] = await db.execute(
      `INSERT INTO jobs (title, department, location, employment_type, description, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [title, department, location, employmentType, description, status, Number(req.user.id)]
    );

    const [[job]] = await db.execute('SELECT * FROM jobs WHERE id = ?', [result.insertId]);
    return res.status(201).json({ job: { ...job, application_count: 0, has_applied: false } });
  } catch (error) {
    console.error('Create job error:', error);
    return res.status(500).json({ error: 'Failed to create job.' });
  }
};

exports.updateJob = async (req, res) => {
  try {
    const jobId = Number(req.params.id);
    if (!Number.isInteger(jobId) || jobId <= 0) {
      return res.status(400).json({ error: 'Invalid job ID.' });
    }

    const [existing] = await db.execute('SELECT * FROM jobs WHERE id = ?', [jobId]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Job not found.' });
    }

    const current = existing[0];
    const title = req.body?.title !== undefined ? String(req.body.title).trim() : current.title;
    const department = req.body?.department !== undefined ? String(req.body.department).trim() : current.department;
    const location = req.body?.location !== undefined ? String(req.body.location).trim() : current.location;
    const employmentType = req.body?.employment_type !== undefined
      ? String(req.body.employment_type).trim()
      : current.employment_type;
    const description = req.body?.description !== undefined
      ? (String(req.body.description).trim() || null)
      : current.description;
    const status = req.body?.status !== undefined
      ? String(req.body.status).trim().toLowerCase()
      : current.status;

    if (!title || !department) {
      return res.status(400).json({ error: 'Job title and department cannot be empty.' });
    }
    if (!VALID_TYPES.includes(employmentType)) {
      return res.status(400).json({ error: 'Invalid employment_type.' });
    }
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Invalid job status.' });
    }

    await db.execute(
      `UPDATE jobs
       SET title = ?, department = ?, location = ?, employment_type = ?, description = ?, status = ?
       WHERE id = ?`,
      [title, department, location, employmentType, description, status, jobId]
    );

    const [[updated]] = await db.execute('SELECT * FROM jobs WHERE id = ?', [jobId]);
    return res.json({ job: updated });
  } catch (error) {
    console.error('Update job error:', error);
    return res.status(500).json({ error: 'Failed to update job.' });
  }
};

exports.deleteJob = async (req, res) => {
  try {
    const jobId = Number(req.params.id);
    if (!Number.isInteger(jobId) || jobId <= 0) {
      return res.status(400).json({ error: 'Invalid job ID.' });
    }

    const [result] = await db.execute('DELETE FROM jobs WHERE id = ?', [jobId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Job not found.' });
    }
    return res.json({ message: 'Job deleted.' });
  } catch (error) {
    console.error('Delete job error:', error);
    return res.status(500).json({ error: 'Failed to delete job.' });
  }
};
