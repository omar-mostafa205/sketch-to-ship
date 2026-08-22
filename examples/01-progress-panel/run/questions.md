# Open questions — Tasklight progress panel

## Q1 — Ship the 7-day bar chart at all?
The only element that needs a storage schema change plus `?seed=` work; the
sketch itself flags it `[?]` twice.
- (a) Cut it — ship ring + "Clear done ✕" only
- (b) Add completion timestamps now; chart fills in as history accrues
- (c) Defer the chart but start recording timestamps now
RECOMMENDED: (a) — the sketch doubts it twice, it forces schema + seed-hook
changes, and it would render near-empty for its first week; cut cleanly and
revisit with real demand.

## Q2 — If the chart ships, what does each bar measure?
Determines schema and test fixtures. Moot under Q1 (a).
- (a) Count of tasks completed per calendar day
- (b) End-of-day completion % snapshot
RECOMMENDED: (a) — one `completedAt` timestamp per task is the smallest
honest schema and is directly seedable; only applies if Q1's cut is overridden.

## Q3 — Percent rounding
This is the exact string the verify stage will screenshot.
- (a) Round to nearest integer — 2/3 → "67%"
- (b) Floor — 2/3 → "66%"
- (c) One decimal — "66.7%"
RECOMMENDED: (a) — matches the sketch's integer "68%" and AC3/AC4 exactly as
written.

## Q4 — "Clear done ✕" when zero tasks are completed
Affects keyboard/AT behavior and edge-case tests.
- (a) Disabled until ≥1 task is done
- (b) Hidden
- (c) Enabled no-op
RECOMMENDED: (a) — keeps layout stable and the affordance discoverable; a
silent no-op confuses assistive tech and hiding causes layout shift.
