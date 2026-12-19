
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const pool = require('./src/config/db');
const generateOfferLetter = require('./utils/generateOfferLetter');
const sendEmail = require('./utils/email');

const app = express();

app.use(cors());
app.use(express.json());

const notifyEmail = async (emailData) => {
  try {
    await sendEmail(emailData);
  } catch (error) {
    console.error('Email notification failed:', error.message);
  }
};

// Fetch interview with candidate and job details
const getInterview = async (id) => {
  const result = await pool.query(
    `SELECT
       i.id,
       i.application_id,
       i.scheduled_at,
       i.duration_minutes,
       i.interview_type,
       i.meeting_link,
       i.location,
       i.status,
       i.created_at,
       u.full_name AS candidate,
       u.email,
       j.job_title AS position,
       TO_CHAR(i.scheduled_at, 'YYYY-MM-DD') AS date,
       TO_CHAR(i.scheduled_at, 'HH24:MI') AS time,
       i.interview_type AS mode
     FROM interviews i
     JOIN applications a ON a.id = i.application_id
     JOIN candidate_profiles cp ON cp.id = a.candidate_profile_id
     JOIN users u ON u.id = cp.user_id
     JOIN jobs j ON j.id = a.job_id
     WHERE i.id = $1`,
    [id]
  );

  return result.rows[0];
};

// Fetch offer with candidate and job details
const getOffer = async (id) => {
  const result = await pool.query(
    `SELECT
       o.id,
       o.application_id,
       o.salary,
       o.currency_code,
       o.status,
       o.start_date AS "joiningDate",
       o.expiry_date,
       o.issued_at,
       u.full_name AS candidate,
       u.email,
       j.job_title AS position
     FROM offers o
     JOIN applications a ON a.id = o.application_id
     JOIN candidate_profiles cp ON cp.id = a.candidate_profile_id
     JOIN users u ON u.id = cp.user_id
     JOIN jobs j ON j.id = a.job_id
     WHERE o.id = $1`,
    [id]
  );

  return result.rows[0];
};

app.get('/', (req, res) => {
  res.send('HireConnect PostgreSQL API Running');
});

// ==========================================
// INTERVIEW MANAGEMENT
// ==========================================

// GET all interviews
app.get('/api/interviews', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         i.id,
         i.application_id,
         i.scheduled_at,
         i.duration_minutes,
         i.interview_type,
         i.meeting_link,
         i.location,
         i.status,
         i.created_at,
         u.full_name AS candidate,
         u.email,
         j.job_title AS position,
         TO_CHAR(i.scheduled_at, 'YYYY-MM-DD') AS date,
         TO_CHAR(i.scheduled_at, 'HH24:MI') AS time,
         i.interview_type AS mode
       FROM interviews i
       JOIN applications a ON a.id = i.application_id
       JOIN candidate_profiles cp ON cp.id = a.candidate_profile_id
       JOIN users u ON u.id = cp.user_id
       JOIN jobs j ON j.id = a.job_id
       ORDER BY i.created_at DESC`
    );

    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
});

// POST schedule interview
app.post('/api/interviews', async (req, res) => {
  try {
    const {
      application_id,
      date,
      time,
      scheduled_at,
      mode,
      interview_type,
      duration_minutes,
      meeting_link,
      location
    } = req.body;

    if (!application_id) {
      return res.status(400).json({
        message: 'A valid application_id is required.'
      });
    }

    let scheduledDate;

    if (scheduled_at) {
      scheduledDate = new Date(scheduled_at);
    } else if (date && time) {
      scheduledDate = new Date(`${date}T${time}:00`);
    }

    if (!scheduledDate || Number.isNaN(scheduledDate.getTime())) {
      return res.status(400).json({
        message: 'A valid interview date and time are required.'
      });
    }

    const result = await pool.query(
      `INSERT INTO interviews
       (application_id, scheduled_at, duration_minutes,
        interview_type, meeting_link, location)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [
        application_id,
        scheduledDate.toISOString(),
        duration_minutes || null,
        interview_type || mode || 'Online',
        meeting_link || null,
        location || null
      ]
    );

    const interview = await getInterview(result.rows[0].id);

    await notifyEmail({
      to: interview.email,
      subject: 'Interview Scheduled - HireConnect',
      text: `Hello ${interview.candidate},

Your interview has been scheduled successfully.

Position: ${interview.position}
Date: ${interview.date}
Time: ${interview.time}
Mode: ${interview.mode}

Best Regards,
HireConnect Team`
    });

    res.status(201).json({
      message: 'Interview scheduled successfully',
      interview
    });
  } catch (error) {
    console.error(error);
    res.status(400).json({ message: error.message });
  }
});

