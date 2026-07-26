# Personal Ledger — Build Spec

A personal finance tracker, single user, built for a freelancer managing irregular
income. Originally prototyped as a single HTML file in a chat session; this doc
hands off that prototype for a proper build in Claude Code.

**Starting point:** `index.html` in this same folder is a working prototype with
every feature below implemented, EXCEPT the Supabase auth wiring, which is
partially done (see "What's left to finish" at the bottom — do this part first).
Treat `index.html` as the reference implementation for markup, styling, and
client-side logic. Restructuring it into multiple files (e.g. `styles.css`,
`app.js`, `index.html`) is fine and probably a good idea — just preserve the
behavior described here.

---

## 1. Tech stack

- Plain HTML/CSS/JS. No build step, no framework required (React is fine too if
  you'd rather rebuild it that way — the spec below is framework-agnostic).
- **Supabase**: email/password auth + Postgres for data storage.
- **Vercel**: static hosting.
- PWA: `manifest.json` + icons for "Add to Home Screen" on Chrome (Android) and
  Safari (iOS), already generated (`manifest.json`, `icon-192.png`, `icon-512.png`
  in this folder).

## 2. Auth & security model (important distinction)

Two separate layers — don't conflate them:

1. **Supabase email/password auth** — the real login. Required on every device,
   web and mobile. Use `supabase-js` v2 (`@supabase/supabase-js@2`, loaded via
   CDN or npm). Sign up / log in via `supabase.auth.signUp()` /
   `signInWithPassword()`.
2. **PIN** — a *local, per-device convenience lock* shown after a valid Supabase
   session exists. It is explicitly NOT a security boundary — the UI copy should
   keep saying so (see existing `#pin-setup-note` text in `index.html`). It's a
   4-digit numeric keypad, stored as part of the user's own state blob (see data
   model), so it's set once per account but can be re-entered per device.

Screen order on load: **Auth screen → PIN screen (if set) → App.** If there's no
Supabase session, always land on the Auth screen regardless of PIN state.

Add a **Logout** action in Settings that calls `supabase.auth.signOut()` and
returns to the Auth screen.

## 3. Data model

Single-user-scoped JSONB blob per row — deliberately not normalized into many
tables, to keep the data shape identical to what the working prototype already
manipulates in memory (minimizes rewrite risk):

```sql
create table if not exists app_state (
  user_id uuid references auth.users(id) on delete cascade primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table app_state enable row level security;

create policy "Users can view own data" on app_state
  for select using (auth.uid() = user_id);
create policy "Users can insert own data" on app_state
  for insert with check (auth.uid() = user_id);
create policy "Users can update own data" on app_state
  for update using (auth.uid() = user_id);
```

(Full copy in `supabase-setup.sql` in this folder — run it once in the
Supabase SQL Editor before anything else.)

The JSON shape stored in `data`:

```js
{
  pin: string | null,               // e.g. "4821", or null if PIN disabled
  goals: {
    [goalKey]: {
      label: string,
      current: number,
      // exactly one of the following target shapes:
      target?: number,                          // simple single target
      target3?: number, target6?: number,        // 3-month / 6-month framing
      targetLow?: number, targetHigh?: number,   // range target
    }
  },
  budget: [ { name: string, planned: number } ],
  transactions: [
    {
      id: number,                    // Date.now() at creation
      type: "income" | "expense" | "goal",
      category: string,
      amount: number,
      date: string,                  // "YYYY-MM-DD"
      note: string,
      goalKey?: string                // present when type === "goal"
    }
  ]
}
```

`loadState()` reads this blob for `auth.uid()`; `saveState()` upserts it. Both
are already implemented against Supabase in `index.html` — reuse as-is.

## 4. Design system

Ledger / passbook aesthetic — intentional, don't genericize it.

**Colors**
| Token | Hex | Use |
|---|---|---|
| `--ink` | `#16241F` | Page background, nav bar, dark chrome |
| `--ink-soft` | `#3B4A42` | Secondary dark text (on paper) |
| `--paper` | `#EFE6C9` | Card surface |
| `--paper-2` | `#FBF7E9` | Input backgrounds |
| `--line` | `#C9B98A` | Dashed rule lines (ledger-paper effect) |
| `--brass` | `#A9812B` | Accent: stamps, progress fills, active states |
| `--income` | `#2F6F4E` | Income amounts |
| `--expense` / `--danger` | `#AB4A34` | Expense amounts, destructive actions |
| `--muted` | `#7A7259` | Secondary/muted text |

**Type**
- Display/headings: `Fraunces` (serif, weight 600-700)
- Body/UI: `IBM Plex Sans`
- All numeric amounts: `IBM Plex Mono` with `font-variant-numeric: tabular-nums`

**Signature components** (reuse exactly, don't redesign)
- Cards: `--paper` background, 14px radius, soft shadow, dashed (`--line`)
  dividers between rows instead of solid borders.
- Goal progress badge ("stamp"): circle, 2px dashed `--brass` border, rotated
  ~-9deg, showing "`XX%` / `FUNDED`".
- Hero summary card: `--paper` bg with a left-edge striped "perforation" bar
  (`repeating-linear-gradient` in `--brass`), 2x2 stat grid (Income logged /
  Spent / Sent to goals / Uncommitted), each stat colored by type.
- Bottom nav: flush, full-width, `--ink` background, 5 tabs (Overview, Add,
  Goals, Budget, Trends), brass color on the active tab.
- Header: small mono-uppercase eyebrow label above the page title, plus a
  contextual "+ Add" text-link button (Goals/Budget tabs only) and a
  "Settings" text-link button, both top-right, underlined.

## 5. Screens / features

### Auth (new)
Email + password fields, submit button, toggle link between "Log in" / "Sign
up" modes, inline error message area. If Supabase isn't configured (no
URL/key set), show a setup notice instead of a broken form.

