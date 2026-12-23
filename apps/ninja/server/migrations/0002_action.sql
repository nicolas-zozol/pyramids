CREATE TABLE action (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  type text NOT NULL,
  url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE action_result (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  action_id integer NOT NULL REFERENCES action (id),
  body jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX action_result_action_id ON action_result (action_id, id);
