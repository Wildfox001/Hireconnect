# HireConnect integration status

## Project overview

HireConnect is an Applicant Tracking System using React, Node.js, Express and
PostgreSQL. This integration combines the candidate portal, HR dashboard,
admin workflows, authentication, resume management, analytics, interviews and
offers on one API-backed application.

## Integrated features

- Candidate registration/login, profile, job browsing, applications, resume
  upload and offer response.
- HR company-scoped jobs, candidate pipeline, resume access, analytics,
  interviews and offer management.
- Admin company/user management and secure HR invitation workflow.
- PostgreSQL migrations, foreign keys, role checks and company-level access
  controls.

## Setup

Configure `backend/.env` using `backend/.env.example`, create an empty
PostgreSQL database, then run `npm run db:migrate` from `backend`. Create the
initial admin with `npm run db:create-admin`. Install dependencies in
`backend` and `frontend`, start the backend with `npm run dev`, and start the
frontend with `npm run dev` from its directory. See [Database.md](Database.md)
and the root README for details.

## Verification and remaining work

The frontend production build and backend JavaScript syntax checks passed
during integration. Database migrations and end-to-end flows still need to be
run against a real PostgreSQL instance. Automated tests are not configured, so
this report does not claim database or integration tests passed.

The integration is on `integration/full-project` and is available for review
in draft PR #7. It has not been merged into `main`.
