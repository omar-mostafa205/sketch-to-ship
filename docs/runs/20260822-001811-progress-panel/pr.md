# Add progress panel with completion ring and Clear done

## Intent

Give Tasklight a progress summary card between the filter chips and the task list, where both the [wireframe](docs/runs/20260822-001811-progress-panel/wireframe.png) in the flight record and the operator brief placed it.
The card pairs a completion ring (percent of all tasks done) with a "Clear done ✕" button that bulk-removes completed tasks with no confirmation, exactly as the sketch annotates.
The sketch's maybe-marked 7-day bar chart was cut at the plan gate (Decision 1) and the crossed-out settings gear stayed out of scope.

## What changed

User-visible:

- A new card sits between the All/Active/Done chips and the task list: a 72px conic-gradient ring showing an integer percent ("67%" for 2 of 3) over the word "done", plus a "Clear done ✕" button.
- The percent counts all tasks regardless of the active filter chip, and updates in place on every add, toggle, and delete.
- "Clear done ✕" removes every completed task immediately (no confirmation), persists through the normal save path, and moves focus to the composer input.
  It is disabled and dimmed while nothing is done, with no layout shift.
- The whole card hides when there are no tasks, so the empty state looks exactly as before.
- Styling comes from the app's existing tokens only (same surface recipe as task rows), so dark mode needs no forked styles.
  The button is Tab-reachable with a visible focus outline and has the accessible name "Clear done" (the ✕ glyph is aria-hidden).

Internals:

- `demo-app/index.html`: one new `<section id="progress-panel">` between `.filters` and `#task-list`, structure only, shipped `hidden` to avoid a pre-render flash.
- `demo-app/app.js`: a few lines at the end of `render()` derive panel state from the unfiltered task array, plus one `#clear-done` click handler shaped like row deletion (`filter` then `Store.save` then `render()`).
  `render()` remains the sole DOM writer, and the stored shape `[{ id, title, done }]`, the storage key, and the `?seed=` hook are all untouched.
- `demo-app/style.css`: `.progress` / `.ring` / `.btn-clear` rules built from tokens, including a `.progress[hidden] { display: none; }` guard so the card's flex display cannot defeat the `hidden` attribute.
- `demo-app/tools/screenshot.sh` (test tooling): optional `CHROME_FLAGS` env passthrough (e.g. `--force-dark-mode`) for headless dark captures; no behavior change when the variable is unset.
  Documented in `demo-app/AGENTS.md`.

## How it's verified

Result: 11/11 acceptance criteria PASS, with no fix commits needed.
The verify stage served the worktree copy of the app on a checked-free port, seeded state only through the documented `?seed=` hook, captured static states with the app's `tools/screenshot.sh`, and drove interactive states with real CDP mouse and keyboard events via `evidence/verify-driver.mjs`, which also wrote the per-AC `.txt` transcripts.
This repo configures no lint, typecheck, or test toolchain, so there were no standing checks to run; `bash -n` and `node --check` pass on the touched scripts as a syntax sanity.
The full report with reproduction commands and caveats is `evidence/report.md` in the flight record; `evidence/side-by-side.html` shows the wireframe next to the shipped result.

