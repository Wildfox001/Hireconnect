const pool = require('../config/db');

const stages = ['Applied', 'Screening', 'Interview', 'Selected', 'Offered', 'Rejected'];
const offers = ['none', 'draft', 'issued', 'accepted', 'declined'];
const stageSql = `CASE a.status::text
  WHEN 'applied' THEN 'Applied' WHEN 'screening' THEN 'Screening'
  WHEN 'interview' THEN 'Interview' WHEN 'selected' THEN 'Selected'
  WHEN 'offered' THEN 'Offered' WHEN 'hired' THEN 'Selected'
  WHEN 'rejected' THEN 'Rejected' ELSE INITCAP(a.status::text) END`;

exports.listApplications = async (req, res) => {
  try {
    const conditions = [];
    const values = [];
    const add = (condition, value) => { values.push(value); conditions.push(condition.replace('?', `$${values.length}`)); };
    if (req.user.role === 'candidate') {
      add('cp.user_id = ?', req.user.id);
    } else if (req.user.role === 'hr') {
      add('j.company_id = ?', req.user.companyId);
    }
    if (req.user.role !== 'candidate' && req.query.job_id) {
      const id = Number(req.query.job_id);
      if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid job_id filter.' });
      add('a.job_id = ?', id);
    }
    if (req.user.role !== 'candidate' && req.query.stage) {
      if (!stages.includes(req.query.stage)) return res.status(400).json({ error: 'Invalid stage filter.' });
      add('a.status::text = ?', req.query.stage.toLowerCase());
    }
    const result = await pool.query(
      `SELECT a.id, a.job_id, cp.user_id AS candidate_id, ${stageSql} AS stage,
              a.offer_status, a.notes, a.applied_at, a.hired_at,
              j.job_title AS job_title, j.department AS job_department,
              j.location AS job_location,
              CASE j.employment_type::text WHEN 'full_time' THEN 'Full-time' WHEN 'part_time' THEN 'Part-time'
                WHEN 'contract' THEN 'Contract' WHEN 'internship' THEN 'Internship' END AS job_employment_type,
              j.status AS job_status, u.full_name AS candidate_name, u.email AS candidate_email,
              a.resume_id, r.file_name AS resume_filename
       FROM applications a
       JOIN candidate_profiles cp ON cp.id = a.candidate_profile_id
       JOIN users u ON u.id = cp.user_id
       JOIN jobs j ON j.id = a.job_id
       LEFT JOIN resumes r ON r.id = a.resume_id
       ${conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''}
       ORDER BY a.applied_at DESC, a.id DESC`,
      values
    );
    return res.json({ applications: result.rows });
  } catch (error) {
    console.error('List applications error:', error);
    return res.status(500).json({ error: 'Failed to load applications.' });
  }
};

exports.applyToJob = async (req, res) => {
  const client = await pool.connect();
  try {
    const jobId = Number(req.body?.job_id);
    const resumeId = req.body?.resume_id ? Number(req.body.resume_id) : null;
    const notes = String(req.body?.notes || '').trim() || null;
    if (!Number.isSafeInteger(jobId) || jobId <= 0) return res.status(400).json({ error: 'A valid job_id is required.' });
    const profile = await client.query('SELECT id FROM candidate_profiles WHERE user_id=$1', [req.user.id]);
    if (!profile.rowCount) return res.status(409).json({ error: 'Candidate profile is missing.' });
    const candidateProfileId = profile.rows[0].id;
    const job = await client.query("SELECT id FROM jobs WHERE id=$1 AND status='published'", [jobId]);
    if (!job.rowCount) return res.status(404).json({ error: 'Published job not found.' });
    if (resumeId !== null) {
      const resume = await client.query('SELECT id FROM resumes WHERE id=$1 AND candidate_profile_id=$2', [resumeId, candidateProfileId]);
      if (!resume.rowCount) return res.status(403).json({ error: 'You can only attach your own resume.' });
    }
    const created = await client.query(
      `INSERT INTO applications (candidate_profile_id, job_id, resume_id, status, notes)
       VALUES ($1,$2,$3,'applied',$4) RETURNING id`,
      [candidateProfileId, jobId, resumeId, notes]
    );
    const result = await client.query(
      `SELECT a.id, a.job_id, cp.user_id AS candidate_id, 'Applied' AS stage,
              a.offer_status, a.notes, a.applied_at, j.job_title AS job_title,
              j.department AS job_department
       FROM applications a JOIN candidate_profiles cp ON cp.id=a.candidate_profile_id
       JOIN jobs j ON j.id=a.job_id WHERE a.id=$1`, [created.rows[0].id]
    );
    return res.status(201).json({ application: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ error: 'You have already applied for this job.' });
    console.error('Apply to job error:', error);
    return res.status(500).json({ error: 'Failed to submit application.' });
  } finally {
    client.release();
  }
};

