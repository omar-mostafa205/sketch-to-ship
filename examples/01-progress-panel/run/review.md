# Review — Tasklight progress panel

Branch `sketch/progress-panel` (`cb78ff5` feature, `58e4539` tooling), reviewed
fresh-context and adversarially. Every claim below was verified against a live
render (headless Chrome screenshots, a driven emulated-viewport browser, and an
independent raw-CDP keyboard script written for this review), not against the
builder's notes.

## Verification performed

- Spec walk: all 11 acceptance criteria executed against seeded live pages.
  AC1 (placement between `.filters` and `#task-list`, DOM order + screenshot),
  AC2 (0 tasks → `hidden`, computed `display: none`), AC3 (2/3 → exactly
  "67%" + "done"), AC4 ("0%" with disabled button / "100%" full ring), AC5
  (Done filter active, ring still "50%"), AC6 (exactly the 2 done rows
  removed, "1 task" footer, `window.confirm` instrumented — never called,
  rapid second click a no-op), AC7 (reload without seed persists), AC8
  (clear-all → list empty, panel hidden, empty-state text shown, focus on
  `#task-input`), AC9 (checkbox toggle 67% → 33% in place), AC10 (Tab ×6
  reaches `#clear-done` with visible 2px accent `:focus-visible` outline;
  Enter activates — verified via correctly-formed CDP key events after the
  browser pane's Enter injection proved unable to activate even the stock
  form submit), AC11 (true emulated 375×812 viewport, light and dark:
  `scrollWidth` 375 = no horizontal overflow, panel right edge 360, tokens
  carry dark mode with no forked styles).
- Decisions: D1 no chart, no schema change, no `?seed=` change (diff audited —
  only `demo-app/{index.html,app.js,style.css,tools/screenshot.sh}` touched);
  D3 formula matches `Math.round` spec exactly; D4 disabled-when-none-done
  with opacity dim, no layout shift (0% vs 67% screenshots align), focus to
  `#task-input` after every successful clear.
- Edges: malformed `localStorage` ("{not json!!") → clean fallback, panel
  hidden, no crash; first-add shows panel, last-delete hides it; double-click
  on Clear done idempotent and disabled after first activation.
- Conventions (AGENTS.md): tokens only, no hardcoded colors, no theme fork;
  `render()` remains the sole DOM writer; static-element listener matches the
  existing composer/filters pattern; ✕ glyph byte-identical (U+2715) to the
  existing row-delete glyph; decorative glyph `aria-hidden`, accessible name
  "Clear done".
- Regressions: none found; diff is purely additive to existing files.

## Findings

| # | severity | finding | action |
|---|---|---|---|
| 1 | low | Commit `58e4539` adds a `CHROME_FLAGS` passthrough to `tools/screenshot.sh` that neither spec nor decisions requested. Test tooling only, no behavior change when unset, and it is what makes AC11's dark-scheme capture possible headlessly — accepted as verification enablement, flagged for transparency. | noted |
| 2 | low | `tools/screenshot.sh` cannot faithfully render sub-~500px widths on macOS (headless Chrome clamps the window; the 375px capture lays out at ~500px and crops). Pre-existing tool limitation, not introduced by this diff — reproduced independently during review. AC11 must be (and was) verified via real viewport emulation; a naive `screenshot.sh … 375x700` run will look like horizontal overflow and would be a false failure. | noted |
| 3 | low | With the "Done" filter active, clicking "Clear done ✕" leaves a blank list area (the empty-state paragraph only appears at 0 total tasks). Pre-existing behavior for any filtered-empty view (same state was already reachable by deleting done rows one by one); spec explicitly keeps existing filter/empty-state behavior unchanged, so no action taken. | noted |

## Escalations

none

VERDICT: clean
