const path = require('path');
const fs = require('fs');
const db = require('../config/db');

exports.uploadResume = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No resume file provided.' });
    }

    const rawCandidateId = req.user.role === 'candidate' ? req.user.id : req.body?.candidate_id;
    const candidateId = Number(rawCandidateId);
    const rawApplicationId = req.body?.application_id;
    const applicationId = rawApplicationId ? Number(rawApplicationId) : null;

    if (!rawCandidateId || !Number.isInteger(candidateId) || candidateId <= 0) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'A valid positive integer candidate_id is required.' });
    }
    if (rawApplicationId && (!Number.isInteger(applicationId) || applicationId <= 0)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'Invalid application_id.' });
    }

    const [users] = await db.execute('SELECT id FROM users WHERE id = ?', [candidateId]);
    if (users.length === 0) {
      fs.unlinkSync(req.file.path);
      return res.status(404).json({ error: 'Candidate user not found.' });
    }

    if (applicationId !== null) {
      const [apps] = await db.execute('SELECT id, candidate_id FROM applications WHERE id = ?', [applicationId]);
      if (apps.length === 0) {
        fs.unlinkSync(req.file.path);
        return res.status(404).json({ error: 'Application not found.' });
      }
      if (Number(apps[0].candidate_id) !== candidateId) {
        fs.unlinkSync(req.file.path);
        return res.status(400).json({ error: 'Application does not belong to the specified candidate.' });
      }
    }

    const { originalname, filename, path: filePath, mimetype, size } = req.file;

    const [result] = await db.execute(
      `INSERT INTO resumes 
       (candidate_id, application_id, original_filename, stored_filename, file_path, mime_type, file_size_bytes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [candidateId, applicationId, originalname, filename, filePath, mimetype, size]
    );

    return res.status(201).json({
      message: 'Resume uploaded successfully.',
      resume: {
        id: result.insertId,
        candidate_id: candidateId,
        application_id: applicationId,
        original_filename: originalname,
        mime_type: mimetype,
        file_size_bytes: size,
      },
    });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    console.error('Resume upload error:', error);
    return res.status(500).json({ error: 'Failed to save resume metadata.' });
  }
};

exports.downloadResume = async (req, res) => {
  try {
    const [rows] = await db.execute('SELECT * FROM resumes WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Resume not found.' });
    }

    const resume = rows[0];

    // Candidates can only access their own resumes; Admin and HR can access any
    if (req.user.role === 'candidate' && Number(req.user.id) !== Number(resume.candidate_id)) {
      return res.status(403).json({ error: 'Forbidden: you cannot access another candidate’s resume.' });
    }

    const resolvedPath = path.resolve(resume.file_path);
    if (!fs.existsSync(resolvedPath)) {
      return res.status(404).json({ error: 'Resume file missing on server.' });
    }

    res.setHeader('Content-Type', resume.mime_type);
    res.setHeader('Content-Disposition', `attachment; filename="${path.basename(resume.original_filename)}"`);
    fs.createReadStream(resolvedPath).pipe(res);
  } catch (error) {
    console.error('Resume download error:', error);
    return res.status(500).json({ error: 'Failed to retrieve resume.' });
  }
};

exports.listResumes = async (req, res) => {
  try {
    const isCandidate = req.user.role === 'candidate';
    const whereClause = isCandidate ? 'WHERE r.candidate_id = ?' : '';
    const params = isCandidate ? [Number(req.user.id)] : [];

    const [rows] = await db.execute(
      `SELECT
         r.id,
         r.candidate_id,
         r.application_id,
         r.original_filename,
         r.mime_type,
         r.file_size_bytes,
         r.uploaded_at,
         u.name AS candidate_name,
         u.email AS candidate_email,
         j.title AS job_title
       FROM resumes r
       INNER JOIN users u ON u.id = r.candidate_id
       LEFT JOIN applications a ON a.id = r.application_id
       LEFT JOIN jobs j ON j.id = a.job_id
       ${whereClause}
       ORDER BY r.uploaded_at DESC, r.id DESC`,
      params
    );

    return res.json({ resumes: rows });
  } catch (error) {
    console.error('Resume list error:', error);
    return res.status(500).json({ error: 'Failed to list resumes.' });
  }
};

exports.deleteResume = async (req, res) => {
  try {
    const resumeId = Number(req.params.id);
    if (!Number.isInteger(resumeId) || resumeId <= 0) {
      return res.status(400).json({ error: 'Invalid resume ID.' });
    }

    const [rows] = await db.execute('SELECT * FROM resumes WHERE id = ?', [resumeId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Resume not found.' });
    }

    const resume = rows[0];
    if (req.user.role === 'candidate' && Number(req.user.id) !== Number(resume.candidate_id)) {
      return res.status(403).json({ error: 'Forbidden: you cannot delete another candidate’s resume.' });
    }

    await db.execute('DELETE FROM resumes WHERE id = ?', [resumeId]);
    const resolvedPath = path.resolve(resume.file_path);
    if (fs.existsSync(resolvedPath)) {
      fs.unlinkSync(resolvedPath);
    }

    return res.json({ message: 'Resume deleted.' });
  } catch (error) {
    console.error('Resume delete error:', error);
    return res.status(500).json({ error: 'Failed to delete resume.' });
  }
};
