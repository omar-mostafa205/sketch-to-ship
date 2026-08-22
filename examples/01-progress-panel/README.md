# Example 01 - progress panel, sketch to PR

One complete pipeline run against the bundled [demo app](../../demo-app/): a hand-drawn progress panel for Tasklight.
Input: [`wireframe.png`](wireframe.png) (drawn as [`wireframe.svg`](wireframe.svg), rendered with the demo app's own screenshot tool - a photo of paper works identically).
Output: [PR #1](https://github.com/omar-mostafa205/sketch-to-ship/pull/1) on branch `sketch/progress-panel`, with 11/11 acceptance criteria screenshot-verified.
Everything the pipeline produced along the way is in [`run/`](run/).

<p align="center">
  <img src="wireframe.png" alt="The wireframe" width="46%">
  &nbsp;→&nbsp;
  <img src="run/evidence/ac01-panel-between-chips-and-list.png" alt="The built feature" width="46%">
</p>

## What each sketch convention produced

The sketch uses all five [wireframe conventions](../../docs/wireframes.md), and each one is traceable through the run:

| On the sketch | Downstream result |
|---|---|
| `"Clear done ✕"` and `"done"` in quotes | Landed in the UI character-for-character - [spec §4](run/spec.md) marks them verbatim, [review](run/review.md) re-checked them |
| Arrow: "hide the whole card when there are no tasks at all" | Became spec interaction + AC2; verified by [`ac02-zero-tasks-no-panel.png`](run/evidence/ac02-zero-tasks-no-panel.png) |
| Arrow: "% = done / all tasks" | Became the ring formula + AC5 (percentage ignores the active filter) |
| `[?]` on the "last 7 days" bar chart | The pipeline was forbidden from guessing: it became [open question Q1](run/questions.md), recommendation "cut it" (no history data exists), adopted at the gate - the chart was never built |
| X through the settings gear | Recorded in [spec §7 out-of-scope](run/spec.md); the gear does not exist in the diff |

Two things worth noticing in [`spec.md`](run/spec.md): intake caught that the sketch's "68%" was illustrative (the drawn list shows 1 of 3 done), and it surfaced an edge the sketch never drew - what "Clear done ✕" does when nothing is completed - as Q4 instead of silently deciding.

## The run, stage by stage

1. **Intake** read the wireframe and the app, and wrote [`spec.md`](run/spec.md): 11 numbered acceptance criteria, 4 open questions.
2. **Plan** wrote [`plan.md`](run/plan.md), [`questions.md`](run/questions.md) with recommendations, and [`plan.html`](run/plan.html) - a visual plan built from the app's real design tokens.
3. **Plan gate** ran in `--auto` mode (this run was unattended), adopting the recommendations verbatim: cut the chart (Q1a), count completed per day if ever revived (Q2a), nearest-integer rounding (Q3a), disabled button at zero done (Q4a).
   [`decisions.md`](run/decisions.md) carries the auto-adoption stamp - the record shows no human chose these.
4. **Build** implemented it in an isolated worktree on `sketch/progress-panel`: a conic-gradient completion ring, the "Clear done ✕" button with its disabled state, panel hidden at zero tasks - about 105 lines across 4 files, all token-styled.
   Notes in [`build-notes.md`](run/build-notes.md).
5. **Review** (fresh context, adversarial) walked every AC and decision against the diff and live renders: [`review.md`](run/review.md) - `VERDICT: clean`, 3 low-severity observations, zero fixes needed.
6. **Verify** drove all 11 criteria in the running app through the documented `?seed=` hook and screenshot tool: [`evidence/report.md`](run/evidence/report.md) - **11/11 PASS**, including keyboard activation (AC10) and a 375px dark-mode render with no overflow (AC11).
   The two-second review is [`evidence/side-by-side.html`](run/evidence/side-by-side.html).
7. **Ship** committed the [flight record](https://github.com/omar-mostafa205/sketch-to-ship/tree/sketch/progress-panel/docs/runs/20260822-001811-progress-panel) into the branch and wrote [`pr.md`](run/pr.md): risk LOW, with the "worth a human look" spots called out.

<p align="center">
  <img src="run/evidence/ac11-mobile-375-dark.png" alt="375px dark mode render" width="30%">
  &nbsp;
  <img src="run/evidence/ac08-clear-all-empty-state.png" alt="Empty state after clearing all done tasks" width="60%">
</p>

## How this run was executed

The stage prompts in [`pipeline/stages/`](../../pipeline/stages/) were executed verbatim, one fresh agent context per stage, exactly as `ship` orchestrates them - with one substitution: the stages ran as fresh Claude agent contexts driven from an interactive session, because this machine's `claude` CLI login had expired mid-build (headless `claude -p` is `ship`'s default engine and needs a valid login).
Same prompts, same file contracts, same context isolation; the [skill](../../skills/sketch-to-ship/SKILL.md) documents this as the standard fallback mode.
The gate ran as `--auto` and is stamped as such in the decisions file.

## Reproduce it

```bash
cd sketch-to-ship
./ship examples/01-progress-panel/wireframe.png "progress panel above the task list" --app demo-app
```

Answer the gate questions differently than this run did - keep the bar chart, say - and watch the spec, build, and evidence change accordingly.
