# Hack the Valley · Calm & Civic review

Local branch design/calm-civic, based on 5b7887c. No production access required.
The supplied BRAND.md describes the design target, not a list of live capabilities.
Shared files: public/brand/tokens.css, civic.css, theme.js, media.js and home.js.
Run npm ci and npm run build:css after editing utility classes. The generated layout.css
replaces the runtime Tailwind CDN. Fontsource Latin WOFF2 subsets and licenses are local.

## Browser coverage

Chromium, 1280×850 light and 390×850 dark for the main inventory, reduced motion,
plus separate anonymous checks. Local Wrangler, 38 migrations, local account granted
the documented development role. No real participant, sponsor, credential or email data.
Screenshots show the initial viewport; navigation checks do not certify every form submission.
The first pass exposed low contrast in old admin panels, blog prose and dashboard links,
a cramped planning refresh button and a tinted recap image. Corrected and rechecked.
Axe color-contrast and a 200% root text-size document-width probe supplement visual review;
neither is a full accessibility audit.

| Route | Observed locally | Limits / release check |
| --- | --- | --- |
| / | Empty schedule fallback; synthetic open gathering changes CTA to Save a seat; followed to event. Theme switched by keyboard and survived reload. | Mailing list and helper forms retained, external sends not exercised. |
| /events/ | No upcoming dates, then fixture shows inline signed-in RSVP and missing safety information prompt. Index URL stays put. | Verify capacity, full and registered states on staging. |
| /events/hack-the-valley-2026/ | Archive, photo, project and feedback paths retained. | No survey response or file upload. |
| /events/:slug | Actual renderer with local open fixture, safety and signup UI, added missing signup fragment destination. | Not a production event or live RSVP. |
| /projects/ | Search to zero and reset; award filter; keyboard-opened Decode It; two supplied images loaded for matching fixture slugs. | Preserve direct project URLs; no new reaction backend. |
| /projects/:event/:slug/ | Worker detail rendered seeded Decode It and award, return link present. | No external repository or demo launches. |
| /leaderboard/ | Empty list and two synthetic builders; selected second with Enter, passport updated. | No invented activity or uploaded avatars. |
| /login/ | Anonymous request and code forms; local development code sign-in verified, signed-in redirect to dashboard. | Not real email delivery. |
| /dashboard/ | Role-based destination cards shown for local user. | Other role permutations not browser-tested. |
| /me/ | Anonymous redirect; signed-in profile, badges and logout controls present. | Personal details not changed. |
| /me/projects/ | Local add-project form and empty project list. | No R2 upload or final submission. |
| /submit | Legacy path resolves to /me/projects/. | Redirect only. |
| /blog/ | Story index and participant links rendered. | No content changes. |
| /blog/every-blink-was-a-click/ | Article heading, byline and prose rendered. | Initial viewport only. |
| /blog/project-spotlight-continuum/ | Article and product image rendered. | External links not exercised. |
| /blog/project-spotlight-newgen-inspection-scheduler/ | Long title wraps, image visible on desktop. | Initial viewport only. |
| /blog/welcome-to-the-hack-the-valley-blog/ | Article, links and list rendered. | No email signup. |
| /blog/:slug/ | Generated HTML from real renderer with synthetic post; headline, article and CTA visible. | Not a published DB post. |
| /organizer | Operations shell, no assigned event, event selectors visible. | No check-in, walk-in or event change. |
| /shared-logins/ | Empty local vault screen. | No secrets created, accessed or revealed. |
| /admin | Signed-out entry and signed-in console. Switched Dashboard, Live ops, Events, People, Resources, Email, Blog and Access on both widths. | No grants, publication, messages, exports or roster edits. |
| /admin-events | Redirects to /admin. | Redirect only. |
| /admin/planning/ | Empty event series and draft controls rendered. | No timeline changes. |
| /admin/budgets/ | No eligible event, disabled start control and empty budget state. | No amounts changed. |
| /admin-sponsorships | Switched Outreach, Contacts bank, Sponsorships and Preview inbox. | No campaign, payments or outreach. |
| /admin-sponsorship-packet | Empty campaign and return action rendered. | Populated packet and print output unverified. |
| /admin-submissions | Token prompt and review filters rendered. | No production token, hide or restore operation. |

## Release decision

Hold release. One unchanged source assertion in tests/hack-hours-cockpit.test.mjs:1507
expects an arrow after “View project”. BRAND.md §8 prohibits it. The link was exercised
with the keyboard. Recommend changing that assertion to test the label and destination
with owner approval. Do not deploy from this review branch.

Preserved the existing signed-in workspace, uploads and separate project details rather
than replacing them with a demonstration modal/drawer. Showcase-only social counts,
public attendee lists, cheer actions, photo uploads for avatars and calendar downloads
were not added. No placeholder identities, dates or seat counts ship as live data.

