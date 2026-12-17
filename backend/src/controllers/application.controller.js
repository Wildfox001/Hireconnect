const db = require('../config/db');

const VALID_STAGES = ['Applied', 'Screening', 'Interview', 'Selected', 'Offered', 'Rejected'];
const VALID_OFFER_STATUSES = ['none', 'draft', 'issued', 'accepted', 'declined'];

exports.listApplications = async (req, res) => {
  try {
    const isCandidate = req.user.role === 'candidate';
    const conditions = [];
    const params = [];

    if (isCandidate) {
      conditions.push('a.candidate_id = ?');
      params.push(Number(req.user.id));
    } else {
      if (req.query.job_id) {
        const jobId = Number(req.query.job_id);
        if (!Number.isInteger(jobId) || jobId <= 0) {
          return res.status(400).json({ error: 'Invalid job_id filter.' });
        }
        conditions.push('a.job_id = ?');
        params.push(jobId);
      }
      if (req.query.stage) {
        if (!VALID_STAGES.includes(req.query.stage)) {
          return res.status(400).json({ error: 'Invalid stage filter.' });
        }
        conditions.push('a.stage = ?');
        params.push(req.query.stage);
      }
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const [rows] = await db.execute(
      `SELECT
         a.id,
         a.job_id,
         a.candidate_id,
         a.stage,
         a.offer_status,
         a.notes,
         a.applied_at,
         a.hired_at,
         j.title AS job_title,
         j.department AS job_department,
         j.location AS job_location,
         j.employment_type AS job_employment_type,
         j.status AS job_status,
         u.name AS candidate_name,
         u.email AS candidate_email,
         (SELECT r.id FROM resumes r WHERE r.application_id = a.id ORDER BY r.uploaded_at DESC LIMIT 1) AS resume_id,
         (SELECT r.original_filename FROM resumes r WHERE r.application_id = a.id ORDER BY r.uploaded_at DESC LIMIT 1) AS resume_filename
       FROM applications a
       INNER JOIN jobs j ON j.id = a.job_id
       INNER JOIN users u ON u.id = a.candidate_id
       ${whereClause}
       ORDER BY a.applied_at DESC, a.id DESC`,
      params
    );

    return res.json({ applications: rows });
  } catch (error) {
    console.error('List applications error:', error);
    return res.status(500).json({ error: 'Failed to load applications.' });
  }
};

exports.applyToJob = async (req, res) => {
  try {
    const jobId = Number(req.body?.job_id);
    const resumeId = req.body?.resume_id ? Number(req.body.resume_id) : null;
    const notes = String(req.body?.notes || '').trim() || null;
    const candidateId = Number(req.user.id);

    if (!Number.isInteger(jobId) || jobId <= 0) {
      return res.status(400).json({ error: 'A valid job_id is required.' });
    }

    const [jobs] = await db.execute('SELECT id, status FROM jobs WHERE id = ?', [jobId]);
    if (jobs.length === 0) {
      return res.status(404).json({ error: 'Job not found.' });
    }
    if (jobs[0].status !== 'published') {
      return res.status(400).json({ error: 'Applications are only accepted for published jobs.' });
    }

    const [existing] = await db.execute(
      'SELECT id FROM applications WHERE job_id = ? AND candidate_id = ?',
      [jobId, candidateId]
    );
    if (existing.length > 0) {
      return res.status(409).json({ error: 'You have already applied for this job.' });
    }

    if (resumeId !== null) {
      if (!Number.isInteger(resumeId) || resumeId <= 0) {
        return res.status(400).json({ error: 'Invalid resume_id.' });
      }
      const [resumes] = await db.execute(
        'SELECT id, candidate_id FROM resumes WHERE id = ?',
        [resumeId]
      );
      if (resumes.length === 0) {
        return res.status(404).json({ error: 'Selected resume not found.' });
      }
      if (Number(resumes[0].candidate_id) !== candidateId) {
        return res.status(403).json({ error: 'Forbidden: you can only attach your own resume.' });
      }
    }

    const [result] = await db.execute(
      `INSERT INTO applications (job_id, candidate_id, stage, offer_status, notes)
       VALUES (?, ?, 'Applied', 'none', ?)`,
      [jobId, candidateId, notes]
    );

    if (resumeId !== null) {
      await db.execute('UPDATE resumes SET application_id = ? WHERE id = ?', [result.insertId, resumeId]);
    }

    const [[application]] = await db.execute(
      `SELECT a.*, j.title AS job_title, j.department AS job_department
       FROM applications a
       INNER JOIN jobs j ON j.id = a.job_id
       WHERE a.id = ?`,
      [result.insertId]
    );

    return res.status(201).json({ application });
  } catch (error) {
    console.error('Apply to job error:', error);
    return res.status(500).json({ error: 'Failed to submit application.' });
  }
};

exports.updateApplication = async (req, res) => {
  try {
    const appId = Number(req.params.id);
    if (!Number.isInteger(appId) || appId <= 0) {
      return res.status(400).json({ error: 'Invalid application ID.' });
    }

    const [rows] = await db.execute('SELECT * FROM applications WHERE id = ?', [appId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    const current = rows[0];
    const stage = req.body?.stage !== undefined ? String(req.body.stage).trim() : current.stage;
    const offerStatus = req.body?.offer_status !== undefined
      ? String(req.body.offer_status).trim().toLowerCase()
      : current.offer_status;
    const notes = req.body?.notes !== undefined
      ? (String(req.body.notes).trim() || null)
      : current.notes;

    if (!VALID_STAGES.includes(stage)) {
      return res.status(400).json({ error: 'Invalid pipeline stage.' });
    }
    if (!VALID_OFFER_STATUSES.includes(offerStatus)) {
      return res.status(400).json({ error: 'Invalid offer_status.' });
    }

    let hiredAt = current.hired_at;
    if (offerStatus === 'accepted' && !hiredAt) {
      hiredAt = new Date();
    } else if (offerStatus !== 'accepted') {
      hiredAt = null;
    }

    await db.execute(
      `UPDATE applications
       SET stage = ?, offer_status = ?, notes = ?, hired_at = ?
       WHERE id = ?`,
      [stage, offerStatus, notes, hiredAt, appId]
    );

    const [[updated]] = await db.execute('SELECT * FROM applications WHERE id = ?', [appId]);
    return res.json({ application: updated });
  } catch (error) {
    console.error('Update application error:', error);
    return res.status(500).json({ error: 'Failed to update application.' });
  }
};

exports.respondToOffer = async (req, res) => {
  try {
    const appId = Number(req.params.id);
    const decision = String(req.body?.decision || '').trim().toLowerCase();

    if (!Number.isInteger(appId) || appId <= 0) {
      return res.status(400).json({ error: 'Invalid application ID.' });
    }
    if (!['accepted', 'declined'].includes(decision)) {
      return res.status(400).json({ error: 'Decision must be accepted or declined.' });
    }

    const [rows] = await db.execute('SELECT * FROM applications WHERE id = ?', [appId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    const appRow = rows[0];
    if (Number(appRow.candidate_id) !== Number(req.user.id)) {
      return res.status(403).json({ error: 'Forbidden: you cannot respond to another candidate’s offer.' });
    }
    if (appRow.offer_status !== 'issued') {
      return res.status(400).json({ error: 'Only issued offers can be accepted or declined.' });
    }

    const hiredAt = decision === 'accepted' ? new Date() : null;
    await db.execute(
      `UPDATE applications
       SET offer_status = ?, stage = 'Offered', hired_at = ?
       WHERE id = ?`,
      [decision, hiredAt, appId]
    );

    const [[updated]] = await db.execute('SELECT * FROM applications WHERE id = ?', [appId]);
    return res.json({ application: updated });
  } catch (error) {
    console.error('Respond to offer error:', error);
    return res.status(500).json({ error: 'Failed to submit offer response.' });
  }
};
