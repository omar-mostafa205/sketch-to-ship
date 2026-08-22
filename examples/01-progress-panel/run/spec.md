# Spec — Tasklight progress panel

Source: `wireframe.png` ("Tasklight — progress panel idea", aug '26) + operator intent
"progress panel above the task list". Target: `demo-app` (vanilla HTML/CSS/JS, no build).

## 1. Intent

Add a progress summary card to Tasklight, sitting below the existing filter chips and
above the task list — the operator's "above the task list" and the sketch agree on this
placement. The card shows a completion percentage ring ("% = done / all tasks"), a
maybe-included 7-day bar chart (explicitly `[?]` in the sketch), and a "Clear done ✕"
button that bulk-removes completed tasks with no confirmation. The card hides entirely
when there are no tasks. Sketch directive: "match the app's look (use its tokens!) — keep
it playful".

## 2. Current state

- App: `index.html` (structure), `app.js` (logic), `style.css` (tokens in `:root`,
  dark mode via `prefers-color-scheme`). No framework; keep it that way (AGENTS.md).
- State: localStorage `tasklight.tasks.v1`, shape `[{ id, title, done }]`. **No
  timestamps and no history of any kind** — relevant to the sketch's bar chart.
- `render()` is the sole DOM writer; all mutations go through `Store.save` immediately.
- Existing UI top-to-bottom: header (⚡ + "Tasklight", nothing else — no gear), composer
  (placeholder "Add a task…" + Add), filter chips All/Active/Done, task list (per-task
  checkbox + ✕ delete), empty-state paragraph, footer count ("N task(s)").
- Testing hooks: `?seed=<urlencoded JSON [[title, done], ...]>` replaces state on load;
  `tools/screenshot.sh URL OUT.png [WxH]` for headless screenshots. Seed cannot express
  history/timestamps today.

## 3. Screens & regions

Single frame, one screen (existing app with one new region). Top to bottom:

1. Header — existing, labeled "(existing header)"; a settings gear is drawn top-right but
   crossed out (out of scope).
2. Composer — existing input + Add button (loose redraw; no copy change intended).
3. Filter chips — existing All / Active / Done.
4. **Progress panel (NEW)** — marked "NEW! ↓"; dashed border in the sketch is a
   highlight-the-new-region marker, not literal styling. Contains, left to right:
   completion ring, bar chart labeled "last 7 days [?]", "Clear done ✕" button.
5. Task list — existing rows (buy milk done/struck, walk dog, ship the repo —
   illustrative sample data).
6. Footer — existing count "3 tasks".

## 4. Components

| region | element | copy (verbatim or guessed) | notes |
|---|---|---|---|
| Header (existing) | logo + title | Tasklight | unchanged; gear crossed out → out of scope |
| Composer (existing) | input + button | keep app's existing "Add a task…" / "Add" | sketch's unquoted "add a task..." is a loose redraw, not a copy change |
| Filters (existing) | chips | All / Active / Done | unchanged |
| Progress panel (new) | card container | — | between filters and task list; hidden when 0 tasks; card styling from tokens (guessed: `--card`/`--line`/`--radius`/`--shadow` like `.task` rows) |
| Progress panel | progress ring | "68%" (computed) + "done" (verbatim) | annotation: "% = done / all tasks"; sketch numbers illustrative (drawn list is 1/3 done, not 68%) |
| Progress panel | bar chart | "last 7 days" + `[?]` | entire element in question — see OQ1/OQ2; no data exists for it |
| Progress panel | button | Clear done ✕ | quoted → verbatim; glyph matches app's existing ✕ delete glyph; behavior below |
| Task list (existing) | task rows | (sample data) | unchanged |
| Footer (existing) | count | "3 tasks" format | already matches app's `N task(s)` label |

## 5. Interactions & states

- Ring % = done / all tasks — **all** tasks, regardless of the active filter chip.
- Toggling any checkbox, adding, or deleting a task recomputes the ring in the same
  render pass (no reload).
- "Clear done ✕" removes completed tasks only — all of them, not just visible ones —
  immediately, **no confirm popup** (annotation explicit). Persists via the normal
  `Store.save` path.
- Adding the first task makes the panel appear; removing/clearing the last task hides it.
- Empty (0 tasks): whole card hidden (annotation: "hide the whole card when there are no
  tasks at all"); existing empty-state paragraph behaves as today.
- Boundary values: 0 of n done → "0%"; n of n done → "100%".
- Clear-done edge: if all tasks were done, clearing empties the list → panel hides and
  empty state shows; focus must land somewhere sane when the focused button disappears.
- No-done edge: what "Clear done ✕" does when nothing is done is unspecified → OQ4.
- Loading: none needed — synchronous localStorage read before first render.
- Error: `Store.load` already falls back to `[]` on malformed data → panel simply hidden.
- Overflow: panel's three items must not overflow the `min(560px, 92vw)` column; must
  wrap gracefully at narrow widths (arrangement is the plan stage's call).
- Keyboard/AT: "Clear done ✕" is a real button — Tab-reachable, Enter/Space, visible
  focus state, per app conventions. Ring value must be readable as text (visible
  "68%"/"done" text suffices). Chart, if kept, needs a text alternative (OQ1).

## 6. Data

- Ring + Clear done: fully derived from existing `[{ id, title, done }]`. **No schema or
  storage change.** Clear done is a bulk delete through the existing save path.
- Bar chart: requires per-day completion history that does not exist (no `completedAt`,
  no rollups). Shipping it means a schema addition **and** a `?seed=` extension so the
  chart is screenshot-testable. Blocked on OQ1.
- No backend, no network; localStorage only.

## 7. Out of scope

- Settings gear in header — crossed out in sketch, "settings gear — NOT now ✗".
- Confirmation dialog on Clear done — annotation explicitly excludes it.
- Undo for Clear done — not sketched; adding it would be invented scope.
- Changes to existing composer/filters/list/footer copy or behavior — redrawn only as
  context around the new panel.

## 8. Open questions

1. **7-day bar chart — ship it at all?** Sketch marks it `[?]` twice: "last 7 days [?]"
   and "[?] we don't store any history yet — is this bar chart worth it?". Why it
   matters: the chart is the only part needing a storage schema change plus seed-hook
   work, and it would render empty for days after launch. Options: (a) cut the chart;
   ship ring + Clear done only; (b) add completion timestamps now and let the chart fill
   as history accrues; (c) defer the chart but start recording timestamps now so a later
   iteration has data.
2. **(If OQ1 keeps it) what does each bar measure?** "last 7 days" is otherwise
   undefined. Why: determines schema and test fixtures. Options: (a) count of tasks
   completed per calendar day; (b) end-of-day completion % snapshot.
3. **Percent rounding.** Sketch shows integer "68%". 2/3 → 67% (nearest) or 66% (floor)
   or "66.7%"? Why: it is the exact string the verify stage will screenshot. Options:
   (a) round to nearest integer (AC3/AC4 assume this); (b) floor; (c) one decimal place.
4. **"Clear done ✕" with zero completed tasks.** Sketch is silent. Why: affects keyboard
   /AT behavior and edge-case tests. Options: (a) disabled until ≥1 done; (b) hidden;
   (c) enabled no-op.

## 9. Acceptance criteria

Seed states use the documented `?seed=` hook; screenshots via `tools/screenshot.sh`.
The bar chart has no ACs until OQ1 is resolved.

- AC1: seeded 3 tasks (2 done, 1 active), a progress panel card renders between the
  filter chips and the task list.
- AC2: seeded with 0 tasks, no progress panel appears anywhere on the page.
- AC3: with 2 of 3 tasks done, the ring shows "67%" and the label "done" (assumes
  nearest-integer rounding — see OQ3).
- AC4: with 0 of 2 done the ring shows "0%"; with 3 of 3 done it shows "100%".
- AC5: with filter "Done" active and 1 of 2 tasks done, the ring still shows "50%"
  (percentage ignores the filter).
- AC6: clicking "Clear done ✕" with 2 done + 1 active removes exactly the 2 done rows,
  with no confirmation dialog; the footer reads "1 task".
- AC7: after AC6, reloading the page still shows only the 1 remaining task (persisted).
- AC8: clicking "Clear done ✕" when all tasks are done empties the list, hides the
  panel, and shows the existing empty-state text.
- AC9: toggling a task checkbox updates the ring in place without reload (e.g. 67% →
  33% after unchecking one of 3).
- AC10: "Clear done ✕" is reachable with Tab and activates with Enter (scripted
  keyboard interaction).
- AC11: at a 375px-wide viewport and in dark color scheme, the panel renders with no
  horizontal overflow and uses the app's card styling (two screenshots: light/dark).