// PUT cancel interview
app.put('/api/interviews/:id/cancel', async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE interviews
       SET status = 'cancelled',
           cancellation_reason = $2,
           updated_at = NOW()
       WHERE id = $1
       RETURNING id`,
      [req.params.id, req.body.reason || null]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        message: 'Interview not found'
      });
    }

    const interview = await getInterview(req.params.id);

    await notifyEmail({
      to: interview.email,
      subject: 'Interview Cancelled - HireConnect',
      text: `Hello ${interview.candidate},

Your interview has been cancelled.

Position: ${interview.position}

Best Regards,
HireConnect Team`
    });

    res.json({
      message: 'Interview cancelled successfully',
      interview
    });
  } catch (error) {
    console.error(error);
    res.status(400).json({ message: error.message });
  }
});

// PUT reschedule interview
app.put('/api/interviews/:id/reschedule', async (req, res) => {
  try {
    const { date, time, scheduled_at } = req.body;

    let scheduledDate;

    if (scheduled_at) {
      scheduledDate = new Date(scheduled_at);
    } else if (date && time) {
      scheduledDate = new Date(`${date}T${time}:00`);
    }

    if (!scheduledDate || Number.isNaN(scheduledDate.getTime())) {
      return res.status(400).json({
        message: 'A valid new date and time are required.'
      });
    }

    const result = await pool.query(
      `UPDATE interviews
       SET scheduled_at = $1,
           status = 'rescheduled',
           updated_at = NOW()
       WHERE id = $2
       RETURNING id`,
      [scheduledDate.toISOString(), req.params.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        message: 'Interview not found'
      });
    }

    const interview = await getInterview(req.params.id);

    await notifyEmail({
      to: interview.email,
      subject: 'Interview Rescheduled - HireConnect',
      text: `Hello ${interview.candidate},

Your interview has been rescheduled.

Position: ${interview.position}
New Date: ${interview.date}
New Time: ${interview.time}

Best Regards,
HireConnect Team`
    });

    res.json({
      message: 'Interview rescheduled successfully',
      interview
    });
  } catch (error) {
    console.error(error);
    res.status(400).json({ message: error.message });
  }
});

// PUT complete interview
app.put('/api/interviews/:id/complete', async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE interviews
       SET status = 'completed',
           updated_at = NOW()
       WHERE id = $1
       RETURNING id`,
      [req.params.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        message: 'Interview not found'
      });
    }

    const interview = await getInterview(req.params.id);

    res.json({
      message: 'Interview marked as completed',
      interview
    });
  } catch (error) {
    console.error(error);
    res.status(400).json({ message: error.message });
  }
});

// ==========================================
// OFFER MANAGEMENT
// ==========================================