| AC | What was checked | Result | Evidence |
|---|---|---|---|
| AC1 | Seeded 3 tasks (2 done, 1 active): the card renders after the filter chips and before the task rows | PASS | ![AC1]({{EVIDENCE_URL}}/ac01-panel-between-chips-and-list.png) |
| AC2 | Seeded 0 tasks: no panel anywhere; chips flow straight into the empty-state text | PASS | ![AC2]({{EVIDENCE_URL}}/ac02-zero-tasks-no-panel.png) |
| AC3 | 2 of 3 done: ring text is exactly "67%" with "done" beneath | PASS | ![AC3]({{EVIDENCE_URL}}/ac03-ring-67pct-done.png) |
| AC4 | Boundaries: 0 of 2 shows "0%" with the button disabled; 3 of 3 shows "100%" with a full accent sweep | PASS | ![AC4 0%]({{EVIDENCE_URL}}/ac04-ring-0pct.png) ![AC4 100%]({{EVIDENCE_URL}}/ac04-ring-100pct.png) |
| AC5 | "Done" chip active with 1 of 2 done: list filters to 1 row, ring still reads "50%" ([transcript]({{EVIDENCE_URL}}/ac05-filter-done-ring-50pct.txt)) | PASS | ![AC5]({{EVIDENCE_URL}}/ac05-filter-done-ring-50pct.png) |
| AC6 | Clicking "Clear done ✕" with 2 done + 1 active removes exactly the 2 done rows, footer reads "1 task", and an armed dialog watcher recorded zero confirm popups ([transcript]({{EVIDENCE_URL}}/ac06-clear-done-removes-done-rows.txt)) | PASS | ![AC6]({{EVIDENCE_URL}}/ac06-clear-done-removes-done-rows.png) |
| AC7 | Reloading without `?seed=` after AC6 still shows the 1 remaining task; transcript includes the raw localStorage dump ([transcript]({{EVIDENCE_URL}}/ac07-reload-persists.txt)) | PASS | ![AC7]({{EVIDENCE_URL}}/ac07-reload-persists.png) |
| AC8 | Clearing when all tasks are done empties the list, hides the panel, shows the empty-state text, and lands focus on the composer input ([transcript]({{EVIDENCE_URL}}/ac08-clear-all-empty-state.txt)) | PASS | ![AC8]({{EVIDENCE_URL}}/ac08-clear-all-empty-state.png) |
| AC9 | Toggling a checkbox updates the ring 67% to 33% in the same page; a window marker survived, proving no reload ([transcript]({{EVIDENCE_URL}}/ac09-toggle-updates-ring-in-place.txt)) | PASS | ![AC9]({{EVIDENCE_URL}}/ac09-toggle-updates-ring-in-place.png) |
| AC10 | Tab reaches "Clear done ✕" (6th stop, visible accent focus outline) and Enter activates it, clearing the done rows ([transcript]({{EVIDENCE_URL}}/ac10-keyboard-tab-enter.txt)) | PASS | ![AC10 focus]({{EVIDENCE_URL}}/ac10-keyboard-focus-on-clear-done.png) ![AC10 after Enter]({{EVIDENCE_URL}}/ac10-keyboard-after-enter.png) |
| AC11 | True emulated 375x812 viewport, light and dark: `scrollWidth` stays 375 (no horizontal overflow) and the panel uses the app's card tokens in both schemes ([measurements]({{EVIDENCE_URL}}/ac11-overflow-check.txt)) | PASS | ![AC11 light]({{EVIDENCE_URL}}/ac11-mobile-375-light.png) ![AC11 dark]({{EVIDENCE_URL}}/ac11-mobile-375-dark.png) |

## What the pipeline caught

The fresh-context adversarial review re-verified every acceptance criterion and decision against live renders (its own screenshots, an emulated-viewport browser, and an independent CDP keyboard script) and returned VERDICT: clean.
Nothing was escalated; the spec's four open questions were settled at the plan gate by auto-adopted recommended answers (this was an `--auto` run), recorded in `decisions.md` in the flight record.
Three low-severity observations were noted rather than fixed:

1. Commit `58e4539` adds a `CHROME_FLAGS` passthrough to `tools/screenshot.sh` that neither spec nor decisions requested.
   Test tooling only, no behavior change when unset, and it is what makes AC11's dark-scheme capture possible headlessly; accepted as verification enablement and flagged for transparency.
2. `tools/screenshot.sh` cannot faithfully render sub-500px widths on macOS (headless Chrome clamps the window), a pre-existing tool limitation.
   A naive 375px run would look like a false overflow failure, so AC11 was measured on a true emulated viewport instead.
3. Clicking "Clear done ✕" while the "Done" filter is active leaves a blank list area, because the empty-state paragraph only appears at 0 total tasks.
   This is pre-existing behavior for any filtered-empty view, and the spec explicitly keeps existing filter and empty-state behavior unchanged, so no action was taken.

## Risk

LOW

- The diff is purely additive and confined to the demo app (`index.html`, `app.js`, `style.css`) plus an opt-in env passthrough in a test script; the review audited it and found no changes to existing copy or behavior.
- No data or storage change: the stored task shape and key are untouched, and Clear done reuses the existing filter-save-render path that row deletion already exercises.
- All 11 ACs pass with none skipped or failed; the one destructive action (bulk delete with no confirmation and no undo) is explicit in the sketch and is disabled whenever there is nothing to delete.

Worth a human look:

1. The no-confirmation, no-undo bulk delete behind "Clear done ✕" (the `#clear-done` handler in `demo-app/app.js`).
   The sketch explicitly forbids a confirm popup, but this is the one click that destroys data, so confirm that product call should ship as drawn.
2. Review finding 3: with the "Done" filter active, a successful clear leaves a blank list area until the filter changes.
   It is a pre-existing pattern, but this button makes that state one click away; decide whether it deserves a follow-up.
3. The unrequested `CHROME_FLAGS` passthrough in `demo-app/tools/screenshot.sh`, kept as verification enablement for dark-scheme captures.

## Flight record

Full paper trail for this run (wireframe, spec, auto-adopted decisions, build notes, review, verify report, screenshots, this PR body): `docs/runs/20260822-001811-progress-panel/`.
