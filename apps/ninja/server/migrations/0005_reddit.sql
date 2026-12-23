CREATE TABLE reddit_account (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  username text NOT NULL,
  age_days integer NOT NULL CHECK (age_days >= 0),
  karma_posts integer NOT NULL,
  karma_comments integer NOT NULL,
  shadowban_checked_at timestamptz,
  shadowban_visible_logged_out boolean,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((shadowban_checked_at IS NULL) = (shadowban_visible_logged_out IS NULL))
);

CREATE TABLE reddit_removal (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  place_id integer NOT NULL REFERENCES place (id),
  removed_on date NOT NULL,
  reason text NOT NULL CHECK (reason <> ''),
  resume_on date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX reddit_removal_place ON reddit_removal (place_id, resume_on);

ALTER TABLE action
  ADD COLUMN place_id integer REFERENCES place (id),
  ADD COLUMN removed_on date,
  ADD COLUMN resume_on date;