## Community and door check-in

- In Organizer or Admin check-in select an open dated session, then Show check-in QR. Display it in the room. Codes are reusable for the same instance, not proof of location; anyone sent the link during the window could use it. Close the date to stop scans. Opens 30 minutes before start and ends at the scheduled end. Manual check-in remains available.
- Local Worker with synthetic member: Chromium 390 and 1280 px organizer QR decoded from screenshots with jsQR. Verified signed-out return path (not actual email delivery), fifth visit, repeat scan, profile milestone dates, portrait preview/upload/removal, and static blog index. Checked the two admin post cover assets separately; no production writes or physical phone scan.
- Migration 0039 derives attendance milestones retroactively from distinct dated check-ins. Never infer attendance from registration, project membership or mailing lists. Public leaderboard eligibility remains unchanged. Public portraits are optional, with a fresh URL on replacement.
- New post covers default to a room photo; set a specific slug in functions/_shared/covers.js and include a matching image in file-based article HTML.

- Check-in polish: local Chromium 390/1280, light and dark, milestone vs repeat. Profile controls 320/390/1280: keyboard picker, preview, cancel, save, reload, remove.

## Private attendee photo review
Local Chromium at 320, 390 and 1150 px: event selector, check-in spacing (20px), collapsed management controls, light/dark review and attendee preview. Test accounts on local D1/R2: submit from profile, verify private preview requires authentication, public key 404 before approval, 200 after approval, 404 after unpublishing or decline. Tested rapid date changes and scoped reviewer permissions. No production writes. Decline hides a submission; it does not erase stored media.

## File pickers
Chromium: /me/projects/ at 390 and 1280 px, light/dark, keyboard and multiple selection. Six actual picker snippets mounted together at 320 px for long-name wrapping and reset checks. Admin workflows and phone camera not tested end to end.

### Homepage community and stories
Local Chromium, public feed snapshots: 320/1280 light and 390 dark; checked badge wrapping, initials, fixture image loading, keyboard order and section overflow at 200% text. No real profile photos in current top five; portrait framing not verified across people.

Next gathering: local Chromium open/empty fixtures, 320–1280px, dark/light, reduced motion, Enter focuses helper heading, 200% text overflow checked. No form submission.

### Passport pins
Local Chromium asset sheet: 970px light and 390px dark, 96px and 20px samples. Keep text labels at small sizes: award silhouettes are deliberately related. Removed HTML masks on profile and leaderboard. Signed-in integration, zoom and real-device checks outstanding.

### Achievement collection
Local Chromium fixtures at 320/390/1280, light and dark: profile 0/1/2/3/4/5/10 visits, duplicate rows, keyboard disclosure, 200% text (badge section width), QR milestone and repeat suppression with reduced motion. Not a live scan, full auth, production data or physical device check. Scoring explanation changed, not score arithmetic.

### January 2027 · Grapevine pilot
Local Worker + D1 0040: / and /challenges/grapevine/ desktop light and mobile dark; CSV 25 rows. Local OTP accounts, keyboard start, solo and team submissions, request, invitation, member note isolation, roster readback, review via ?review (global admin; ordinary participant 403). Team page at 320/390/1280 and 200% root text, reduced motion. Chromium only; not production or physical devices.
One pilot round per D1 document (1.5 MB safety cap), optimistic revision guard, manual refresh. No automatic judging, messaging, awards or gallery. Leads should check rosters before submission; withdraw before membership changes. Apply migration before release with explicit authorization.

### January · Build Log and archive revision
Migration 0041 after 0040. Local Chromium + D1: /challenges/, /challenges/2027/01/, submit, review, gallery and public permalink. Pilot admin review: /challenges/2027/01/review/. Verified saved cover decodes after reload, request changes, resubmit, unanimous opt-in, separate admin publish, Build Log and teammate profile links, and revoke (direct cover 404). Synthetic closed month retained its brief and gallery; current-revision join failed 403. 390 dark, desktop light, 320–1280 text-size overflow checks on team page. No physical device or production check. One round document per month, private drafts, immutable submission snapshot linked by project ID. External artifact contents can still change. No new theme. New rounds need a round row and metadata; no organizer editor yet.

January brief: checked CSV baseline and HTV-06 example, keyboard details, solo form, 320/390/960 in Chromium including dark and 200% text.

### January 2027 · The Recall
Local Worker + D1 0042: / and /challenges/ title checks, /challenges/2027/01/ Chromium 960 light, 390 dark, 320 overflow, reduced motion, keyboard disclosure and 200% root text. All three browser downloads matched fixtures. Local OTP solo form inspected. No production or physical-device checks.
