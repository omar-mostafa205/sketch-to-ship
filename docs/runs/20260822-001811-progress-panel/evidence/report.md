# Verify report — Tasklight progress panel

Branch `sketch/progress-panel` (worktree copy served; `curl … | grep progress-panel`
confirmed before any capture). **Result: 11/11 ACs PASS.** No fixes were needed, so
there are no `fix(verify)` commits.

All evidence comes from the running app on `http://localhost:4517` (worktree
`demo-app/`), seeded only through the documented `?seed=` hook. Static states were
captured with the app's `tools/screenshot.sh`; interactive states were driven with
real CDP input events (mouse/keyboard) against headless Google Chrome by
`verify-driver.mjs` (in this directory), which also wrote the `.txt` transcripts and
captured the PNGs via `Page.captureScreenshot`. Every screenshot was inspected by
eye, not just asserted on.

| AC | What I did | Evidence file | PASS/FAIL |
|---|---|---|---|
| AC1 panel between chips and list | Seeded 3 tasks (2 done, 1 active); captured full page. Card renders after the All/Active/Done chips, before the task rows | `ac01-panel-between-chips-and-list.png` | PASS |
| AC2 no panel at 0 tasks | Seeded `[]`; captured full page. No panel anywhere; chips flow straight into the empty-state text | `ac02-zero-tasks-no-panel.png` | PASS |
| AC3 2/3 done shows "67%" + "done" | Same 2-of-3 seed; ring text is exactly `67%` with `done` beneath | `ac03-ring-67pct-done.png` | PASS |
| AC4 boundaries 0% / 100% | Seeded 0-of-2 (ring `0%`, Clear done dimmed/disabled) and 3-of-3 (ring `100%`, full accent sweep) | `ac04-ring-0pct.png`, `ac04-ring-100pct.png` | PASS |
| AC5 ring ignores filter | Seeded 1-of-2, clicked the "Done" chip (CDP mouse). List filters to the 1 done row; ring still `50%` | `ac05-filter-done-ring-50pct.png` + `.txt` | PASS |
| AC6 Clear done removes only done rows, no confirm | Seeded 2 done + 1 active, clicked "Clear done ✕" (CDP mouse) with a `Page.javascriptDialogOpening` watcher armed. Exactly the 2 done rows vanished, "Ship the repo" remains, footer `1 task`, 0 dialogs opened | `ac06-clear-done-removes-done-rows.png` + `.txt` | PASS |
| AC7 persistence across reload | After AC6, navigated to `/` with no `?seed=` in the same profile. The 1 task is still there; transcript includes the raw `localStorage["tasklight.tasks.v1"]` dump | `ac07-reload-persists.png` + `.txt` | PASS |
| AC8 clear-all hides panel, shows empty state | Seeded 2-of-2 done, clicked "Clear done ✕". List empty, panel `hidden` (computed `display: none`), "Nothing here yet…" visible, focus landed on the composer input | `ac08-clear-all-empty-state.png` + `.txt` | PASS |
| AC9 ring updates in place | Seeded 2-of-3 (67%), set a `window` marker, clicked the "Buy milk" checkbox. Ring reads `33%` in the same page; marker survived, proving no reload | `ac09-toggle-updates-ring-in-place.png` + `.txt` | PASS |
| AC10 Tab + Enter | From the document, pressed Tab 6× (input → Add → All → Active → Done → `#clear-done`); `:focus-visible` matched with the accent outline visible; Enter (keyDown with char text `\r`, the physical-keyboard form) cleared the done rows, footer `1 task` | `ac10-keyboard-focus-on-clear-done.png`, `ac10-keyboard-after-enter.png`, `ac10-keyboard-tab-enter.txt` | PASS |
| AC11 375px + dark, no overflow, card styling | True 375×812 CSS viewport via CDP `Emulation.setDeviceMetricsOverride` (see caveat 1), light then `prefers-color-scheme: dark` via `Emulation.setEmulatedMedia`. Both: `scrollWidth` = 375 (no horizontal overflow), panel right edge 360, panel surface = the `.task` card recipe (`--card`/`--line`/`--radius`/`--shadow`; dark `#22252c` on `#191b20`) | `ac11-mobile-375-light.png`, `ac11-mobile-375-dark.png`, `ac11-overflow-check.txt` | PASS |

