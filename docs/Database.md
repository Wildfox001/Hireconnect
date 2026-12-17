# HireConnect database documentation

The database consists of the 16 tables in `hireconnect _schema.sql` plus the
`hr_invitations` table created by `database/002_hr_invitations.sql`.
`database/003_auth_integrity.sql` adds indexes and trigger-based integrity
rules; it does not create tables or change existing data.

## Tables and relationships

| Table | Purpose | Primary key | Important foreign keys and constraints |
|---|---|---|---|
| `roles` | Application roles: `admin`, `hr`, `candidate` | `id` | Unique `role_name` |
| `users` | Authenticated accounts | `id` | `role_id → roles`, optional `company_id → companies`, unique `email`; role/company trigger requires HR company membership and prevents Admin/Candidate company membership |
| `companies` | Employer companies | `id` | Referenced by users, jobs, offer templates and HR invitations |
| `candidate_profiles` | Candidate-specific profile data | `id` | Unique `user_id → users`; trigger requires the user to have the Candidate role |
| `jobs` | Company job postings | `id` | `company_id → companies`, `created_by → users` |
| `resumes` | Candidate resume records | `id` | `candidate_profile_id → candidate_profiles` |
| `applications` | Candidate applications | `id` | Candidate profile, job and matching resume composite relationship; unique candidate/job pair |
| `application_status_history` | Application status audit history | `id` | Application and optional user who changed it |
| `interviews` | Interview schedules | `id` | `application_id → applications` |
| `interview_participants` | Interview participants | `id` | Interview and user; unique interview/user pair |
| `interview_feedback` | Participant feedback | `id` | Composite interview/participant relationship; rating check from 1 to 5 |
| `interview_schedule_history` | Interview schedule audit history | `id` | Interview and optional changing user |
| `notifications` | Application notifications | `id` | Recipient user and optional application |
| `offer_templates` | Global or company offer templates | `id` | Optional company; creator and approver users |
| `offers` | Offers issued for applications | `id` | Unique application, optional template, creator and approver users |
| `onboarding_tasks` | Tasks associated with offers | `id` | Offer and optional assigned user |
| `hr_invitations` | Single-use HR onboarding invitations | `id` | `company_id → companies`, `invited_by → users`; unique token hash; pending-email uniqueness; Admin-inviter trigger |

## Authentication integrity rules

- User email uniqueness is enforced by the existing `users_email_key` constraint
  and the case-insensitive `users_email_lower_key` index.
- HR users must have a company; Admin and Candidate users must not have one.
- Candidate profiles can only belong to Candidate users.
- HR invitations must be created by Admin users and must reference an existing
  company.
- Only one pending HR invitation can exist for a normalized email address.
- Invitation tokens are never stored in raw form; only their SHA-256 hashes are
  stored in `token_hash`.

## Indexes

The base schema indexes foreign keys and common lookup fields. Authentication
and invitation migrations additionally provide indexes for normalized user
emails, pending invitation emails, invitation email/company/status, and the
nullable approval/creator foreign keys used by offer records.

## Migration order

Apply migrations in this order after the base schema:

1. `docs/hireconnect _schema.sql`
2. `database/002_hr_invitations.sql`
3. `database/003_auth_integrity.sql`

Run migrations with a PostgreSQL migration tool or an audited SQL session. Do
not run them against production without a backup and a review of existing
duplicate emails or pending invitations. Migration 003 is idempotent for its
indexes, functions and triggers, but migrations should still be tracked by the
team’s normal deployment process.

Existing foreign keys use PostgreSQL `NO ACTION` unless explicitly stated.
HR invitation company and inviter references use `ON DELETE RESTRICT` to
preserve invitation auditability.
