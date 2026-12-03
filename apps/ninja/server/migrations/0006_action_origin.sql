ALTER TABLE action
  ADD COLUMN origin text NOT NULL DEFAULT 'session' CHECK (origin IN ('session', 'api-token'));
