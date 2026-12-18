const pool = require('../config/db');

exports.listOffers = async (req, res) => {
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
      `SELECT o.id, o.application_id, o.salary, o.currency_code, o.issued_at, o.expiry_date, o.start_date, o.status,
              j.job_title, u.full_name AS candidate_name, u.email AS candidate_email
       FROM offers o JOIN applications a ON a.id=o.application_id
       JOIN jobs j ON j.id=a.job_id JOIN candidate_profiles cp ON cp.id=a.candidate_profile_id
       JOIN users u ON u.id=cp.user_id ${where}
       ORDER BY o.created_at DESC`, values
    );
    return res.json({ offers: result.rows });
  } catch (error) {
    console.error('List offers error:', error);
    return res.status(500).json({ error: 'Failed to load offers.' });
  }
};

exports.issueOffer = async (req, res) => {
  const applicationId = Number(req.body?.application_id);
  const salary = req.body?.salary === '' || req.body?.salary == null ? null : Number(req.body.salary);
  if (!Number.isSafeInteger(applicationId) || applicationId <= 0 || (salary !== null && (!Number.isFinite(salary) || salary < 0))) {
    return res.status(400).json({ error: 'Select a valid application and enter a non-negative salary.' });
  }
  try {
    const application = await pool.query(
      `SELECT a.id, j.company_id FROM applications a JOIN jobs j ON j.id=a.job_id
       WHERE a.id=$1 AND ($2::text <> 'hr' OR j.company_id=$3)`,
      [applicationId, req.user.role, req.user.companyId]
    );
    if (!application.rowCount) return res.status(404).json({ error: 'Application not found.' });
    const result = await pool.query(
      `INSERT INTO offers (application_id, salary, currency_code, created_by, issued_at, expiry_date, status)
       VALUES ($1,$2,$3,$4,NOW(),$5,'issued')
       ON CONFLICT (application_id) DO UPDATE SET salary=EXCLUDED.salary,
         currency_code=EXCLUDED.currency_code, created_by=EXCLUDED.created_by,
         issued_at=NOW(), expiry_date=EXCLUDED.expiry_date, status='issued', updated_at=NOW()
       RETURNING id, application_id, salary, currency_code, issued_at, expiry_date, status`,
      [applicationId, salary, req.body.currency_code || 'INR', req.user.id, req.body.expiry_date || null]
    );
    await pool.query("UPDATE applications SET offer_status='issued', status='offered', updated_at=NOW() WHERE id=$1", [applicationId]);
    return res.status(201).json({ offer: result.rows[0] });
  } catch (error) {
    console.error('Issue offer error:', error);
    return res.status(500).json({ error: 'Failed to issue offer.' });
  }
};

exports.respondToOffer = async (req, res) => {
  const id = Number(req.params.id);
  const decision = String(req.body?.decision || '').toLowerCase();
  if (!Number.isSafeInteger(id) || id <= 0 || !['accepted', 'declined'].includes(decision)) return res.status(400).json({ error: 'Invalid offer response.' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await client.query(
      `UPDATE offers o SET status=$1::offer_status, responded_at=NOW(), updated_at=NOW()
       FROM applications a JOIN candidate_profiles cp ON cp.id=a.candidate_profile_id
       WHERE o.id=$2 AND o.application_id=a.id AND cp.user_id=$3 AND o.status='issued'
       RETURNING o.application_id`, [decision, id, req.user.id]
    );
    if (!result.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'An issued offer for this account was not found.' });
    }
    await client.query(
      `UPDATE applications SET offer_status=$1::text,
       status=CASE WHEN $1::text='accepted' THEN 'hired'::application_status ELSE 'rejected'::application_status END,
       hired_at=CASE WHEN $1::text='accepted' THEN NOW() ELSE NULL END, updated_at=NOW()
       WHERE id=$2`, [decision, result.rows[0].application_id]
    );
    await client.query('COMMIT');
    return res.json({ success: true, decision });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Offer response error:', error);
    return res.status(500).json({ error: 'Failed to submit offer response.' });
  } finally {
    client.release();
  }
};
