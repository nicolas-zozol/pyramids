ALTER TABLE task
  ALTER COLUMN thread_url DROP NOT NULL,
  DROP CONSTRAINT task_state_check,
  ADD CONSTRAINT task_state_check CHECK (state IN ('open', 'published', 'skipped', 'done')),
  ADD CONSTRAINT task_type_check CHECK (type IN ('reply', 'visit')),
  ADD CONSTRAINT task_visit_without_thread CHECK (type = 'reply' OR (thread_url IS NULL AND thread_key IS NULL));

ALTER TABLE action ADD COLUMN thread_id integer;

CREATE TABLE source (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  place_id integer NOT NULL UNIQUE REFERENCES place (id),
  site_id text NOT NULL REFERENCES site (id),
  sections jsonb NOT NULL DEFAULT '[]',
  cadence_days integer NOT NULL DEFAULT 7 CHECK (cadence_days >= 1),
  last_visit_on date,
  last_passed_on date,
  forum_last_message_at timestamptz,
  forum_messages_30d integer CHECK (forum_messages_30d >= 0),
  forum_read_on date
);

CREATE TABLE source_thread (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  source_id integer NOT NULL REFERENCES source (id),
  thread_key text NOT NULL,
  url text NOT NULL,
  title text NOT NULL,
  replies integer NOT NULL CHECK (replies >= 0),
  last_post_at timestamptz NOT NULL,
  state text NOT NULL DEFAULT 'spotted' CHECK (state IN ('spotted', 'added', 'ignored')),
  reply_task_id integer REFERENCES task (id),
  added_by_visit_task_id integer REFERENCES task (id),
  UNIQUE (source_id, thread_key)
);

CREATE TABLE visit (
  task_id integer PRIMARY KEY REFERENCES task (id),
  source_id integer NOT NULL REFERENCES source (id)
);

CREATE INDEX visit_source ON visit (source_id);

CREATE TABLE visit_thread (
  visit_task_id integer NOT NULL REFERENCES visit (task_id),
  source_thread_id integer NOT NULL REFERENCES source_thread (id),
  PRIMARY KEY (visit_task_id, source_thread_id)
);
