<!-- adopted automatically (--auto); the answers below are the recommendations, not human choices -->

# Decisions — Tasklight progress panel (defaults; adopted verbatim on --auto)

Decision 1: Cut the 7-day bar chart entirely.
The panel ships with exactly two elements: the completion ring and the
"Clear done ✕" button, ring on the left, button on the right. Do not add
completion timestamps, do not change the stored task shape
`[{ id, title, done }]` or the key `tasklight.tasks.v1`, and do not extend
the `?seed=` hook. Reason: the sketch flags the chart `[?]` twice, it is the
only piece requiring schema + seed-hook work, and it would render near-empty
for its first week. Revisit only with real demand.

Decision 2: Bar-chart semantics — not applicable.
No chart is built (Decision 1), so no per-bar measure is defined and no
history is recorded. (Only if a human overrides Decision 1: each bar is the
count of tasks completed per local calendar day, driven by a `completedAt`
epoch-ms field set when a task flips to done and cleared when unchecked, with
a matching seed extension.)

Decision 3: Round the ring percentage to the nearest integer.
`pct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0`,
rendered as `${pct}%` with the word "done" beneath it. So 2/3 → "67%",
0/2 → "0%", 3/3 → "100%". Computed from ALL tasks, ignoring the active
filter chip.

Decision 4: Disable "Clear done ✕" when no task is done.
`render()` sets `disabled = (doneCount === 0)`; the button stays visible with
a dimmed (opacity) disabled style so the layout never shifts. When enabled,
clicking removes all completed tasks immediately — no confirmation — via
`tasks.filter(t => !t.done)` + `Store.save` + `render()`. After every
successful clear, focus moves to the composer input `#task-input` (the button
always ends up disabled or inside a hidden panel after clearing).
