CREATE TABLE monthly_challenges (
  month TEXT PRIMARY KEY,
  round_slug TEXT UNIQUE NOT NULL REFERENCES challenge_rounds(slug),
  title TEXT NOT NULL, industry TEXT NOT NULL, brief TEXT NOT NULL,
  requirements TEXT NOT NULL, dataset TEXT NOT NULL,
  opens TEXT NOT NULL, closes TEXT NOT NULL CHECK(closes>opens)
);
INSERT INTO monthly_challenges VALUES (
 '2027-01','grapevine-2027','The Grapevine Is Closed','Logistics',
 'Snow has shut down I-5 south of Bakersfield. You have 25 trucks and six detour slots. Which loads go first?',
 'Use the fleet CSV. Show a dispatch decision, respect fuel, timing and the six-slot limit, measure the outcome against an alternative and explain a trade-off.',
 '/challenges/grapevine/fleet.csv','2027-01-01T08:00:00.000Z','2027-02-01T08:00:00.000Z'
);
CREATE TABLE challenge_covers (
 id TEXT PRIMARY KEY, round_slug TEXT NOT NULL REFERENCES challenge_rounds(slug),
 team TEXT NOT NULL, image BLOB NOT NULL
);
