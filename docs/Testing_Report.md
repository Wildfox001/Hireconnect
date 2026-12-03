# HireConnect Phase 3 – Database and Authentication Testing

## Scope

Testing covered only the Database and Authentication responsibilities:
registration, login, password hashing, JWT validation, role authorization, HR
invitations, company isolation and PostgreSQL integrity.

## Results

| Phase | Area | Result |
|---:|---|---|
| 1 | Backend and PostgreSQL connection | PASSED |
| 2 | Candidate registration | PASSED |
| 3 | Duplicate email rejection | PASSED (`409`) |
| 4 | Invalid email rejection | PASSED (`400`) |
| 5 | Weak password rejection | PASSED (`400`) |
| 6 | Bcrypt password storage | PASSED |
| 7 | Incorrect password rejection | PASSED (`401`) |
| 8 | Admin authentication | PARTIAL: protected authorization passed; original interactive password unavailable |
| 9 | HR invitation creation and acceptance | PASSED (`201`) |
| 10 | Admin, HR and Candidate authorization | PASSED (`200`, `403`, `401`) |
| 11 | JWT validation | PASSED |
| 12 | HR company isolation | PASSED |
| 13 | Database constraints and relationships | PASSED |
| 14 | Final security review | PASSED |

## Verified security behavior

- Passwords are hashed with bcrypt and are not stored in plaintext.
- Password validation respects bcrypt’s 72-byte limit.
- Missing, malformed, invalid-signature, expired, invalid-subject and
  nonexistent-user JWTs are rejected.
- User role and company data are loaded from PostgreSQL rather than trusted
  from client-supplied JWT claims or headers.
- HR jobs are filtered by the authenticated user’s database company.
- HR invitations use random tokens, store only token hashes, expire and cannot
  be accepted twice.
- Admin, HR and Candidate role restrictions were verified.

## Database verification

- 17 public tables were verified: 16 base tables plus `hr_invitations`.
- 17 primary-key tables and 30 foreign keys were verified.
- Unique email, pending-invitation uniqueness, role/company triggers and
  candidate-profile/invitation integrity were verified.
- No duplicate or orphaned relevant records were found.
- Constraint tests were executed inside transactions and rolled back.

## Fixes discovered during testing

`backend/src/middleware/authMiddleware.js` previously allowed a signed JWT
with a non-numeric subject to reach PostgreSQL, producing HTTP 500. Subject
validation was added so malformed subjects return HTTP 401.

The development-only `backend/src/seed/createTestHR.js` file was removed because
it contained hardcoded test credentials.

## Limitations

The original Admin password was entered interactively and is not recoverable
from the bcrypt hash, so the real password-based Admin login was not executed.
Protected Admin authorization was independently verified with a short-lived
local test token. Frontend and unrelated team modules were not tested.
