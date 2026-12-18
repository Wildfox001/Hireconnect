# Integration verification status

## Checks completed

- Frontend production build completed successfully with `npm run build`.
- Backend JavaScript source files passed `node --check` syntax validation.
- Backend dependencies installed; bcrypt module loaded successfully.
- `npm audit --omit=dev` reported no production dependency advisories.
- PostgreSQL 17 migrations 001 through 005 applied successfully to local databases.
- Admin creation, username sign-in for all roles, username changes and duplicate
  rejection passed in the live smoke checks.
- The live smoke script passed against a separate PostgreSQL test database and
  backend. It exercised authentication, HR invitations, role restrictions,
  jobs, applications, resume upload and download, interviews, offers, analytics,
  and cross-company access restrictions.
- Browser checks showed connected admin, HR and candidate screens.

## Checks still required

- Add broader automated coverage for validation, concurrency, failure recovery
  and browser interactions. The smoke script covers the main workflows.

## Running the smoke checks

Use a disposable local PostgreSQL database whose name ends in `_test`. Apply
the migrations and start a backend configured to use that database. In a second
terminal, set the same `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` and
`DB_PASSWORD` values. Set `HIRECONNECT_SMOKE=1` and `SMOKE_BASE_URL` to the local
backend URL, then run `npm run smoke` from `backend`. The script creates test
accounts, companies and uploaded files and leaves them in the disposable database
and upload directory. Start a fresh backend if the authentication rate limit has
been reached.