exports.updateApplication = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid application ID.' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const current = await client.query(
      `SELECT a.*, j.company_id FROM applications a JOIN jobs j ON j.id=a.job_id WHERE a.id=$1 FOR UPDATE OF a`, [id]
    );
    if (!current.rowCount || (req.user.role === 'hr' && Number(current.rows[0].company_id) !== Number(req.user.companyId))) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Application not found.' });
    }
    const row = current.rows[0];
    const stage = req.body?.stage !== undefined ? String(req.body.stage) : stageLabel(row.status);
    const offerStatus = req.body?.offer_status !== undefined ? String(req.body.offer_status).toLowerCase() : row.offer_status;
    const notes = req.body?.notes !== undefined ? (String(req.body.notes).trim() || null) : row.notes;
    if (!stages.includes(stage) || !offers.includes(offerStatus) ||
        (req.body?.offer_status !== undefined && ['accepted', 'declined'].includes(offerStatus))) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Invalid stage or offer status. Only candidates can respond to offers.' });
    }
    const status = req.body?.stage === undefined ? row.status : stage.toLowerCase();
    const hiredAt = row.hired_at;
    const result = await client.query(
      `UPDATE applications SET status=$1::application_status, offer_status=$2, notes=$3,
       hired_at=$4, updated_at=NOW() WHERE id=$5 RETURNING id, job_id, candidate_profile_id, status::text AS status,
       offer_status, notes, applied_at, hired_at`,
      [status, offerStatus, notes, hiredAt, id]
    );
    if (req.body?.offer_status !== undefined && offerStatus !== 'none') {
      await client.query(
        `INSERT INTO offers (application_id, created_by, issued_at, status)
         VALUES ($1,$2,CASE WHEN $3::text IN ('issued','accepted','declined') THEN NOW() ELSE NULL END,($3::text)::offer_status)
         ON CONFLICT (application_id) DO UPDATE SET status=EXCLUDED.status,
           issued_at=COALESCE(offers.issued_at,EXCLUDED.issued_at),
           responded_at=CASE WHEN $3::text IN ('accepted','declined') THEN NOW() ELSE offers.responded_at END,
           updated_at=NOW()`,
        [id, req.user.id, offerStatus]
      );
    } else if (req.body?.offer_status !== undefined) {
      await client.query(
        `UPDATE offers SET status='withdrawn', updated_at=NOW()
         WHERE application_id=$1 AND status IN ('draft','issued')`, [id]
      );
    }
    await client.query('COMMIT');
    return res.json({ application: { ...result.rows[0], stage } });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Update application error:', error);
    return res.status(500).json({ error: 'Failed to update application.' });
  } finally { client.release(); }
};

exports.respondToOffer = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const decision = String(req.body?.decision || '').toLowerCase();
    if (!Number.isSafeInteger(id) || id <= 0 || !['accepted', 'declined'].includes(decision)) {
      return res.status(400).json({ error: 'A valid application and offer decision are required.' });
    }
    const client = await pool.connect();
    let result;
    try {
      await client.query('BEGIN');
      const offer = await client.query(
        `UPDATE offers o SET status=$1::offer_status, responded_at=NOW(), updated_at=NOW()
         FROM applications a JOIN candidate_profiles cp ON cp.id=a.candidate_profile_id
         WHERE o.application_id=$2 AND a.id=o.application_id AND cp.user_id=$3 AND o.status='issued'
         AND (o.expiry_date IS NULL OR o.expiry_date >= CURRENT_DATE)
         RETURNING a.id`, [decision, id, req.user.id]
      );
      if (!offer.rowCount) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'An issued offer for this application was not found.' });
      }
      result = await client.query(
        `UPDATE applications SET offer_status=$1::text,
         status=CASE WHEN $1::text='accepted' THEN 'hired'::application_status ELSE 'rejected'::application_status END,
         hired_at=CASE WHEN $1::text='accepted' THEN NOW() ELSE NULL END, updated_at=NOW()
         WHERE id=$2 RETURNING id, job_id, status::text AS status, offer_status, applied_at, hired_at`,
        [decision, id]
      );
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
    if (!result.rowCount) return res.status(404).json({ error: 'Offer not found or is not available to this account.' });
    return res.json({ application: { ...result.rows[0], stage: decision === 'accepted' ? 'Selected' : 'Rejected' } });
  } catch (error) {
    console.error('Offer response error:', error);
    return res.status(500).json({ error: 'Failed to submit offer response.' });
  }
};

function stageLabel(status) {
  return ({ applied: 'Applied', screening: 'Screening', interview: 'Interview', selected: 'Selected', offered: 'Offered', hired: 'Selected', rejected: 'Rejected' })[status] || 'Applied';
}
