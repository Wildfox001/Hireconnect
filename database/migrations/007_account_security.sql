ALTER TABLE users ADD COLUMN session_version integer NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN deleted_at timestamptz;
