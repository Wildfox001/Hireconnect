const pool = require('../config/db');

function isValidDate(value) {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

function validMeetingLink(value) {
  if (!value) return true;
  try { return ['http:', 'https:'].includes(new URL(value).protocol); } catch { return false; }
}

exports.listInterviews = async (req, res) => {
  try {
    const values = [];
    let where = '';
    if (req.user.role === 'candidate') {
      values.push(req.user.id);
      where = 'WHERE cp.user_id=$1';
    } else if (req.user.role === 'hr') {
      values.push(req.user.companyId);
      where = 'WHERE j.company_id=$1';
    }
    const result = await pool.query(
      `SELECT i.id, i.application_id, i.scheduled_at, i.duration_minutes, i.interview_type,
              i.meeting_link, i.location, i.status, i.cancellation_reason,
              j.id AS job_id, j.job_title AS job_title, u.full_name AS candidate_name,
              u.email AS candidate_email
       FROM interviews i JOIN applications a ON a.id=i.application_id
       JOIN jobs j ON j.id=a.job_id JOIN candidate_profiles cp ON cp.id=a.candidate_profile_id
       JOIN users u ON u.id=cp.user_id ${where}
       ORDER BY i.scheduled_at DESC`, values
    );
    return res.json({ interviews: result.rows });
  } catch (error) {
    console.error('List interviews error:', error);
    return res.status(500).json({ error: 'Failed to load interviews.' });
  }
};

exports.scheduleInterview = async (req, res) => {
  const { application_id: rawApplicationId, scheduled_at: scheduledAt } = req.body || {};
  const applicationId = Number(rawApplicationId);
  if (!Number.isSafeInteger(applicationId) || applicationId <= 0 || !isValidDate(scheduledAt)) {
    return res.status(400).json({ error: 'Select an application and provide a valid interview date and time.' });
  }
  if (!validMeetingLink(req.body.meeting_link) || (req.body.duration_minutes != null &&
      (!Number.isInteger(Number(req.body.duration_minutes)) || Number(req.body.duration_minutes) < 5 || Number(req.body.duration_minutes) > 480)) ||
      (req.body.interview_type && !['Video', 'Phone', 'In-person'].includes(req.body.interview_type))) {
    return res.status(400).json({ error: 'Enter a valid meeting link, interview type and duration.' });
  }
  try {
    const application = await pool.query(
      `SELECT a.id, j.company_id FROM applications a JOIN jobs j ON j.id=a.job_id
       WHERE a.id=$1 AND ($2::text <> 'hr' OR j.company_id=$3)`,
      [applicationId, req.user.role, req.user.companyId]
    );
    if (!application.rowCount) return res.status(404).json({ error: 'Application not found.' });
    const result = await pool.query(
      `INSERT INTO interviews (application_id, scheduled_at, duration_minutes, interview_type, meeting_link, location)
       VALUES ($1,$2,$3,$4,$5,$6)
       RETURNING id, application_id, scheduled_at, duration_minutes, interview_type, meeting_link, location, status`,
      [applicationId, new Date(scheduledAt), Number(req.body.duration_minutes) || 60, req.body.interview_type || 'Video', req.body.meeting_link || null, req.body.location || null]
    );
    await pool.query("UPDATE applications SET status='interview', updated_at=NOW() WHERE id=$1", [applicationId]);
    return res.status(201).json({ interview: result.rows[0] });
  } catch (error) {
    console.error('Schedule interview error:', error);
    return res.status(500).json({ error: 'Failed to schedule interview.' });
  }
};

exports.updateInterview = async (req, res) => {
  const id = Number(req.params.id);
  const allowed = new Set(['scheduled', 'rescheduled', 'completed', 'cancelled', 'no_show']);
  const status = String(req.body?.status || '').toLowerCase();
  if (!Number.isSafeInteger(id) || id <= 0 || !allowed.has(status)) return res.status(400).json({ error: 'Invalid interview update.' });
  if (req.body.scheduled_at && !isValidDate(req.body.scheduled_at)) return res.status(400).json({ error: 'Invalid interview date.' });
  try {
    const result = await pool.query(
      `UPDATE interviews i SET status=$1::interview_status,
        scheduled_at=COALESCE($2::timestamptz,i.scheduled_at),
        cancellation_reason=$3, updated_at=NOW()
       FROM applications a JOIN jobs j ON j.id=a.job_id
       WHERE i.id=$4 AND i.application_id=a.id AND ($5::text <> 'hr' OR j.company_id=$6)
       RETURNING i.id, i.application_id, i.scheduled_at, i.status, i.cancellation_reason`,
      [status, req.body.scheduled_at || null, req.body.cancellation_reason || null, id, req.user.role, req.user.companyId]
    );
    if (!result.rowCount) return res.status(404).json({ error: 'Interview not found.' });
    return res.json({ interview: result.rows[0] });
  } catch (error) {
    console.error('Update interview error:', error);
    return res.status(500).json({ error: 'Failed to update interview.' });
  }
};
