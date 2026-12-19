# Workout Tracker v1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An installable, offline iPhone web app to log workouts on a 4-day upper/lower rotation and see progress.

**Architecture:** Single-page React app. Pure domain logic (rotation, prefill, progression, timer) in `src/domain/` with no I/O; persistence in `src/db/` (Dexie over IndexedDB); screens in `src/screens/`. Everything runs on the device; no server.

**Tech Stack:** Vite, React 18, TypeScript, Dexie 4, vite-plugin-pwa, React Router (HashRouter), Recharts, Vitest + @testing-library/react + fake-indexeddb.

**Spec:** `docs/specs/2026-12-19-workout-tracker-design.md`

## Global Constraints

- Works fully offline after first load; installable via Safari "Add to Home Screen".
- Units: kg only. Increments: +2 kg for `dumbbell` equipment, +2.5 kg otherwise.
- Default rest: 120 s for `compound`, 90 s for `isolation`.
- Rotation order: Upper A → Lower A → Upper B → Lower B, independent of weekday.
- Mobile-first, dark theme, tap targets ≥ 44 px.
- Deployed to GitHub Pages under base path `/workout-app/` (HashRouter so deep links work).
- Data must never be silently lost: unfinished sessions persist after every change.

## Review Focus

1. App killed mid-workout (iOS does this often) → reopening resumes the session with every ticked set intact. (Task 4)
2. Weight typed with a comma on a French-locale keyboard ("42,5") → stored as 42.5, not NaN or 42. (Task 3)
3. Exercise swapped in the program after history exists → old history stays viewable; new exercise has no prefill. (Task 4, Task 9)
4. Sets left unticked when finishing → not saved into history and not counted for progression. (Task 3, Task 4)
5. Importing a malformed or wrong-version backup → rejected with a message; existing data untouched. (Task 10)

---

## File Structure

```
src/
  domain/types.ts         shared types
  domain/seed.ts          default exercises + program
  domain/rotation.ts      nextDayId
  domain/sets.ts          prefill, progressionHint, parseWeight, estimate1RM
  domain/timer.ts         restRemaining
  db/db.ts                Dexie schema + seeding
  db/sessions.ts          start/resume/log/finish
  db/history.ts           per-exercise history queries
  db/backup.ts            export/import
  screens/Home.tsx        next workout, resume, pick another day, links
  screens/Workout.tsx     logging screen
  screens/ExerciseHistory.tsx
  screens/Bodyweight.tsx
  screens/ProgramEditor.tsx
  screens/Settings.tsx    backup export/import
  components/RestTimer.tsx
  components/SetRow.tsx
  App.tsx, main.tsx, styles.css
```

## Shared types (`src/domain/types.ts`, created in Task 2)

```ts
export type Equipment = 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'bodyweight';
export type Exercise = { id: string; name: string; kind: 'compound' | 'isolation'; equipment: Equipment; restSec: number };
export type ProgramItem = { exerciseId: string; sets: number; repMin: number; repMax: number | null }; // null = "max reps"
export type DayId = 'upperA' | 'lowerA' | 'upperB' | 'lowerB';
export type ProgramDay = { id: DayId; name: string; order: number; items: ProgramItem[] };
export type Session = { id?: number; dayId: DayId; startedAt: number; finishedAt: number | null };
// weightKg: added load; negative = machine assistance (assisted pull-ups); 0 = bodyweight only
export type SetLog = { id?: number; sessionId: number; exerciseId: string; setIndex: number; weightKg: number; reps: number; done: boolean; doneAt: number | null };
export type BodyweightEntry = { id?: number; date: string /* YYYY-MM-DD */; weightKg: number };
```

---

### Task 1: Project scaffold

**Files:** Create Vite React-TS project in `/home/user/workout-app`, `vite.config.ts`, `src/App.tsx`, `src/App.test.tsx`, `src/test-setup.ts`, `.gitignore`.