### PIN lock
- First run (per account): set a 4-digit PIN via on-screen numeric keypad
  (dot indicators fill in as digits are entered), then confirm it.
- Later runs: enter PIN to unlock. Wrong PIN shakes/errors and clears input.
- "Use without a PIN" skip option at setup time.
- Settings: Change PIN, Remove PIN.

### Overview
- Hero card: current month name, 4 stats (Income logged, Spent, Sent to
  goals, Uncommitted = income − expense − goal contributions this month),
  recurring fixed obligations total (sum of `budget[].planned`).
- Recent transactions list (newest first, ~8 shown), each row: date,
  category, note, amount (colored by type), delete button.

### Add transaction
- Income/Expense toggle.
- Category `<select>` populated from `budget[].name` (expense) or a fixed
  income list (income), plus a final **"+ Add custom category"** option that
  reveals a free-text input when selected.
- Amount, date (defaults today), optional note, "Log it" submit.
- Two **collapsible** quick-add sections (closed by default, +/− toggle
  header): one-tap chips per recurring bill (prefills category + planned
  amount) and one for income sources.

### Goals
- Dynamically rendered (not hardcoded) — must support add and delete.
- Each card: stamp badge (% funded), sub-label describing the target,
  progress bar, current balance (editable inline + save), "Add contribution"
  (prompts for an amount, appends a `type:"goal"` transaction, bumps
  `current`), delete button.
- Header "+ Add" button (only visible on this tab): prompts for name + target
  amount, creates a new goal with a generated key.
- Support all three target shapes from the data model (single/range/3-6mo).

### Budget
- List of recurring categories: planned vs. actual-this-month (computed live
  from this month's `expense` transactions matching `category === name`),
  colored over/under.
- Delete (−) button per row (confirm before removing).
- Header "+ Add" button: prompts for name + planned amount, appends a row.
- Running total at the bottom.

### Trends
- **Two view modes, toggle between them: Graph and Bars.**
  - **Graph**: hand-rolled SVG line chart (no chart library needed/wanted),
    three lines — Income / Expense / Saved — plotted chronologically
    left-to-right, colored legend, small dots per data point; tapping a dot
    updates a caption line below showing that exact period's figures.
  - **Bars**: original per-period rows, each with three small horizontal
    bars (Income/Expense/Saved) scaled to the period's max value, plus a net
    figure. Newest period first.
- Separate toggle for granularity: Weekly (last 8) / Monthly (last 6) /
  Yearly (last 5).

### Settings (bottom sheet modal)
- Change PIN, Remove PIN.
- **Logout** (new — add this).
- Export CSV of all transactions (Date, Type, Category, Amount, Note) as a
  downloadable file, for opening in Google Sheets.
- Export JSON (full state) / Import JSON (paste to restore) — full backup,
  independent of the Supabase copy.
- Reset all data, with a confirm step.

## 6. PWA / installability

- `manifest.json`, `icon-192.png`, `icon-512.png` already generated in this
  folder — wire up `<link rel="manifest">` and icon `<link>` tags (already
  done in `index.html`'s `<head>`; copy that pattern if you restructure).
- Must be served over HTTPS (Vercel gives you this by default) — required
  for Chrome to offer standalone "Add to Home Screen" rather than a plain
  bookmark.
- `display: "standalone"` in the manifest, ink-green theme/background color
  to match the app.

## 7. Known past bug — avoid regressing it

Any render/populate function that reads `state.*` must only run **after**
`state` has been set to something (loaded data or the default object) —
never before. The very first prototype had an infinite-loading-spinner bug
because a category-populating function ran before the load had resolved and
threw, silently aborting the rest of init. Load/auth-check first, wire up the
UI after.

## 8. What's left to finish (do this first)

The prototype (`index.html`) has these pieces already in place:
- Supabase client init with `SUPABASE_URL` / `SUPABASE_ANON_KEY` placeholder
  constants near the top of the script.
- `loadState()` / `saveState()` already rewritten to read/write the
  `app_state` table scoped to the logged-in user.
- The Auth screen HTML/CSS (`#auth` block) is built, styled to match the
  lock screen.

Still needed:
1. `showAuth()`, `handleAuthSubmit()` (calls `signUp`/`signInWithPassword`
   depending on `authMode`), `afterAuthSuccess()` (calls `loadState()` then
   proceeds to the PIN gate).
2. Wire `#auth-submit` and `#auth-toggle` click handlers.
3. Restructure the `DOMContentLoaded` init: check `supabase.auth.getSession()`
   first — no session (or Supabase not configured) → `showAuth()`; valid
   session → `loadState()` → PIN gate → `enterApp()`.
4. Add the Logout button + handler in Settings.
5. End-to-end test: sign up → (confirm email if that's left on) → log in →
   set PIN → use the app → reload the page and confirm data persisted → log
   out → log back in on a fresh browser profile and confirm the same data
   loads.

## 9. Deployment

1. Create a Supabase project, run `supabase-setup.sql` in its SQL Editor.
2. Project Settings → API → copy the Project URL and anon/public key into
   the two placeholder constants in the script.
3. Push the folder to Vercel (CLI `vercel deploy` or drag-and-drop the
   project folder in the dashboard).
4. Visit the deployed URL on Chrome mobile → menu → "Add to Home Screen" to
   confirm it installs standalone with the correct icon.
