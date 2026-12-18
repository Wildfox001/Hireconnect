-- Fields required by the candidate, HR, and analytics workflows.
ALTER TABLE public.jobs
  ADD COLUMN IF NOT EXISTS department VARCHAR(100) NOT NULL DEFAULT 'General';

ALTER TABLE public.applications
  ALTER COLUMN resume_id DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS notes TEXT,
  ADD COLUMN IF NOT EXISTS hired_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS offer_status VARCHAR(20) NOT NULL DEFAULT 'none'
    CHECK (offer_status IN ('none', 'draft', 'issued', 'accepted', 'declined'));

INSERT INTO public.roles (role_name, description)
VALUES
  ('admin', 'Platform administrator'),
  ('hr', 'Company hiring team member'),
  ('candidate', 'Job applicant')
ON CONFLICT (role_name) DO NOTHING;
