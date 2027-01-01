# Monthly Challenges — implementation slices
Use “1 of 2 complete” for progress. Badges are the only collectibles. Optional sponsor attribution belongs on the monthly prompt and recap, never on earned pins. Progress and eligibility must work identically without a sponsor.
Local prototype: 12 static pins; passportSummary is a tested pure function, not connected to production. Do not treat client claims as verified activity.


## Before platform work
Run three unsponsored, no-prize monthly cycles manually: prove a feedback exchange, test voluntary return, then try a themed prompt. Start with five willing builders and a staffed reviewer. Track response time, return, remote completion and organizer minutes. Look for 4/10 returning the next month, three distinct feedback pairs completing an exchange, one remote completion and at most 30 organizer minutes per week on average. Extend if under-sampled. Fix the observed bottleneck first.

## After evidence, one release at a time
1. Private progress. Include organizer-verified remote credit from day one; test QR + Build and remote Help + later retest on fixtures. Adapt current member check-ins and eligible Build Log submissions to memberId, stable namespaced actionId, category, status, occurredAt (UTC). Use source time, not review date. Resolve corrections to one current record before projection. Expose only own summary on /api/me and QR confirmation. Show one contextual action when one category remains. No change to lifetime scores or public lists. Check duplicate scans, privacy and Pacific rollover.
2. Feedback. Add an optional specific test request per project; limit to one open ask per project. Signed-in peers submit observation + suggested next step privately. Recipient confirmation or independent organizer review verifies Help; never self-confirm. A distinct later-day revision or retest linked to the original can earn Follow through. No direct messaging. Require an append-only decision history and idempotent writes via forward D1 migration; revocation must re-project the month. Test permissions, reporting, removal and abuse cases.
3. Opt-in recap. Verify consent withdrawal and avoid exposing private activity. No rewards, notifications, public recognition or remote migration without approval.
4. Keep sponsorship outside the initial build. Require demonstrated themed participation and a shareable example before a one-month manual trial. Defer CRM integration until renewal demand.
