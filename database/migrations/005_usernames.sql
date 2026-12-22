ALTER TABLE public.users ADD COLUMN username VARCHAR(30);

UPDATE public.users SET username = 'user_' || id::text WHERE username IS NULL;

ALTER TABLE public.users
  ALTER COLUMN username SET NOT NULL,
  ADD CONSTRAINT users_username_format CHECK (username ~ '^[a-z0-9_]{3,30}$'),
  ADD CONSTRAINT users_username_key UNIQUE (username);
