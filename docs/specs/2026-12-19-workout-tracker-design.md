# Workout Tracker — Design (v1: workouts)

## Intent
A personal app to log every gym session and see progress over time. The user is 17, ~51 kg,
one month into lifting, goal = build muscle and gain weight. Later versions add calories/protein
and sleep, so data storage must leave room for those — but v1 is workouts only.

Success: logging a set between sets takes one tap in the usual case, and the user can see each
exercise's weight going up over weeks.

## Goals (v1)
- **Next workout**: app opens on the next session in the rotation Upper A → Lower A → Upper B → Lower B,
  regardless of weekday (busy weeks just continue the rotation).
- **Quick logging**: each exercise shows its sets prefilled with last session's weight × reps;
  user adjusts if needed and ticks the set. Notes "Last time: …" above each exercise.
- **Progression hint**: if last session hit the top of the rep range on every set, suggest
  +2.5 kg (upper isolation / dumbbells: smallest increment available, default 2 kg for DB, 2.5 kg otherwise).
- **Rest timer**: starts when a set is ticked (default 2:00 compounds, 1:30 isolation).
- **History**: per-exercise list of past sessions + chart of top set weight (and estimated 1RM) over time.
- **Bodyweight log**: enter weight, see a chart.
- **Editable program**: swap/add/remove exercises, change sets and rep ranges.
- **Backup**: export all data to a JSON file, import it back.

## Non-goals (v1)
- Nutrition, sleep (later).
- Accounts, cloud sync, multiple users.
- Push notifications.

## Anti-goals
- Logging that's slower than writing in the Notes app.
- Losing the user's history.

## Constraints
- iPhone, used in the gym, possibly with no signal → must work fully offline.
- Installed via Safari "Add to Home Screen" (PWA). iOS can clear website data for sites unused
  for a while; installed home-screen apps are kept, but export/backup still matters.
- iOS pauses background timers → rest timer is computed from a start timestamp, so it's correct
  when the app is reopened. No guaranteed sound/notification when it ends.
- Free hosting.

## Approaches considered
1. **Installable web app (PWA)** — chosen. Free, offline, no App Store, works on iPhone.
2. Native app (React Native) — nicer feel, but needs a $99/yr Apple account to keep it installed.
3. Claude-hosted page — fastest start, harder to grow and own.

## How it gets made (builder's calls, stated to the user)
- React + TypeScript + Vite; `vite-plugin-pwa` for offline + install manifest.
- Data in IndexedDB via Dexie. Tables: `exercises`, `programDays`, `sessions`, `sets`,
  `bodyweight`; later `meals`, `sleep`.
- Charts: a small chart library (e.g. Recharts or uPlot).
- Code on GitHub, hosted on GitHub Pages (user needs a GitHub account).
- Mobile-first, dark theme, large tap targets.
- The program from the conversation is seeded as the default (see below).

## Default program (seed data)
**Upper A**: Barbell bench press 3×6–8 · Chest-supported row 3×8–10 · Seated DB shoulder press 3×8–10 ·
Lat pulldown 3×10–12 · Cable lateral raise 2×12–15 · EZ-bar curl 2×10–12 · Triceps pushdown 2×10–12
**Lower A**: Back squat 3×6–8 · Romanian deadlift 3×8–10 · Lying leg curl 3×10–12 · Leg extension 2×12–15 ·
Standing calf raise 3×10–15 · Cable crunch 2×10–15
**Upper B**: Incline DB press 3×8–10 · Pull-ups (assisted) 3×6–10 · Seated cable row 3×10–12 ·
Machine chest press 2×10–12 · DB lateral raise 3×12–15 · Reverse pec deck 2×12–15 ·
Incline DB curl 2×10–12 · Overhead cable triceps extension 2×10–12
**Lower B**: Leg press 3×10–12 · Seated leg curl 3×10–12 · Leg extension 3×12–15 ·
Seated calf raise 3×12–15 · Hanging knee raise 2–3×max

## Builder's calls (user can override)
- Units: kg only.
- An unfinished session is saved continuously; reopening the app resumes it.
- Skipping a workout in the rotation is allowed (pick a different day manually).
- Bodyweight exercises (pull-ups, knee raises) log reps, with optional added/assisted weight.
- First session of an exercise has no prefill; user types the weight once.

## Left to the builder
Screen layout details, chart styling, exact folder structure, test setup.