## How to reproduce

```bash
RUN=/Users/omarmostafa/Desktop/ai/sketch-to-ship/.runs/20260822-001811-progress-panel

# 1. Serve the WORKTREE copy on a free port (4517 assumed by the driver).
lsof -nP -iTCP:4517 -sTCP:LISTEN          # must print nothing
cd "$RUN/worktree/demo-app" && python3 -m http.server 4517 &
curl -s http://localhost:4517/ | grep -c progress-panel   # must print 1 (right checkout)

# 2. Static screenshots (AC1-AC4) via the app's documented helper.
SEED3='%5B%5B%22Buy%20milk%22%2C1%5D%2C%5B%22Walk%20dog%22%2C1%5D%2C%5B%22Ship%20the%20repo%22%2C0%5D%5D'
tools/screenshot.sh "http://localhost:4517/?seed=$SEED3" ac01.png 1280x900
tools/screenshot.sh "http://localhost:4517/?seed=%5B%5D" ac02.png 1280x900
tools/screenshot.sh "http://localhost:4517/?seed=%5B%5B%22A%22%2C0%5D%2C%5B%22B%22%2C0%5D%5D" ac04a.png 1280x900
tools/screenshot.sh "http://localhost:4517/?seed=%5B%5B%22A%22%2C1%5D%2C%5B%22B%22%2C1%5D%2C%5B%22C%22%2C1%5D%5D" ac04b.png 1280x900

# 3. Interactive ACs (AC5-AC11): CDP driver. Needs Node >= 22 (global WebSocket)
#    and Google Chrome at /Applications/Google Chrome.app. Rewrites the acNN
#    PNGs/transcripts in this directory and exits non-zero on any failed check.
node "$RUN/evidence/verify-driver.mjs"

# 4. Kill the server when done.
kill %1
```

## Caveats

1. **macOS headless Chrome clamps OS windows to ~500px wide**, so
   `tools/screenshot.sh URL out.png 375x812` lays out at ~500px and crops — it can
   neither prove nor disprove 375px overflow, and a naive run would look like a false
   failure. AC11 was therefore measured on a true emulated viewport
   (`Emulation.setDeviceMetricsOverride {width:375, height:812, mobile:true,
   deviceScaleFactor:2}`), the approach the build/review stages documented. The
   `scrollWidth == 375` checks in `ac11-overflow-check.txt` are the overflow proof;
   the PNGs are rendered at 2x (750px wide) for legibility.
2. **Dark scheme** was set with `Emulation.setEmulatedMedia
   {prefers-color-scheme: dark}` (exact media-feature emulation). The
   `CHROME_FLAGS="--force-dark-mode" tools/screenshot.sh …` passthrough works too for
   static dark captures.
3. **Enter-key form**: activating a focused button requires a keyDown carrying char
   text `\r` (what a physical keyboard produces). A bare `rawKeyDown` without text
   delivers keydown but suppresses the UA's default activation — a driver artifact,
   not an app bug (matches the build stage's caveat 3).
4. **Port hygiene**: 4517 was verified free before serving, confirmed to be the only
   listener, and confirmed to serve the worktree copy (`grep progress-panel`). Port
   4173 has historically been occupied on this machine by a server rooted at a
   different checkout — do not trust screenshots without the grep check.
5. The `.txt` transcripts are written by `verify-driver.mjs` as it runs: each shows
   the navigation/inputs performed, the observed DOM state, and per-check
   `PASS`/`FAIL` lines with observed values. Screenshot PNGs and transcript pairs
   come from the same driven session.
6. Repeated runs are deterministic (fresh Chrome profile per run, state seeded via
   `?seed=`); no flakiness was observed across runs.
