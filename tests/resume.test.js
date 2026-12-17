const fs = require('fs');
const request = require('supertest');
const app = require('../backend/src/server');
const db = require('../backend/src/config/db');

const TEST_RUN_ID = Date.now();
const createdUserIds = [];
const createdJobIds = [];
const createdResumeIds = [];

let candidateToken;
let otherCandidateToken;
let hrToken;
let candidateId;
let jobId;
let resumeId;
let applicationId;

afterAll(async () => {
  for (const id of createdResumeIds) {
    const [rows] = await db.execute('SELECT file_path FROM resumes WHERE id = ?', [id]);
    if (rows.length > 0 && rows[0].file_path && fs.existsSync(rows[0].file_path)) {
      fs.unlinkSync(rows[0].file_path);
    }
    await db.execute('DELETE FROM resumes WHERE id = ?', [id]);
  }
  for (const id of createdJobIds) {
    await db.execute('DELETE FROM jobs WHERE id = ?', [id]);
  }
  for (const id of createdUserIds) {
    await db.execute('DELETE FROM users WHERE id = ?', [id]);
  }
  await db.end();
});

describe('Smart ATS Full Product End-to-End & Security Tests', () => {
  test('Health endpoint reports database connected and demo-token endpoint is removed', async () => {
    const health = await request(app).get('/api/health');
    expect(health.statusCode).toBe(200);
    expect(health.body).toEqual({ status: 'ok', database: 'connected' });

    const demo = await request(app).post('/api/auth/demo-token').send({ id: 1, role: 'hr' });
    expect(demo.statusCode).toBe(404);
  });

  test('Registers and authenticates real HR and Candidate accounts', async () => {
    const hrReg = await request(app).post('/api/auth/register').send({
      name: 'Test HR',
      email: `hr_${TEST_RUN_ID}@example.com`,
      password: 'password123',
      role: 'hr',
    });
    expect(hrReg.statusCode).toBe(201);
    createdUserIds.push(hrReg.body.user.id);

    const hrLogin = await request(app).post('/api/auth/login').send({
      email: `hr_${TEST_RUN_ID}@example.com`,
      password: 'password123',
    });
    expect(hrLogin.statusCode).toBe(200);
    hrToken = hrLogin.body.token;

    const candReg = await request(app).post('/api/auth/register').send({
      name: 'Alice Candidate',
      email: `alice_${TEST_RUN_ID}@example.com`,
      password: 'password123',
      role: 'candidate',
    });
    expect(candReg.statusCode).toBe(201);
    candidateId = candReg.body.user.id;
    candidateToken = candReg.body.token;
    createdUserIds.push(candidateId);

    const otherReg = await request(app).post('/api/auth/register').send({
      name: 'Bob Candidate',
      email: `bob_${TEST_RUN_ID}@example.com`,
      password: 'password123',
      role: 'candidate',
    });
    expect(otherReg.statusCode).toBe(201);
    otherCandidateToken = otherReg.body.token;
    createdUserIds.push(otherReg.body.user.id);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${candidateToken}`);
    expect(meRes.statusCode).toBe(200);
    expect(meRes.body.user.email).toBe(`alice_${TEST_RUN_ID}@example.com`);
  });

  test('HR can create published jobs; Candidates are forbidden from creating jobs', async () => {
    const forbidden = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ title: 'Unauthorized Job', department: 'Ops' });
    expect(forbidden.statusCode).toBe(403);

    const created = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${hrToken}`)
      .send({
        title: 'Full Stack Engineer',
        department: 'Engineering',
        location: 'Bengaluru',
        employment_type: 'Full-time',
        status: 'published',
      });
    expect(created.statusCode).toBe(201);
    jobId = created.body.job.id;
    createdJobIds.push(jobId);

    const candJobs = await request(app)
      .get('/api/jobs')
      .set('Authorization', `Bearer ${candidateToken}`);
    expect(candJobs.statusCode).toBe(200);
    expect(candJobs.body.jobs.some((j) => j.id === jobId)).toBe(true);
  });

  test('Enforces resume upload auth, magic-byte validation, and download RBAC', async () => {
    const unauth = await request(app).post('/api/resumes/upload');
    expect(unauth.statusCode).toBe(401);

    const fakeExeBuffer = Buffer.from('4D5A9000', 'hex');
    const spoofed = await request(app)
      .post('/api/resumes/upload')
      .set('Authorization', `Bearer ${candidateToken}`)
      .attach('resume', fakeExeBuffer, { filename: 'malicious.pdf', contentType: 'application/pdf' });
    expect(spoofed.statusCode).toBe(400);
    expect(spoofed.body.error).toMatch(/does not match/i);

    const validPdfBuffer = Buffer.from('%PDF-1.4\n%Real test resume\n', 'utf8');
    const uploaded = await request(app)
      .post('/api/resumes/upload')
      .set('Authorization', `Bearer ${candidateToken}`)
      .attach('resume', validPdfBuffer, { filename: 'alice-cv.pdf', contentType: 'application/pdf' });
    expect(uploaded.statusCode).toBe(201);
    resumeId = uploaded.body.resume.id;
    createdResumeIds.push(resumeId);

    const ownerDl = await request(app)
      .get(`/api/resumes/${resumeId}/download`)
      .set('Authorization', `Bearer ${candidateToken}`);
    expect(ownerDl.statusCode).toBe(200);

    const otherDl = await request(app)
      .get(`/api/resumes/${resumeId}/download`)
      .set('Authorization', `Bearer ${otherCandidateToken}`);
    expect(otherDl.statusCode).toBe(403);

    const hrDl = await request(app)
      .get(`/api/resumes/${resumeId}/download`)
      .set('Authorization', `Bearer ${hrToken}`);
    expect(hrDl.statusCode).toBe(200);
  });

  test('Candidate applies to job, HR updates pipeline & issues offer, Candidate accepts, Analytics reflects real data', async () => {
    const applyRes = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ job_id: jobId, resume_id: resumeId, notes: 'Excited to join!' });
    expect(applyRes.statusCode).toBe(201);
    applicationId = applyRes.body.application.id;

    const dupApply = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ job_id: jobId });
    expect(dupApply.statusCode).toBe(409);

    const issueOffer = await request(app)
      .patch(`/api/applications/${applicationId}`)
      .set('Authorization', `Bearer ${hrToken}`)
      .send({ stage: 'Offered', offer_status: 'issued' });
    expect(issueOffer.statusCode).toBe(200);
    expect(issueOffer.body.application.offer_status).toBe('issued');

    const acceptOffer = await request(app)
      .patch(`/api/applications/${applicationId}/offer-response`)
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ decision: 'accepted' });
    expect(acceptOffer.statusCode).toBe(200);
    expect(acceptOffer.body.application.offer_status).toBe('accepted');
    expect(acceptOffer.body.application.hired_at).not.toBeNull();

    const candAnalytics = await request(app)
      .get('/api/analytics/hiring')
      .set('Authorization', `Bearer ${candidateToken}`);
    expect(candAnalytics.statusCode).toBe(403);

    const hrAnalytics = await request(app)
      .get(`/api/analytics/hiring?job_id=${jobId}`)
      .set('Authorization', `Bearer ${hrToken}`);
    expect(hrAnalytics.statusCode).toBe(200);
    expect(hrAnalytics.body.summary.total_applications).toBe(1);
    expect(hrAnalytics.body.summary.offer_acceptance_rate).toBe(100);
    expect(hrAnalytics.body.stage_breakdown.Offered).toBe(1);
  });
});
