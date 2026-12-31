CREATE TABLE door_codes (
  instance_id TEXT PRIMARY KEY REFERENCES event_instances(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE
);
CREATE TABLE member_photos (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE, pixels BLOB NOT NULL
);
-- Rebuild from dated attendance, including the original timestamp of each milestone.
CREATE VIEW attendance_milestones AS
WITH visits AS (
  SELECT user_id,event_instance_id,min(occurred_at) AS stamp
  FROM event_participant_events WHERE event_type='checked_in' AND event_instance_id IS NOT NULL
  GROUP BY user_id,event_instance_id
), numbered AS (
  SELECT *,row_number() OVER(PARTITION BY user_id ORDER BY stamp,event_instance_id) AS n FROM visits
)
SELECT *,CASE n WHEN 1 THEN 'first-attendance' WHEN 2 THEN 'repeat-attendee'
 WHEN 3 THEN 'three-time-attendee' WHEN 5 THEN 'five-visits' WHEN 10 THEN 'ten-visits' END AS slug
FROM numbered WHERE n IN (1,2,3,5,10);
INSERT INTO badges(id,slug,name,description,badge_type,active,created_at,updated_at) VALUES
 ('bdg_five_visits','five-visits','Familiar Face','Checked in at five distinct sessions.','attendance',1,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
 ('bdg_ten_visits','ten-visits','Room Regular','Checked in at ten distinct sessions.','attendance',1,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);
