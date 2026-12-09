CREATE TABLE waitlist_entry (
  list text NOT NULL,
  email text NOT NULL,
  leave_token text NOT NULL UNIQUE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (list, email)
);

CREATE TABLE waitlist_quarantine (
  id bigserial PRIMARY KEY,
  list text NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  email text,
  website text
);
