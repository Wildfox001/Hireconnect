
-- ==========================================
-- HIRECONNECT: HR INVITATION TABLE
-- ==========================================

CREATE TABLE IF NOT EXISTS hr_invitations (
    id BIGSERIAL PRIMARY KEY,

    company_id BIGINT NOT NULL
        REFERENCES companies(id) ON DELETE RESTRICT,

    invited_email VARCHAR(255) NOT NULL,

    invited_by BIGINT NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    token_hash CHAR(64) NOT NULL UNIQUE,

    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending',
            'accepted',
            'revoked',
            'expired'
        )),

    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,

    accepted_at TIMESTAMP WITH TIME ZONE,

    revoked_at TIMESTAMP WITH TIME ZONE,

    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        NOT NULL
);

-- Indexes for faster invitation searches

CREATE INDEX IF NOT EXISTS idx_hr_invitation_email
ON hr_invitations (LOWER(invited_email));

CREATE INDEX IF NOT EXISTS idx_hr_invitation_company
ON hr_invitations (company_id);

CREATE INDEX IF NOT EXISTS idx_hr_invitation_status
ON hr_invitations (status);
