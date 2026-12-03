# HireConnect – Database and Authentication Submission Report

## Project overview

HireConnect is an Applicant Tracking System built with Node.js, Express.js,
PostgreSQL, JWT authentication and bcrypt password hashing.

## Assigned responsibility

This contribution covers PostgreSQL database design and integrity,
registration and login, bcrypt password handling, JWT authentication, Admin/HR/
Candidate authorization, HR invitations and HR company isolation. Frontend and
other team modules are outside this scope.

## Database architecture

The PostgreSQL design contains 16 base tables plus `hr_invitations`. Primary and
foreign keys model users, roles, companies, candidate profiles, jobs,
applications, interviews, offers, notifications and onboarding records.

Authentication-specific integrity includes unique normalized emails, role and
company triggers, candidate-profile ownership checks, Admin-only invitation
creation checks and pending invitation uniqueness. See [Database.md](Database.md)
and [ERD.md](ERD.md).

## Authentication architecture

- Candidates register through `/api/auth/register`.
- All active users authenticate through `/api/auth/login`.
- Passwords are stored only as bcrypt hashes.
- JWTs include a user subject and expire according to `JWT_EXPIRES_IN`.
- Protected requests verify the signature, expiration and numeric subject, then
  load the current user role/status/company from PostgreSQL.
- Admin routes require the Admin role.
- HR routes require an active HR account with a company association.
- Company filtering uses the authenticated database company, not request data.
- HR invitation tokens are random, hashed before storage, time-limited and
  single-use.

## Testing evidence

Phase 3 testing verified registration, duplicate and invalid input rejection,
bcrypt storage, login failures, Admin/HR/Candidate authorization, JWT failure
cases, HR invitation lifecycle, company isolation and database integrity.
See [Testing_Report.md](Testing_Report.md).

## Security review

- `.env` and `node_modules` are ignored by Git.
- `backend/.env.example` contains placeholders only.
- No passwords, hashes, JWT secrets or complete tokens are documented.
- Development authentication test endpoints are absent.
- The hardcoded development HR seed was removed.
- Malformed JWT subjects are rejected with HTTP 401.

## Files for submission

Important database/authentication and documentation files are listed in the
Git handoff rather than staged automatically. No commit or push has been made.

## GitHub status

Current branch: `database-auth`.

The repository baseline currently tracks placeholder files while the backend,
database migrations and documentation appear as untracked contribution files.
The files must be reviewed and staged deliberately by the team before commit.
No automatic staging, commit, branch switch or push was performed.

## Remaining limitations

The original Admin password was entered interactively and was not available to
automated testing, so the real password-based Admin login was not executed.
Protected Admin authorization was independently verified with a short-lived
local test token. Frontend and unrelated team modules were not tested.

## Project diary / viva summary

Implemented and verified a PostgreSQL-backed authentication system with bcrypt
password hashing, JWT verification, role-based Admin/HR/Candidate access,
company-scoped HR data, secure single-use HR invitations and database-level
integrity rules. Phase 3 testing passed for all executable database and
authentication cases; one Admin password-login test remains limited by the
unavailable interactive credential.
