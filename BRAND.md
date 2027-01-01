# Hack the Valley — Brand & Design Guidelines

> **Status:** Canonical design reference for `hackthevalley.org` and all community surfaces.
> **Audience:** Students and working builders in Bakersfield & Kern County, equally.
> **Core Goal:** Get people showing up to events regularly (Hack Hours, Demo Hours, annual hackathon) and sharing what they build on the public Build Log.

---

## 1. Brand Foundation & Energy

**Direction: Calm & Civic.**
Hack the Valley is not a startup landing page and not a one-day conference flyer. It is Bakersfield's permanent civic build room — clean, timeless, understated, and built to feel like a real local institution for the next 20 years.

### Core Principles
1. **Rhythm over hype:** The next upcoming table (e.g. Saturday Hack Hours) is always the heartbeat of the home page.
2. **Equal welcome:** Never sound exclusive to CS majors or senior engineers. Copy should feel welcoming to someone opening an editor for the first time and respectable to a staff engineer showing up after work.
3. **Proof over promises:** Real room photography, real project screenshots, and real builders (first name + last initial) do the talking.
4. **Civic restraint:** High whitespace, crisp 1px borders, calm typography, and zero promotional noise.

---

## 2. Logo & Visual Marks

### Primary Mark (`<Λ>`)
Code brackets framing the Valley peak. Uses CSS custom properties so it adapts cleanly between Light and Dark modes:

```html
<svg width="34" height="24" viewBox="0 0 36 24" fill="none" aria-hidden="true">
  <path stroke="var(--logo-bracket)" d="M9 4L3 12L9 20" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
  <path stroke="var(--logo-bracket)" d="M27 4L33 12L27 20" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
  <path stroke="var(--logo-peak)" d="M12.5 19L18 6L23.5 19" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
```

### Header Lockup
- Title: `Hack the Valley` (`Inter` 700, `16px`, `-0.02em`)
- Subtitle: `BAKERSFIELD · KERN COUNTY` (`JetBrains Mono` 400, `10px`, `0.08em` tracking, uppercase, `--muted`)

### Civic Merit Badges (Community Profiles)
Keep badges geometric, minimal, and enamel-pin style — never cartoonish or gamified:
- **Attendance (`Hack Hours Regular`)**: Circle badge in `--sage` on `--sage-wash`
- **Shipped Build (`Project Shipper`)**: Rounded square code badge in `--civic` on `--civic-wash`
- **Award (`HTV Prize Winner` / `Overall Winner`)**: Hexagon peak badge in `--civic` on `--civic-wash`

---

## 3. Color System (Light & Dark Mode)

All colors live in `tokens.css`. Never hardcode hex values in components; always reference the CSS custom properties.

### Light Mode (Default — Porcelain & Civic Blue)
| Token | Hex | Role |
|---|---|---|
| `--bg` | `#FFFFFF` | Primary page canvas |
| `--paper` | `#F6F8FB` | Subtle surfaces, badge pills, form boxes |
| `--surface` | `#FFFFFF` | Cards & interactive containers |
| `--ink` | `#141D2B` | Primary headings and body text |
| `--ink-2` | `#2E3A4D` | Secondary body copy |
| `--muted` | `#586579` | Captions, metadata, secondary labels |
| `--rule` | `#E2E6EE` | 1px hairline borders & section dividers |
| `--rule-strong` | `#C9D2E0` | Input borders & outlined buttons |
| `--civic` | `#284E86` | Primary brand accent (links, active tabs, callout border, buttons) |
| `--civic-hover` | `#1E3D6B` | Primary button hover |
| `--civic-wash` | `#EEF3FA` | Next-event callout background, award tags |
| `--sage` | `#25644C` | Open registration status, confirmations |
| `--sage-wash` | `#EAF4F0` | Open status pill background |

### Dark Mode (`[data-theme="dark"]` — Calm & Civic Night)
Persist choice in `localStorage` (`htv_theme`) and expose a keyboard-accessible sun/moon switch labeled `Dark mode` in the header.
| Token | Hex | Role |
|---|---|---|
| `--bg` | `#0D131E` | Deep architectural slate canvas |
| `--paper` | `#141C2B` | Subtle surfaces & panels |
| `--surface` | `#121A28` | Cards |
| `--ink` | `#EDF2FA` | Primary text |
| `--ink-2` | `#C8D3E4` | Secondary body copy |
| `--muted` | `#8B9BB2` | Metadata & captions |
| `--rule` | `#222E42` | Hairline borders |
| `--civic` | `#6C98E0` | Links, active indicators, badges (button fill: `#3662A8`) |
| `--civic-wash` | `#162236` | Event callout & selected rows |
| `--sage` | `#58B894` | Open status & confirmation text |