- [ ] **Step 1:** `npm create vite@latest . -- --template react-ts`, then `npm i dexie react-router-dom recharts` and `npm i -D vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event fake-indexeddb vite-plugin-pwa`.
- [ ] **Step 2:** `vite.config.ts`: `base: '/workout-app/'`, vitest `environment: 'jsdom'`, `setupFiles: ['src/test-setup.ts']` (imports `@testing-library/jest-dom` and `fake-indexeddb/auto`). Add `"test": "vitest run"` script.
- [ ] **Step 3: Failing test** `App.test.tsx`: renders `<App />`, expects text "Workout" in a heading.
- [ ] **Step 4:** Run `npm test` → FAIL. Replace template `App.tsx` with a `HashRouter` shell and an `<h1>Workout</h1>`; dark `styles.css`. Run → PASS.
- [ ] **Step 5:** `git init`, commit "scaffold app".

### Task 2: Types, seed program, database

**Files:** Create `src/domain/types.ts`, `src/domain/seed.ts`, `src/db/db.ts`; Test `src/db/db.test.ts`.

**Interfaces:**
- Produces: `db` (Dexie) with tables `exercises` (key `id`), `programDays` (key `id`), `sessions` (`++id, dayId, startedAt, finishedAt`), `sets` (`++id, sessionId, exerciseId, [exerciseId+sessionId]`), `bodyweight` (`++id, &date`). `ensureSeeded(): Promise<void>` inserts seed only if `programDays` is empty. `SEED_EXERCISES: Exercise[]`, `SEED_PROGRAM: ProgramDay[]`.

- [ ] **Step 1: Failing tests:** after `ensureSeeded()`, `programDays.count() === 4`; days sorted by `order` have ids `['upperA','lowerA','upperB','lowerB']`; Upper A first item is bench press with `{sets:3, repMin:6, repMax:8}`; Lower B last item is hanging knee raise with `repMax: null`; calling `ensureSeeded()` twice still gives 4 days; every `ProgramItem.exerciseId` exists in `exercises`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Write `seed.ts` with the exact program from the spec's "Default program" section (stable kebab-case ids, e.g. `bench-press`; `restSec` 120 compound / 90 isolation; pull-ups and hanging knee raise `equipment: 'bodyweight'`; knee raise sets 3). Write `db.ts`.
- [ ] **Step 4:** Run → PASS. Commit "data model and seed program".

### Task 3: Pure set logic

**Files:** Create `src/domain/sets.ts`, `src/domain/rotation.ts`, `src/domain/timer.ts`; Test `src/domain/*.test.ts`.

**Interfaces (Produces):**
- `nextDayId(days: ProgramDay[], lastFinishedDayId: DayId | null): DayId` — the day after the last finished one by `order`, wrapping; `null` → lowest order.
- `prefill(item: ProgramItem, lastSets: SetLog[]): { weightKg: number | null; reps: number | null }[]` — length `item.sets`; set i copies last session's done set i, else its last done set, else nulls.
- `progressionHint(item: ProgramItem, ex: Exercise, lastSets: SetLog[]): { suggestKg: number } | null`
- `parseWeight(input: string): number | null`
- `estimate1RM(weightKg: number, reps: number): number` — Epley `w * (1 + reps/30)`, rounded to 0.5.
- `restRemaining(startedAt: number, durationSec: number, now: number): number` — seconds, floored, min 0.

- [ ] **Step 1: Failing tests:**
  - `nextDayId(days, null) === 'upperA'`; `'upperA' → 'lowerA'`; `'lowerB' → 'upperA'`.
  - prefill with last sets 40×8, 40×8, 40×7 → `[{40,8},{40,8},{40,7}]`; with only 2 last sets and 3 required → third copies second; with none → three `{null,null}`; unticked (`done:false`) last sets are ignored.
  - progressionHint: bench (barbell, 6–8), last 40×8 ×3 → `{suggestKg: 42.5}`; 40×8,8,7 → `null`; DB press (dumbbell, 8–10) 20×10 ×3 → `{suggestKg: 22}`; assisted pull-ups −20×10 ×3 → `{suggestKg: -17.5}`; `repMax: null` → `null`; fewer done sets than `item.sets` → `null`.
  - parseWeight: `"42,5"→42.5`, `"42.5"→42.5`, `" 40 "→40`, `"-20"→-20`, `""→null`, `"abc"→null`.
  - estimate1RM(100, 5) → 116.5 (116.67 rounded to nearest 0.5).
  - restRemaining(1000, 120, 1000 + 45_000) → 75; at +200_000 → 0.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS. Commit "domain logic".

