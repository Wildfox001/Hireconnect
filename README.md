# HireConnect

HireConnect is a recruitment app with candidate sign-up, job applications, resume uploads, HR job and pipeline tools, hiring analytics, interviews, offers, and an admin workspace. The integrated project uses **PostgreSQL** for every backend module.

## Vercel deployment

See the [Vercel deployment guide](docs/VERCEL-DEPLOYMENT.md) for the two-project setup, hosted PostgreSQL, private resume storage and environment variables.

## User guide

Read the [HireConnect User Guide (PDF)](docs/HireConnect-User-Guide.pdf) for step-by-step instructions for candidates, HR and administrators, including a full practice walkthrough and local setup.

## Account settings

All roles can change their username or password, adjust browser display preferences, sign out, or delete their own account. Password changes invalidate existing sessions. Account deletion requires the current password and the word DELETE. It removes active sign-in access and uploaded resumes while retaining historical recruitment and audit records. The last active admin must create another admin before deleting their account.

## Run locally on Windows

1. Install and start PostgreSQL. Create a database named `hireconnect` in pgAdmin or with `CREATE DATABASE hireconnect;`.
2. Open PowerShell in `backend`, copy `.env.example` to `.env`, and set the PostgreSQL username/password and a fresh random `JWT_SECRET` (at least 32 characters).
3. From `backend`, run:

   ```powershell
   npm.cmd install
   npm.cmd run db:migrate
   npm.cmd run db:create-admin
   npm.cmd start
   ```

   The migration command creates the schema and seeds the `admin`, `hr`, and `candidate` roles. The admin setup command prompts for the first admin account. Add a company and invite HR accounts from the Admin Console.
4. In another PowerShell window, open `frontend` and run:

   ```powershell
   npm.cmd install
   npm.cmd run dev
   ```

5. Open the local Vite URL shown in the terminal. Candidate accounts can register from the sign-in screen. HR accounts must use the one-time invitation link created by an admin.

Each role chooses a username when creating the account. Candidates enter it on
Create Account, HR users enter it when accepting an invitation, and admins enter
it during first admin setup or in the Admin Console's Create admin account form.
Create Account includes a Candidate, HR and Admin role selector. HR users must
enter the email that received their invitation. Admin creation requires an
existing admin to sign in and use Admin Console. Each email can belong to only
one account and role. A pending HR invitation reserves its email for HR setup.
Sign in with a username or email. Existing users can choose a username under
Account Settings after signing in with their email. Expired or used HR links
require a new invitation from an admin.

Resume files are stored under `uploads/resumes` by default. The upload directory is ignored by Git and should be backed up separately if you need to retain files.

The backend listens on `127.0.0.1` by default. Set `HOST=0.0.0.0` when deploying
in a container or another environment that needs external connections.
Authentication rate limiting is disabled in local development. Set
`NODE_ENV=production` for deployment to enforce the authentication limit.
Set `AUTH_RATE_LIMIT_ENABLED=true` to enable it during development as well.

## Branch integration notes

- Candidate job search, applications, and resume storage are API-backed. The earlier candidate branch was a demo with local-only data and fake authentication, so its flows were replaced with the shared PostgreSQL-backed workflows.
- HR analytics, jobs, candidate pipeline, resumes, interviews, and offers use the backend API and authenticated user role.
- The Admin Console reads and updates accounts, creates companies, and creates HR invitations through the admin API; it does not use the former browser-only sample data.
- The latest `interviews-offers` work was adapted to the authenticated PostgreSQL workflows, including rescheduling and downloadable offer letters.
- The separate HR and leader-admin screen branches contained mock UI data. Their operations were connected to the PostgreSQL-backed API rather than importing the demo data into the working screens.

## Useful paths

- `database/migrations/`: ordered PostgreSQL migrations
- `backend/src/`: API routes, role checks, controllers, and PostgreSQL access
- `frontend/src/`: role-aware React application and API client
- `docs/API_Documentations.md`: endpoint descriptions
- `docs/Database.md`: schema relationships and migration notes

The backend includes a live smoke script for a disposable local PostgreSQL test
database. See [Testing_Report.md](docs/Testing_Report.md) for setup and coverage.
