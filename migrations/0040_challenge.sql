-- Small pilot: compare-and-swap the complete round so membership, requests
-- and frozen submission rosters change atomically even across workers.
CREATE TABLE challenge_rounds (
  slug TEXT PRIMARY KEY, revision INTEGER NOT NULL DEFAULT 0,
  document TEXT NOT NULL CHECK(json_valid(document))
);
INSERT INTO challenge_rounds(slug,document) VALUES('grapevine-2027','{"people":[],"teams":[]}');