### Task 4: Session persistence

**Files:** Create `src/db/sessions.ts`, `src/db/history.ts`; Test `src/db/sessions.test.ts`.

**Interfaces (Produces):**
- `getActiveSession(): Promise<Session | undefined>` (finishedAt null)
- `startSession(dayId: DayId, now?: number): Promise<number>` — throws if one is active.
- `upsertSet(s: Omit<SetLog,'id'>): Promise<void>` — unique on (sessionId, exerciseId, setIndex).
- `finishSession(id: number, now?: number): Promise<void>` — deletes that session's `done:false` sets, sets `finishedAt`. If no done sets remain, deletes the session.
- `discardSession(id: number): Promise<void>`
- `lastFinishedDayId(): Promise<DayId | null>`
- `lastSetsFor(exerciseId: string): Promise<SetLog[]>` — done sets from the most recent finished session containing that exercise, sorted by setIndex.
- `historyFor(exerciseId: string): Promise<{ session: Session; sets: SetLog[] }[]>` — newest first, finished only.

- [ ] **Step 1: Failing tests:** start + upsert 2 sets, then re-open db (`db.close(); await db.open()`) → `getActiveSession()` returns it with both sets (Review Focus 1); upserting same setIndex twice keeps one row with latest values; finish with one unticked set → only done sets remain (RF 4); `lastFinishedDayId()` returns that day; `lastSetsFor` ignores the active session; history of an exercise removed from the program is still returned (RF 3); `startSession` while active throws.
- [ ] **Step 2–4:** FAIL → implement → PASS. Commit "session persistence".

### Task 5: Home + Workout logging screens

**Files:** Create `src/screens/Home.tsx`, `src/screens/Workout.tsx`, `src/components/SetRow.tsx`; Modify `src/App.tsx` (routes `/`, `/workout`, `/history/:exerciseId`, `/bodyweight`, `/program`, `/settings`); Test `src/screens/Workout.test.tsx`.

Behavior: Home shows next day name (`nextDayId`) with **Start**, or **Resume** if a session is active, plus a "Do another day" picker and links to Bodyweight, Program, Settings. Workout lists each program item: name (links to history), target "3 × 6–8", "Last time: 40 × 8, 8, 7", hint "Top of range hit → try 42.5 kg" when `progressionHint` non-null, then one `SetRow` per set (weight input `inputMode="decimal"` parsed with `parseWeight`, reps input `inputMode="numeric"`, tick button). Inputs prefilled via `prefill`; hint value is *not* auto-applied. Every change calls `upsertSet`. **Finish** calls `finishSession` and returns home; **Discard** asks confirm.

- [ ] **Step 1: Failing tests** (seeded fake DB): Home shows "Upper A" + Start on empty DB; after Start, Workout shows "Barbell bench press" and 3 set rows; with a previous finished Upper A of 40×8×3, weight inputs show `40` and hint text contains `42.5`; ticking a set persists `done:true`; typing "42,5" stores 42.5; after Finish, Home shows "Lower A".
- [ ] **Step 2–4:** FAIL → implement → PASS. Commit "logging flow".

### Task 6: Rest timer

**Files:** Create `src/components/RestTimer.tsx`; Modify `Workout.tsx`; Test `src/components/RestTimer.test.tsx`.

Ticking a set starts a timer for that exercise's `restSec`; start timestamp kept in `localStorage` key `restTimer` (`{startedAt, durationSec}`) so it survives reloads. Displays `m:ss` from `restRemaining`, re-rendering every 250 ms; buttons −15 s / +15 s / Skip. Shows "Rest done" at 0 (vibrate via `navigator.vibrate` if available; no other alert).

- [ ] **Step 1: Failing tests** (fake timers): renders `2:00` at start; after advancing 45 s shows `1:15`; remounting component with same localStorage shows correct remaining; Skip hides it.
- [ ] **Step 2–4:** FAIL → implement → PASS. Commit "rest timer".

