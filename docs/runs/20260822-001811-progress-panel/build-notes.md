# Build notes — Tasklight progress panel

Branch `sketch/progress-panel`, commits `cb78ff5` (feature) + `58e4539`
(screenshot tooling). Decisions file honored: chart cut (D1), nearest-integer
rounding (D3), disabled-when-nothing-done button (D4).

## What was built

A `#progress-panel` card between the filter chips and the task list, holding
exactly two elements:

- **Completion ring** — 72px conic-gradient circle (`--accent` sweep over
  `--line` track, 8px band) around a `--card` disc showing the percentage as
  real text (`67%` over the word `done`). Percent = done / **all** tasks,
  `Math.round`, ignoring the active filter chip.
- **`Clear done ✕` button** — removes all completed tasks immediately (no
  confirmation), persists via the existing `Store.save` path, then focuses the
  composer input. Disabled (dimmed, `opacity: .45`) while nothing is done.
  Accessible name is "Clear done" (the `✕` glyph is `aria-hidden`, same
  convention as the header `⚡`).

The whole card carries `hidden` when there are no tasks, using the same
pattern as `#empty-state`. Out-of-scope items stayed out: no settings gear, no
confirm dialog, no undo, no bar chart, no schema/seed changes, no copy or
behavior changes to existing UI.

## Per-file rationale

- `demo-app/index.html` — the `<section id="progress-panel">` (ring markup +
  button) inserted between `.filters` and `#task-list`; structure only, starts
  `hidden` so there is no pre-render flash.
- `demo-app/style.css` — `.progress` card (same surface recipe as `.task`:
  `--card`/`--line`/`--radius`/`--shadow`), `.ring`/`.ring-inner`/text, and
  `.btn-clear` with hover (muted → `--danger`, echoing the row-delete button),
  `:focus-visible` accent outline (matches the composer input focus), and
  dimmed `:disabled`. Tokens only — dark mode needs no fork. One deliberate
  guard: `.progress[hidden] { display: none; }`, because the author-level
  `display: flex` on `.progress` would otherwise defeat the UA's `[hidden]`
  rule.
- `demo-app/app.js` — four element refs; ~6 lines at the end of `render()`
  (doneCount/pct from the unfiltered array, panel hidden toggle, `--pct` +
  text write, button disable); one `#clear-done` click handler shaped exactly
  like row deletion (`filter` → `Store.save` → `render()` → `$input.focus()`).
  `render()` remains the only DOM writer.
- `demo-app/tools/screenshot.sh` — optional passthrough from the plan:
  `CHROME_FLAGS` env var (e.g. `--force-dark-mode`) so dark captures work
  headlessly. No behavior change when unset.

## How to run and see it

```bash
cd demo-app && python3 -m http.server 4199   # pick a FREE port — see caveats
open "http://localhost:4199/?seed=%5B%5B%22Buy%20milk%22%2C1%5D%2C%5B%22Walk%20dog%22%2C1%5D%2C%5B%22Ship%20the%20repo%22%2C0%5D%5D"
```

That seed (3 tasks, 2 done) shows the 67% ring and an enabled button. Other
useful seeds: `%5B%5D` (empty → no panel),
`%5B%5B%22A%22%2C0%5D%2C%5B%22B%22%2C0%5D%5D` (0% + disabled button),
`%5B%5B%22A%22%2C1%5D%2C%5B%22B%22%2C1%5D%2C%5B%22C%22%2C1%5D%5D` (100%).

Screenshots: `tools/screenshot.sh URL OUT.png [WxH]`, dark via
`CHROME_FLAGS="--force-dark-mode" tools/screenshot.sh …`.

### Caveats for the verify stage (environmental, hit during this build)

1. **Port 4173 was already occupied** on this machine by a server rooted at a
   different checkout (its HTML has no `#progress-panel`). Serve on a free
   port and sanity-check `curl -s localhost:PORT/ | grep progress-panel`
   before trusting any screenshot.
2. **macOS Chrome clamps headless windows to ≈500px wide** (old and new
   headless), so `screenshot.sh … 375x812` renders at ~500px and crops — it
   cannot prove or disprove 375px overflow. Use DevTools viewport emulation
   (`Emulation.setDeviceMetricsOverride` width 375, or a browser tool's mobile
   preset) for the AC11 measurement; that is how it was verified here
   (`document.scrollingElement.scrollWidth === 375`, panel right edge 360).
3. The browser-pane key injection delivered Enter without char text, which
   suppresses the UA's default button activation (keydown arrived, no click).
   AC10 was verified with correctly-formed CDP key events (`text: "\r"`),
   which is what a physical keyboard produces; any real browser behaves the
   same.

## AC self-check

All verified against a live render (headless Chrome screenshots + a driven
browser + CDP), not by code reading.

| AC | met? | how to observe it |
|---|---|---|
| AC1 panel between chips and list | yes | AC1 seed above; card renders after `.filters`, before `#task-list` (DOM order and screenshot) |
| AC2 no panel at 0 tasks | yes | `?seed=%5B%5D`; `#progress-panel` has `hidden`, computed `display: none`; nothing between chips and empty-state text |
| AC3 2/3 done → "67%" + "done" | yes | AC1 seed; `#progress-pct` text is exactly `67%`, word `done` beneath it |
| AC4 0% and 100% boundaries | yes | 0-of-2 seed → `0%` (all-track ring, button disabled); 3-of-3 seed → `100%` (full accent ring) |
| AC5 ring ignores filter | yes | seed 1-of-2, click `Done` chip: list shows 1 row, ring still `50%` |
| AC6 clear removes only done rows | yes | AC1 seed, click `Clear done ✕`: exactly 2 rows removed, `Ship the repo` remains, footer `1 task`, no dialog (none exists in the code path) |
| AC7 persistence after reload | yes | after AC6, load `/` without `?seed=`: the 1 task is still there (localStorage inspected too) |
| AC8 clear-all empties and hides | yes | seed 2-of-2, click clear: 0 rows, panel `hidden`, empty-state text visible, `document.activeElement` is `#task-input` |
| AC9 ring updates in place | yes | AC1 seed, uncheck one box: `67%` → `33%` same pass; a `window` marker set before the click survived (no reload) |
| AC10 Tab + Enter activation | yes | Tab path input → Add → All → Active → Done → `#clear-done` (`:focus-visible` true, accent outline visible), Enter clears; see caveat 3 for the injection method |
| AC11 375px + dark, no overflow | yes | emulated 375×812 viewport light and dark: `scrollWidth` 375 (no horizontal overflow), panel right edge 360, dark tokens active (`#191b20` body); see caveat 2 |
