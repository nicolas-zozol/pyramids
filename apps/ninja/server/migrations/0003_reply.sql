CREATE TABLE site (
  id text PRIMARY KEY,
  name text NOT NULL,
  profile text NOT NULL,
  sitemap_url text NOT NULL,
  utm_campaign text NOT NULL
);

CREATE TABLE place (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  key text NOT NULL UNIQUE,
  platform text NOT NULL DEFAULT 'forum',
  rules jsonb,
  rules_read_at timestamptz,
  messages integer NOT NULL DEFAULT 0 CHECK (messages >= 0),
  messages_with_link integer NOT NULL DEFAULT 0 CHECK (messages_with_link >= 0),
  last_message_at timestamptz,
  CHECK (messages_with_link <= messages)
);

CREATE TABLE task (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  type text NOT NULL DEFAULT 'reply',
  thread_url text NOT NULL,
  thread_key text,
  site_id text NOT NULL REFERENCES site (id),
  place_id integer NOT NULL REFERENCES place (id),
  state text NOT NULL DEFAULT 'open' CHECK (state IN ('open', 'published', 'skipped')),
  skip_reason text,
  snoozed_until timestamptz,
  link_allowed_before boolean,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX task_reply_thread_key ON task (thread_key)
  WHERE type = 'reply' AND state <> 'skipped';
CREATE INDEX task_state_created ON task (state, created_at, id);

ALTER TABLE action
  ALTER COLUMN url DROP NOT NULL,
  ADD COLUMN task_id integer REFERENCES task (id),
  ADD COLUMN reason text,
  ADD CONSTRAINT action_id_task_id UNIQUE (id, task_id);

DELETE FROM action_result;

ALTER TABLE action_result
  ADD COLUMN task_id integer NOT NULL REFERENCES task (id),
  ADD COLUMN copied_at timestamptz,
  ADD CONSTRAINT action_result_action_of_task
    FOREIGN KEY (action_id, task_id) REFERENCES action (id, task_id);

CREATE INDEX action_result_task_id ON action_result (task_id, id);

CREATE TABLE style_example (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  platform text NOT NULL,
  text text NOT NULL,
  task_id integer NOT NULL UNIQUE REFERENCES task (id),
  created_at timestamptz NOT NULL DEFAULT now()
);