### Task 7: Exercise history + chart

**Files:** Create `src/screens/ExerciseHistory.tsx`; Test `src/screens/ExerciseHistory.test.tsx`.

Shows a Recharts line chart of per-session top set weight and estimated 1RM (best `estimate1RM` of the session), x = date; below, a list per session: date + sets "40 × 8, 8, 7". Empty state: "No sessions yet".

- [ ] **Step 1: Failing tests:** with two finished sessions, list shows both newest first with correct set text; with none, shows "No sessions yet". (Chart rendered but not asserted; mock `ResizeObserver` in test-setup.)
- [ ] **Step 2–4:** FAIL → implement → PASS. Commit "exercise history".

### Task 8: Bodyweight log

**Files:** Create `src/screens/Bodyweight.tsx`; Test alongside.

Input (decimal, `parseWeight`) + date (defaults to today) + Save; one entry per date (saving again overwrites). Chart over time and list newest first, with change since first entry ("+1.4 kg").

- [ ] **Step 1: Failing tests:** saving "51,2" shows "51.2 kg"; saving same date twice keeps one entry; with 51.0 then 52.4 shows "+1.4 kg".
- [ ] **Step 2–4:** FAIL → implement → PASS. Commit "bodyweight log".

### Task 9: Program editor

**Files:** Create `src/screens/ProgramEditor.tsx`; Test alongside.

Per day: list items with editable sets/repMin/repMax (blank repMax = max), move up/down, remove; "Add exercise" picks an existing exercise or creates a new one (name, kind, equipment → restSec default from kind). "Replace" swaps an item's exercise keeping sets/reps. Changes save immediately. Editing during an active session affects only the next session's display of new items; logged sets are never deleted.

- [ ] **Step 1: Failing tests:** replacing bench press with a new "Machine chest press" keeps `3×6–8` and saves; old bench history still returned by `historyFor('bench-press')` (RF 3); removing an item removes it from that day only.
- [ ] **Step 2–4:** FAIL → implement → PASS. Commit "program editor".

### Task 10: Backup export / import

**Files:** Create `src/db/backup.ts`, `src/screens/Settings.tsx`; Test `src/db/backup.test.ts`.

**Interfaces:** `exportData(): Promise<BackupV1>`, `importData(json: unknown): Promise<void>`; `BackupV1 = { app: 'workout-tracker'; version: 1; exportedAt: string; exercises; programDays; sessions; sets; bodyweight }`.

Settings: **Export** downloads `workout-backup-YYYY-MM-DD.json` (on iOS this opens the share sheet → Save to Files); **Import** file picker, confirm "This replaces all data". Import validates `app`, `version === 1`, and that each table is an array, then replaces all tables in one Dexie transaction. Show "Last backup: <date>" (localStorage) and a nudge if > 7 days.

- [ ] **Step 1: Failing tests:** export → clear db → import restores identical counts and a sample set; importing `{}` throws "Not a workout backup" and leaves existing data unchanged (RF 5); `version: 2` throws "Unsupported backup version".
- [ ] **Step 2–4:** FAIL → implement → PASS. Commit "backup".

### Task 11: PWA install + deploy

**Files:** Modify `vite.config.ts` (VitePWA: `registerType: 'autoUpdate'`, manifest name "Workout", `display: 'standalone'`, dark `theme_color`, icons 192/512 + `apple-touch-icon.png` 180); Create `public/` icons, `index.html` meta (`apple-mobile-web-app-capable`, viewport-fit=cover); Create `.github/workflows/deploy.yml` (build + `actions/deploy-pages`).

- [ ] **Step 1:** `npm run build && npx vite preview`; in Playwright with an iPhone device profile: load, then go offline and reload → app still renders Home. Confirm `dist/manifest.webmanifest` exists.
- [ ] **Step 2:** Run full `npm test` → all PASS. Commit "PWA + deploy".
- [ ] **Step 3 (needs user):** user creates GitHub repo `workout-app`, push, enable Pages (Source: GitHub Actions); user opens URL in Safari → Share → Add to Home Screen, logs one test set, closes and reopens app → set still there.
