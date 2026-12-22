const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const bcrypt = require('bcrypt');
const pool = require('../config/db');
const { deleteStoredResume } = require('../utils/resumeStorage');

function strongPassword(value) {
  return typeof value === 'string' && Buffer.byteLength(value) >= 8 && Buffer.byteLength(value) <= 72 &&
    /[A-Z]/.test(value) && /[a-z]/.test(value) && /[0-9]/.test(value);
}

async function lockedAccount(client, id, password) {
  if (typeof password !== 'string' || !password || Buffer.byteLength(password) > 72) return null;
  const result = await client.query(
    'SELECT id, password_hash, role_id, deleted_at FROM users WHERE id=$1 AND status=\'active\' FOR UPDATE', [id]
  );
  const account = result.rows[0];
  return account && !account.deleted_at && await bcrypt.compare(password, account.password_hash) ? account : null;
}

exports.changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!strongPassword(newPassword) || currentPassword === newPassword) {
    return res.status(400).json({ message: 'Use a different password with 8–72 bytes, uppercase, lowercase and a number.' });
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    if (!await lockedAccount(client, req.user.id, currentPassword)) {
      await client.query('ROLLBACK');
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }
    const hash = await bcrypt.hash(newPassword, 12);
    await client.query('UPDATE users SET password_hash=$1, session_version=session_version+1, updated_at=NOW() WHERE id=$2', [hash, req.user.id]);
    await client.query('COMMIT');
    return res.json({ message: 'Password changed. Sign in again.' });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Password change error:', error.message);
    return res.status(500).json({ message: 'Failed to change password.' });
  } finally { client.release(); }
};

exports.deleteAccount = async (req, res) => {
  if (req.body?.confirmation !== 'DELETE') return res.status(400).json({ message: 'Type DELETE to confirm.' });
  const client = await pool.connect();
  let files = [];
  try {
    await client.query('BEGIN');
    // Serialize admin self-deletions so the final active administrator remains available.
    if (req.user.role === 'admin') await client.query('SELECT pg_advisory_xact_lock(72419031)');
    const account = await lockedAccount(client, req.user.id, req.body?.currentPassword);
    if (!account) {
      await client.query('ROLLBACK');
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }
    if (req.user.role === 'admin') {
      const others = await client.query("SELECT 1 FROM users WHERE role_id=$1 AND status='active' AND deleted_at IS NULL AND id<>$2 LIMIT 1", [account.role_id, req.user.id]);
      if (!others.rowCount) {
        await client.query('ROLLBACK');
        return res.status(409).json({ message: 'Create another active admin before deleting the last admin account.' });
      }
    }
    const resumes = await client.query(
      'SELECT r.id, r.storage_path FROM resumes r JOIN candidate_profiles cp ON cp.id=r.candidate_profile_id WHERE cp.user_id=$1 FOR UPDATE OF r', [req.user.id]
    );
    files = resumes.rows.map((r) => r.storage_path);
    if (resumes.rowCount) {
      const ids = resumes.rows.map((r) => r.id);
      await client.query('UPDATE applications SET resume_id=NULL WHERE resume_id=ANY($1::bigint[])', [ids]);
      await client.query('DELETE FROM resumes WHERE id=ANY($1::bigint[])', [ids]);
    }
    await client.query(`UPDATE candidate_profiles SET education=NULL, skills=NULL, experience_years=NULL,
      current_location=NULL, portfolio_url=NULL, linkedin_url=NULL, updated_at=NOW() WHERE user_id=$1`, [req.user.id]);
    const suffix = crypto.randomBytes(10).toString('hex');
    const unusableHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 12);
    await client.query(`UPDATE users SET full_name='Deleted account', email=$1, username=$2,
      password_hash=$3, phone=NULL, status='suspended', email_verified=FALSE,
      deleted_at=NOW(), session_version=session_version+1, updated_at=NOW() WHERE id=$4`,
      [`deleted-${suffix}@deleted.invalid`, `deleted_${suffix}`, unusableHash, req.user.id]);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Account deletion error:', error.message);
    return res.status(500).json({ message: 'Failed to delete account.' });
  } finally { client.release(); }
  const root = path.resolve(__dirname, '../..', process.env.UPLOAD_DIR || '../uploads/resumes');
  for (const file of files) {
    if (file.startsWith('blob:resumes/')) {
      await deleteStoredResume(file).catch((error) => console.error('Blob cleanup failed:', error.message));
      continue;
    }
    const resolved = path.resolve(file);
    if (path.dirname(resolved) !== root) { console.error('Resume cleanup skipped outside upload directory.'); continue; }
    await fs.unlink(resolved).catch((error) => { if (error.code !== 'ENOENT') console.error('Resume cleanup failed:', error.message); });
  }
  return res.json({ message: 'Account deleted. Historical recruitment records are retained.' });
};
