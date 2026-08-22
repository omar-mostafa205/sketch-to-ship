# Plan — Tasklight progress panel

Run `20260822-001811-progress-panel` · stage 20 (plan) · target
`worktree/demo-app` (vanilla HTML/CSS/JS, no build step). Spec: `spec.md`.
This plan assumes the recommended answers in `decisions.default.md`
(Q1 chart cut, Q3 nearest-integer rounding, Q4 disabled button); overriding a
decision at the gate changes only the noted deltas.

## Approach

One new region, three touched files, zero schema change.

Insert a `<section id="progress-panel">` between the `.filters` nav and
`#task-list` in `index.html` — static markup, permanently in the DOM,
shown/hidden with the same `hidden`-attribute pattern the app already uses
for `#empty-state`. The card reuses the `.task` surface recipe (`--card`
background, `--line` border, `--radius`, `--shadow`) so it lands looking
native, and holds exactly two elements (bar chart cut per Decision 1):

- **Completion ring** — a 72px circle filled with
  `conic-gradient(var(--accent) var(--pct), var(--line) 0)`; an inner
  `--card` disc leaves an 8px ring. JS sets the `--pct` custom property and
  the visible text (`67%` over the word `done`), so the value is real text
  for assistive tech and for screenshot assertions, and the accent-orange
  sweep carries the sketch's "keep it playful" note using only existing
  tokens. Dark mode falls out of the token block for free.
- **`Clear done ✕` button** — a real `<button id="clear-done">` (`.btn` base
  + new card-styled `.btn-clear`), `✕` glyph identical to the app's row-delete
  glyph, a `:focus-visible` outline matching the composer input's focus style,
  and a dimmed `:disabled` state (Decision 4).

`render()` stays the sole DOM writer. It gains ~6 lines that compute
`doneCount` and `pct` from the **unfiltered** `tasks` array (AC5), toggle
`$panel.hidden = tasks.length === 0` (AC1/AC2), write the ring's `--pct` and
text (AC3/AC4), and set `$clear.disabled = doneCount === 0`. Because every
existing mutation (add, toggle, delete, seed) already funnels through
`render()`, the ring updates live with no extra wiring (AC9).

"Clear done" is one click handler shaped exactly like row deletion:

```js
tasks = tasks.filter(t => !t.done);
Store.save(tasks);
render();
$input.focus();
```

No confirmation (spec §5), persistence through the normal `Store.save` path
(AC6/AC7), and focus deterministically lands on the composer input — sane
whether the button just disabled itself (tasks remain) or the whole panel hid
because the list emptied (AC8). Percentage math (Decision 3):
`tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0`, rendered
as `${pct}%` — 2/3 → `67%`, 0/n → `0%`, n/n → `100%`.

Layout: the panel is `display:flex; align-items:center;
justify-content:space-between; flex-wrap:wrap; gap:14px`. Ring (72px) +
button (~130px) ≈ 220px total, comfortably inside the 345px column that a
375px viewport yields from `min(560px, 92vw)` (AC11); `flex-wrap` is a safety
net, not a needed path.

Shape chosen over alternatives on quality, not effort: an SVG
`stroke-dasharray` ring is equally valid but is more markup for the same
pixels — conic-gradient keeps `index.html` structural and all appearance in
`style.css`, where AGENTS.md wants it. Re-building the panel's DOM inside
`render()` with innerHTML would also work, but static markup plus targeted
text/attribute updates is less churn and leaves list rendering untouched.

## Files

Modify (3, all in `worktree/demo-app/`):

- `index.html` — add the `#progress-panel` section (ring markup + clear
  button) between the filter nav and the task list; structure only.
- `style.css` — add `.progress`, `.ring` / `.ring-inner` / ring text, and
  `.btn-clear` (+ hover / focus-visible / disabled) using existing tokens
  only; no token edits, no per-theme fork (dark comes via tokens).
- `app.js` — three element refs, the progress lines inside `render()`, and
  one `#clear-done` click handler through the existing `Store.save` path.

Optional (1):

- `tools/screenshot.sh` — one-line `${CHROME_FLAGS:-}` passthrough so AC11's
  dark screenshot can be taken headlessly
  (`CHROME_FLAGS="--force-dark-mode"`). Testability-only; skip it if the
  verify stage emulates `prefers-color-scheme` through its own browser.

No new app files. No `Store` shape or key change, no `?seed=` change, no
framework, no build step (AGENTS.md honored).

## Risks & blast radius

- Additive change: no existing selector, handler, or copy is touched; new ids
  (`progress-panel`, `progress-ring`, `progress-pct`, `clear-done`) collide
  with nothing in the app.
- `render()` grows but remains the only DOM writer (repo convention held);
  the new lines are unconditional and cheap — no ordering or perf risk.
- `conic-gradient` is supported by every current engine; if it ever failed,
  the visible `67% done` text still carries the information (ring degrades to
  a flat disc).
- Focus loss after clearing is the one real UX trap (the focused button
  always becomes disabled or hidden); the explicit `$input.focus()` closes it.
- Divide-by-zero is unreachable (panel hidden at 0 tasks) but the pct
  expression still guards on `tasks.length`.
- Scope guards from the spec honored: no settings gear, no confirm dialog, no
  undo, no history/schema work (chart cut), no copy changes to existing UI.

## Verification (per AC)

Seeds use the documented `?seed=` hook (shown as JSON — URL-encode when
building the URL); screenshots via `tools/screenshot.sh URL OUT.png [WxH]`;
DOM/keyboard checks via the verify stage's headless browser.

| AC | setup | check |
|---|---|---|
| AC1 | seed `[["Buy milk",1],["Walk dog",1],["Ship the repo",0]]` | panel renders between `.filters` and `#task-list` (DOM order + screenshot) |
| AC2 | seed `[]` | `#progress-panel` has `hidden`; screenshot shows no card |
| AC3 | AC1 seed | `#progress-pct` text is exactly `67%`; label `done` visible |
| AC4 | seed `[["A",0],["B",0]]` then `[["A",1],["B",1],["C",1]]` | ring shows `0%` then `100%` |
| AC5 | seed `[["A",1],["B",0]]`, click the `Done` chip | ring still shows `50%` |
| AC6 | AC1 seed, click `#clear-done` | exactly the 2 done rows removed, footer `1 task`, no dialog (none exists in the code path) |
| AC7 | after AC6, reload **without** `?seed=` (re-visiting the seed URL would re-seed) | the 1 remaining task persists |
| AC8 | seed `[["A",1],["B",1]]`, click `#clear-done` | list empty, panel hidden, empty-state text shown; `document.activeElement` is `#task-input` |
| AC9 | AC1 seed, uncheck one done checkbox | `#progress-pct` updates `67%` → `33%` with no reload |
| AC10 | AC1 seed, press Tab until `#clear-done` has focus, press Enter | done rows removed; visible focus outline on the way |
| AC11 | AC1 seed, `screenshot.sh <url> light.png 375x812`; dark run with `--force-dark-mode` (optional screenshot.sh passthrough above) | no horizontal overflow (`document.scrollingElement.scrollWidth ≤ 375`) and card styling in both shots |

Bar chart: no ACs — cut per Decision 1.
