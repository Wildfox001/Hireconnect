const pool = require('../config/db');
const PDFDocument = require('pdfkit');

function validDate(value) {
  return value == null || value === '' || (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value);
}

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
  if (!validDate(req.body?.expiry_date) || !validDate(req.body?.start_date) ||
      (req.body?.expiry_date && req.body?.start_date && req.body.expiry_date > req.body.start_date) ||
      (req.body?.currency_code && !/^[A-Z]{3}$/.test(req.body.currency_code))) {
    return res.status(400).json({ error: 'Enter valid offer dates and a three-letter currency code.' });
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const application = await client.query(
      `SELECT a.id, j.company_id FROM applications a JOIN jobs j ON j.id=a.job_id
       WHERE a.id=$1 AND ($2::text <> 'hr' OR j.company_id=$3)`,
      [applicationId, req.user.role, req.user.companyId]
    );
    if (!application.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Application not found.' });
    }
    const result = await client.query(
      `INSERT INTO offers (application_id, salary, currency_code, created_by, issued_at, expiry_date, start_date, status)
       VALUES ($1,$2,$3,$4,NOW(),$5,$6,'issued')
       ON CONFLICT (application_id) DO UPDATE SET salary=EXCLUDED.salary,
         currency_code=EXCLUDED.currency_code, created_by=EXCLUDED.created_by,
         issued_at=NOW(), expiry_date=EXCLUDED.expiry_date, start_date=EXCLUDED.start_date, status='issued', updated_at=NOW()
       WHERE offers.status IN ('draft','issued','withdrawn')
       RETURNING id, application_id, salary, currency_code, issued_at, expiry_date, start_date, status`,
      [applicationId, salary, req.body.currency_code || 'INR', req.user.id, req.body.expiry_date || null, req.body.start_date || null]
    );
    if (!result.rowCount) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'This offer already has a final response.' });
    }
    await client.query("UPDATE applications SET offer_status='issued', status='offered', updated_at=NOW() WHERE id=$1", [applicationId]);
    await client.query('COMMIT');
    return res.status(201).json({ offer: result.rows[0] });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Issue offer error:', error);
    return res.status(500).json({ error: 'Failed to issue offer.' });
  } finally { client.release(); }
};

exports.downloadLetter = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid offer ID.' });
  try {
    const result = await pool.query(
      `SELECT o.*, j.job_title, c.company_name, u.full_name AS candidate_name
       FROM offers o JOIN applications a ON a.id=o.application_id JOIN jobs j ON j.id=a.job_id
       JOIN companies c ON c.id=j.company_id JOIN candidate_profiles cp ON cp.id=a.candidate_profile_id
       JOIN users u ON u.id=cp.user_id WHERE o.id=$1 AND o.status <> 'withdrawn'
       AND ($2::text <> 'candidate' OR cp.user_id=$3)
       AND ($2::text <> 'hr' OR j.company_id=$4)`, [id, req.user.role, req.user.id, req.user.companyId || null]
    );
    if (!result.rowCount) return res.status(404).json({ error: 'Offer not found.' });
    const offer = result.rows[0];
    const date = (value) => value ? new Date(value).toLocaleDateString('en-GB', { timeZone: 'UTC' }) : 'Not specified';
    const doc = new PDFDocument({ margin: 55, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="offer-${id}.pdf"`);
    doc.pipe(res);
    doc.fontSize(12).fillColor('#2864c8').text('HIRECONNECT  /  OFFER LETTER');
    doc.moveDown().fontSize(23).fillColor('#182d4c').text(offer.company_name);
    doc.moveDown().fontSize(12).fillColor('#24344d').text(`Dear ${offer.candidate_name},`);
    doc.moveDown().text(`We are pleased to offer you the position of ${offer.job_title} at ${offer.company_name}.`);
    doc.moveDown();
    const salary = offer.salary == null ? 'Not specified' : `${offer.currency_code} ${Number(offer.salary).toLocaleString('en-IN')}`;
    for (const [label, value] of [['Annual salary', salary], ['Issue date', date(offer.issued_at)], ['Start date', date(offer.start_date)], ['Respond by', date(offer.expiry_date)], ['Status', offer.status]]) {
      doc.font('Helvetica-Bold').text(`${label}  `, { continued: true }).font('Helvetica').text(String(value));
    }
    doc.moveDown().text('Please contact your recruitment representative with any questions.');
    doc.moveDown().text(`Recruitment team\n${offer.company_name}`);
    doc.end();
  } catch (error) {
    console.error('Offer letter error:', error);
    if (!res.headersSent) return res.status(500).json({ error: 'Failed to generate offer letter.' });
    res.end();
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
       AND (o.expiry_date IS NULL OR o.expiry_date >= CURRENT_DATE)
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