// GET all offers
app.get('/api/offers', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         o.id,
         o.application_id,
         o.salary,
         o.currency_code,
         o.status,
         o.start_date AS "joiningDate",
         o.expiry_date,
         o.issued_at,
         u.full_name AS candidate,
         u.email,
         j.job_title AS position
       FROM offers o
       JOIN applications a ON a.id = o.application_id
       JOIN candidate_profiles cp ON cp.id = a.candidate_profile_id
       JOIN users u ON u.id = cp.user_id
       JOIN jobs j ON j.id = a.job_id
       ORDER BY o.created_at DESC`
    );

    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
});

// POST create offer
app.post('/api/offers', async (req, res) => {
  try {
    const { application_id, salary, joiningDate, start_date } = req.body;

    if (!application_id) {
      return res.status(400).json({
        message: 'A valid application_id is required.'
      });
    }

    if (salary === undefined || !Number.isFinite(Number(salary)) || Number(salary) < 0) {
      return res.status(400).json({
        message: 'A valid salary is required.'
      });
    }

    const joining = start_date || joiningDate || null;

    const result = await pool.query(
      `INSERT INTO offers
       (application_id, salary, start_date, status, issued_at)
       VALUES ($1, $2, $3, 'issued', NOW())
       RETURNING id`,
      [application_id, Number(salary), joining]
    );

    const offer = await getOffer(result.rows[0].id);

    await notifyEmail({
      to: offer.email,
      subject: 'Job Offer Received - HireConnect',
      text: `Hello ${offer.candidate},

Congratulations! You have received a job offer.

Position: ${offer.position}
Salary: INR ${Number(offer.salary).toLocaleString('en-IN')}
Joining Date: ${offer.joiningDate || 'To be confirmed'}

Best Regards,
HireConnect HR Team`
    });

    res.status(201).json({
      message: 'Offer created successfully',
      offer
    });
  } catch (error) {
    console.error(error);
    res.status(400).json({ message: error.message });
  }
});

// PUT accept offer
app.put('/api/offers/:id/accept', async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE offers
       SET status = 'accepted',
           responded_at = NOW(),
           updated_at = NOW()
       WHERE id = $1
       RETURNING id`,
      [req.params.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        message: 'Offer not found'
      });
    }

    const offer = await getOffer(req.params.id);

    await notifyEmail({
      to: offer.email,
      subject: 'Offer Acceptance Confirmed - HireConnect',
      text: `Hello ${offer.candidate},

Your acceptance of the job offer has been recorded.

Position: ${offer.position}

Best Regards,
HireConnect HR Team`
    });

    res.json({
      message: 'Offer accepted successfully',
      offer
    });
  } catch (error) {
    console.error(error);
    res.status(400).json({ message: error.message });
  }
});

// PUT reject offer
app.put('/api/offers/:id/reject', async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE offers
       SET status = 'declined',
           responded_at = NOW(),
           updated_at = NOW()
       WHERE id = $1
       RETURNING id`,
      [req.params.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        message: 'Offer not found'
      });
    }

    const offer = await getOffer(req.params.id);

    await notifyEmail({
      to: offer.email,
      subject: 'Offer Status Update - HireConnect',
      text: `Hello ${offer.candidate},

Your decision to decline the job offer has been recorded.

Position: ${offer.position}

Best Regards,
HireConnect HR Team`
    });

    res.json({
      message: 'Offer rejected successfully',
      offer
    });
  } catch (error) {
    console.error(error);
    res.status(400).json({ message: error.message });
  }
});

// GET download offer letter
app.get('/api/offers/:id/letter', async (req, res) => {
  try {
    const offer = await getOffer(req.params.id);

    if (!offer) {
      return res.status(404).json({
        message: 'Offer not found'
      });
    }

    // Compatibility with the existing PDF generator
    offer._id = offer.id;
    offer.salary = Number(offer.salary);

    generateOfferLetter(offer, res);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) {
      res.status(500).json({ message: error.message });
    }
  }
});

// ==========================================
// START SERVER
// ==========================================

const PORT = process.env.PORT || 5000;

// Get applications for Interviews and Offers
app.get('/api/applications', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        a.id,
        u.full_name AS candidate,
        u.email,
        j.job_title AS position,
        a.status
      FROM applications a
      JOIN candidate_profiles cp
        ON a.candidate_profile_id = cp.id
      JOIN users u
        ON cp.user_id = u.id
      JOIN jobs j
        ON a.job_id = j.id
      ORDER BY a.applied_at DESC
    `);

    res.json(result.rows);
  } catch (error) {
    console.error('Applications fetch error:', error.message);
    res.status(500).json({ message: 'Failed to fetch applications' });
  }
});

app.listen(PORT, () => {
  console.log(`HireConnect PostgreSQL API running on port ${PORT}`);
});
