# Deploy HireConnect on Vercel

Deploy two Vercel projects from the same GitHub repository. The backend uses a
hosted PostgreSQL database and a **private** Vercel Blob store for resumes.
The local setup in the README continues to work with filesystem storage.

## Before deploying

1. Create a Vercel account and connect GitHub.
2. Create a hosted PostgreSQL database, for example through Neon in the Vercel
   Marketplace. Copy its connection string. Prefer the provider's pooled
   connection string with TLS enabled.
3. Create a **private** Vercel Blob store and connect it to the backend
   project. Add its `BLOB_READ_WRITE_TOKEN` to the backend environment.
4. Generate a unique random JWT secret of at least 32 characters. Never commit
   database URLs, tokens, passwords or real resumes to Git.

## Backend project

Import the repository in Vercel. Set Root Directory to `backend` and
Framework Preset to Express. The entry point is `src/server.js`. Configure
these environment variables for the intended environment:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Hosted PostgreSQL connection string |
| `JWT_SECRET` | Your random secret |
| `RESUME_STORAGE` | `blob` |
| `BLOB_READ_WRITE_TOKEN` | Token for the private Blob store |
| `FRONTEND_URL` | Exact HTTPS frontend origin, without a trailing slash |
| `NODE_ENV` | `production` for production |

You may deploy the frontend first to learn its URL, then set the backend's
`FRONTEND_URL` and deploy the backend. Redeploy after changing variables.
Use separate databases and Blob stores for preview and production.

## Frontend project

Import the same repository again. Set Root Directory to `frontend` and
Framework Preset to Vite. Set `VITE_API_BASE_URL` to the backend's HTTPS origin,
without a trailing slash. Build command `npm run build` and output directory
`dist` are the Vite defaults. Redeploy after setting the backend URL.

Choose the desired Git branch in the Vercel deployment settings. The current
integration work is on `integration/full-project`. If you want production
deployments from that branch, set it as the project's Production Branch.
Preview deployments need their own environment variables and matching CORS
origin.

## Initialize the database

Run migrations once from a trusted computer with access to the hosted database.
From the repository root in PowerShell, set `DATABASE_URL` to the hosted
connection string for this terminal session, then run

```powershell
cd backend
npm.cmd ci
npm.cmd run db:migrate
npm.cmd run db:create-admin
```

The last command prompts for the first admin. Skip it if an admin already
exists. Remove the session variable afterward with
`Remove-Item Env:DATABASE_URL`. Keep production and preview credentials
separate. Existing local data and resume files do not migrate automatically.

## Verify

1. Open the backend URL followed by `/api/health`. Expect `status: ok` and
   `database: connected`.
2. Open the frontend URL and sign in as admin. Create a company and invite HR.
3. Accept the HR invitation. Confirm the link points to the frontend HTTPS URL.
4. Create a candidate, upload a test resume, apply to a published job, and
   check the HR pipeline and download permissions.
5. Check interview scheduling, offer responses and analytics.

On Vercel, resume uploads are limited to 4 MB to stay below the default
Function request limit. Files are stored privately and downloaded through the
authenticated API. Local development retains its 5 MB limit.

For a public production launch, review security, backup and retention policies.
The built-in rate limiter uses process memory; use a shared rate-limit store
for reliable limits across multiple function instances. Do not use real
candidate data until storage, access and retention have been reviewed.