---

## 4. Typography

- **Display / Page & Section Headings:** `Source Serif 4` (weights `600`, `700`), `-0.025em` tracking, `1.08–1.15` line-height.
- **UI & Body:** `Inter` (weights `400`, `500`, `600`, `700`), `15px–17.5px` body, `1.58` line-height.
- **Metadata / Kickers / Points / Schedules:** `JetBrains Mono` (weights `400`, `500`), `11px–12.5px`, uppercase for kickers (`0.08em` tracking).

---

## 5. Layout, Navigation & Core Pages

- **Container width:** `max-width: 980px`, `24px` horizontal padding.
- **Header navigation:** Single sticky bar (`Home`, `Events`, `Projects`, `Community`, `Share a build`, `Dark mode` toggle). Active page gets a `2px` `--civic` bottom underline — no pill buttons in the nav.
- **Multi-page architecture:**
  1. **Home (`/`)**: Civic headline, prominent inline email signup (optional details collapsed), live next-event callout bar (with attendee avatars, seat count, and `Save a seat`), candid room photo mosaic, visual Build Log preview (4 recent builds), Regulars preview, and Field Notes / Stories.
  2. **Events (`/events`)**: Featured upcoming session with structured agenda (`9:00 / 9:15 / 10:45`), inline RSVP form + seat bar + `.ics` calendar download, year-round gathering formats (Demo Hours, annual hackathon), and past event recap with room gallery.
  3. **Projects (`/projects`)**: Visual 2-column Public Build Log with track filters, search, `Nice build` cheer button, slide-over project detail drawer, and `Share what you built (+5 pts)` modal with screenshot upload.
  4. **Community & Profile (`/leaderboard` & `/me`)**: Interactive **builder profile** with Monthly Challenges and permanent badges, showing optional profile photo, shipped projects with thumbnails, clickable builder directory, and transparent scoring (`+2` Hack Hours, `+3` Hackathon, `+5` Project, `+10` Prize, `+20` Overall Winner).

---

## 6. Photography, Project Visuals & Avatars

- **Room Photography:** Always use real, candid photos from Bakersfield events (no stock photography, no dark/colored tint overlays, no floating badges over photos). Pair hero photos with a plain, factual caption underneath.
- **Project Cards:** Every project card leads with a `16:9.4` visual container:
  - Prefer real uploaded project screenshots (`hero_media`).
  - When a project has no screenshot yet, render a clean, structured miniature UI preview card (track label + title/status) rather than an empty grey box.
  - Always include an optional screenshot upload field in project submission forms.
- **Profile Avatars:** Support optional user-uploaded profile photos while keeping privacy rules intact (first name + last initial only, no private contact info exposed).

---

## 7. Voice & Tone

- **Specific over lofty:** Name the venue (`Panera, 10900 Stockdale Hwy`), the real numbers (`33 people, 16 projects`), and the exact time (`9:00–11:00 AM`).
- **Low-ego & welcoming:** *"Free, any level — bring a laptop."* / *"Half-finished prototypes count."* / *"The leaderboard is community signal, not a ranking of human worth. Obviously."*

---

## 8. Hard Guardrails (Do Not Do)

- **No arrow icons (`→`, `↗`, `↘`, `←`)** in buttons, links, or navigation. Write clear, direct labels instead (`Save a seat`, `Inspect build`, `View build`).
- **No harsh electric/neon colors** (avoid `#1A4BFF`, cyan gradients, neon purple, or heavy orange primaries).
- **No announcement ticker bars** above the header.
- **No startup-bro clichés** ("Empowering the next generation of innovators", "Level up your synergy").
- **No gimmicky regional themes** (no fruit crate labels, highway signs, or retro costumes).

### File selection
Use the shared `.civic-files` pattern in the project form, or a hidden input controlled by an accessible custom picker with preview. Never expose browser-default file controls. Keep file type, camera, required and multiple-selection attributes on the real input. Verify keyboard focus, long filenames and reset in both themes.
