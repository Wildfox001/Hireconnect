const path = require('path');
const fs = require('fs');
const pool = require('../config/db');
const { pipeline } = require('stream/promises');
const { storeResume, deleteStoredResume, readStoredResume } = require('../utils/resumeStorage');

async function removeUploadedFile(filePath) {
  if (filePath) await deleteStoredResume(filePath).catch((error) => console.error('Resume cleanup error:', error.message));
}

exports.uploadResume = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No resume file provided.' });
    const rawCandidateId = req.user.role === 'candidate' ? req.user.id : req.body?.candidate_id;
    const candidateId = Number(rawCandidateId);
    const applicationId = req.body?.application_id ? Number(req.body.application_id) : null;
    if (!Number.isSafeInteger(candidateId) || candidateId <= 0 || (applicationId !== null && (!Number.isSafeInteger(applicationId) || applicationId <= 0))) {
      await removeUploadedFile(req.file.path);
      return res.status(400).json({ error: 'A valid candidate and application are required.' });
    }
    const profile = await pool.query(
      `SELECT cp.id, cp.user_id FROM candidate_profiles cp
       JOIN users u ON u.id=cp.user_id JOIN roles r ON r.id=u.role_id
       WHERE cp.user_id=$1 AND r.role_name='candidate'`, [candidateId]
    );
    if (!profile.rowCount) {
      await removeUploadedFile(req.file.path);
      return res.status(404).json({ error: 'Candidate account not found.' });
    }
    if (req.user.role === 'hr') {
      const access = await pool.query(
        `SELECT 1 FROM applications a JOIN jobs j ON j.id=a.job_id
         WHERE a.candidate_profile_id=$1 AND j.company_id=$2 LIMIT 1`,
        [profile.rows[0].id, req.user.companyId]
      );
      if (!access.rowCount) {
        await removeUploadedFile(req.file.path);
        return res.status(403).json({ error: 'This candidate has not applied to your company.' });
      }
    }
    if (applicationId !== null) {
      const application = await pool.query(
        `SELECT a.id FROM applications a JOIN jobs j ON j.id=a.job_id
         WHERE a.id=$1 AND a.candidate_profile_id=$2 AND ($3 <> 'hr' OR j.company_id=$4)`,
        [applicationId, profile.rows[0].id, req.user.role, req.user.companyId]
      );
      if (!application.rowCount) {
        await removeUploadedFile(req.file.path);
        return res.status(403).json({ error: 'Application does not belong to this candidate or company.' });
      }
    }
    req.file.path = await storeResume(req.file);
    const client = await pool.connect();
    let saved;
    try {
      await client.query('BEGIN');
      saved = await client.query(
        `INSERT INTO resumes (candidate_profile_id, file_name, storage_path, mime_type, file_size)
         VALUES ($1,$2,$3,$4,$5) RETURNING id, candidate_profile_id, file_name, mime_type, file_size, uploaded_at`,
        [profile.rows[0].id, req.file.originalname, req.file.path, req.file.mimetype, req.file.size]
      );
      if (applicationId !== null) {
        const attached = await client.query(
          'UPDATE applications SET resume_id=$1, updated_at=NOW() WHERE id=$2 AND candidate_profile_id=$3',
          [saved.rows[0].id, applicationId, profile.rows[0].id]
        );
        if (!attached.rowCount) throw new Error('Application no longer exists.');
      }
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally { client.release(); }
    return res.status(201).json({
      message: 'Resume uploaded successfully.',
      resume: { ...saved.rows[0], candidate_id: candidateId, application_id: applicationId, original_filename: saved.rows[0].file_name },
    });
  } catch (error) {
    await removeUploadedFile(req.file?.path);
    console.error('Resume upload error:', error);
    return res.status(500).json({ error: 'Failed to save resume metadata.' });
  }
};

exports.listResumes = async (req, res) => {
  try {
    const values = [];
    let where = '';
    if (req.user.role === 'candidate') {
      values.push(req.user.id);
      where = 'WHERE cp.user_id=$1';
    } else if (req.user.role === 'hr') {
      values.push(req.user.companyId);
      where = 'WHERE EXISTS (SELECT 1 FROM applications a JOIN jobs j ON j.id=a.job_id WHERE a.candidate_profile_id=r.candidate_profile_id AND j.company_id=$1)';
    }
    const result = await pool.query(
      `SELECT r.id, cp.user_id AS candidate_id, NULL::bigint AS application_id,
              r.file_name AS original_filename, r.mime_type, r.file_size AS file_size_bytes,
              r.uploaded_at, u.full_name AS candidate_name, u.email AS candidate_email,
              (SELECT j.job_title FROM applications a JOIN jobs j ON j.id=a.job_id WHERE a.resume_id=r.id ORDER BY a.applied_at DESC LIMIT 1) AS job_title
       FROM resumes r JOIN candidate_profiles cp ON cp.id=r.candidate_profile_id
       JOIN users u ON u.id=cp.user_id ${where}
       ORDER BY r.uploaded_at DESC, r.id DESC`, values
    );
    return res.json({ resumes: result.rows });
  } catch (error) {
    console.error('Resume list error:', error);
    return res.status(500).json({ error: 'Failed to list resumes.' });
  }
};

async function findResumeForUser(id, user) {
  const result = await pool.query(
    `SELECT r.*, cp.user_id AS candidate_id FROM resumes r
     JOIN candidate_profiles cp ON cp.id=r.candidate_profile_id WHERE r.id=$1`, [id]
  );
  if (!result.rowCount) return null;
  const resume = result.rows[0];
  if (user.role === 'candidate' && Number(resume.candidate_id) !== Number(user.id)) return false;
  if (user.role === 'hr') {
    const access = await pool.query(
      `SELECT 1 FROM applications a JOIN jobs j ON j.id=a.job_id
       WHERE a.candidate_profile_id=$1 AND j.company_id=$2 LIMIT 1`, [resume.candidate_profile_id, user.companyId]
    );
    if (!access.rowCount) return false;
  }
  return resume;
}

exports.downloadResume = async (req, res) => {
  try {
    const resume = await findResumeForUser(Number(req.params.id), req.user);
    if (resume === false) return res.status(403).json({ error: 'You cannot access this resume.' });
    if (!resume) return res.status(404).json({ error: 'Resume not found.' });
    const stream = await readStoredResume(resume.storage_path);
    if (!stream) return res.status(404).json({ error: 'Resume file missing on server.' });
    res.attachment(path.basename(resume.file_name));
    res.setHeader('Content-Type', resume.mime_type || 'application/octet-stream');
    await pipeline(stream, res);
  } catch (error) {
    console.error('Resume download error:', error);
    if (!res.headersSent) return res.status(500).json({ error: 'Failed to retrieve resume.' });
  }
};

exports.deleteResume = async (req, res) => {
  try {
    if (req.user.role === 'hr') return res.status(403).json({ error: 'Only the candidate or an admin can delete a resume.' });
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid resume ID.' });
    const resume = await findResumeForUser(id, req.user);
    if (resume === false) return res.status(403).json({ error: 'You cannot delete this resume.' });
    if (!resume) return res.status(404).json({ error: 'Resume not found.' });
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('UPDATE applications SET resume_id=NULL WHERE resume_id=$1', [id]);
      await client.query('DELETE FROM resumes WHERE id=$1', [id]);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
    await removeUploadedFile(resume.storage_path);
    return res.json({ message: 'Resume deleted.' });
  } catch (error) {
    console.error('Resume delete error:', error);
    return res.status(500).json({ error: 'Failed to delete resume.' });
  }
};
