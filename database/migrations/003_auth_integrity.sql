-- HireConnect authentication invariants.
-- Apply after the base schema and 002_hr_invitations.sql.

-- Application code normalizes email, while this index also protects direct SQL
-- writes and future services from case-variant duplicate accounts.
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_key
ON users (LOWER(email));

-- Keep at most one live invitation for an email. The application revokes the
-- previous invitation first; this index also protects concurrent writers.
CREATE UNIQUE INDEX IF NOT EXISTS hr_invitations_pending_email_key
ON hr_invitations (LOWER(invited_email))
WHERE status = 'pending';

-- Supporting indexes for nullable foreign keys used in joins and lookups.
CREATE INDEX IF NOT EXISTS interview_participants_user_id_idx
ON interview_participants (user_id);

CREATE INDEX IF NOT EXISTS offer_templates_approved_by_idx
ON offer_templates (approved_by);

CREATE INDEX IF NOT EXISTS offer_templates_created_by_idx
ON offer_templates (created_by);

CREATE INDEX IF NOT EXISTS offers_approved_by_idx
ON offers (approved_by);

CREATE INDEX IF NOT EXISTS offers_created_by_idx
ON offers (created_by);

CREATE OR REPLACE FUNCTION enforce_user_role_company()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    role_name_value VARCHAR(30);
BEGIN
    SELECT role_name
      INTO role_name_value
      FROM roles
     WHERE id = NEW.role_id;

    IF role_name_value IS NULL THEN
        RAISE EXCEPTION 'User role does not exist';
    END IF;

    IF role_name_value = 'hr' AND NEW.company_id IS NULL THEN
        RAISE EXCEPTION 'HR users must belong to a company';
    END IF;

    IF role_name_value IN ('admin', 'candidate') AND NEW.company_id IS NOT NULL THEN
        RAISE EXCEPTION '% users cannot belong to a company', role_name_value;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS users_role_company_integrity ON users;

CREATE TRIGGER users_role_company_integrity
BEFORE INSERT OR UPDATE OF role_id, company_id ON users
FOR EACH ROW
EXECUTE FUNCTION enforce_user_role_company();

CREATE OR REPLACE FUNCTION enforce_candidate_profile_user()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
          FROM users u
          JOIN roles r ON r.id = u.role_id
         WHERE u.id = NEW.user_id
           AND r.role_name = 'candidate'
    ) THEN
        RAISE EXCEPTION 'Candidate profiles must belong to candidate users';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS candidate_profile_user_integrity ON candidate_profiles;

CREATE TRIGGER candidate_profile_user_integrity
BEFORE INSERT OR UPDATE OF user_id ON candidate_profiles
FOR EACH ROW
EXECUTE FUNCTION enforce_candidate_profile_user();

CREATE OR REPLACE FUNCTION enforce_hr_invitation_admin()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
          FROM users u
          JOIN roles r ON r.id = u.role_id
         WHERE u.id = NEW.invited_by
           AND r.role_name = 'admin'
    ) THEN
        RAISE EXCEPTION 'HR invitations must be created by an admin';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS hr_invitation_admin_integrity ON hr_invitations;

CREATE TRIGGER hr_invitation_admin_integrity
BEFORE INSERT OR UPDATE OF invited_by ON hr_invitations
FOR EACH ROW
EXECUTE FUNCTION enforce_hr_invitation_admin();
