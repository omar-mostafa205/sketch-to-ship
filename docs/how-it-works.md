# How it works

## The shape

```
wireframe.png ──▶ 10 intake ──▶ 20 plan ──▶ ⛩ PLAN GATE ──▶ 30 build ──▶ 40 review ──▶ 50 verify ──▶ 60 ship ──▶ ⛩ PR GATE
                   spec.md       plan.html      (human)        commits      review.md     evidence/     pr.md        (human)
```

Two design rules explain almost everything else:

1. **The orchestrator is dumb; the stages are smart.** [`ship`](../ship) is
   ~250 lines of bash that copies files, makes a worktree, substitutes
   variables into prompts, and holds two human gates. Every judgment call
   lives in a plain-markdown stage prompt under
   [`pipeline/stages/`](../pipeline/stages/). Reading those six files *is*
   reading the pipeline.
2. **Every stage gets a fresh context.** Each stage is a separate headless
   agent invocation. Stages communicate only through files in the run
   directory. That's not an implementation detail - it's the mechanism that
   makes stage 40 a real review (see below).

## The run directory

Each run gets `.runs/<timestamp>-<slug>/` (gitignored):

```
.runs/20260822-0140-progress-panel/
├── wireframe.png          # frozen copy of your input
├── spec.md                # 10-intake: the contract
├── plan.md                # 20-plan: the approach
├── plan.html              # 20-plan: visual review page (opens at the gate)
├── questions.md           # 20-plan: open questions + recommendations
├── decisions.default.md   # 20-plan: recommendations formatted as decisions
├── decisions.md           # YOU, at the gate (or auto-adopted with --auto)
├── worktree/              # isolated checkout on branch sketch/<slug>
├── build-notes.md         # 30-build: what/why/how-to-see-it + AC self-check
├── review.md              # 40-review: findings, fixes, escalations, verdict
├── evidence/              # 50-verify: acNN-*.png, report.md, side-by-side.html
├── pr.md / pr.final.md    # 60-ship: PR body (token → real evidence URLs)
└── logs/                  # rendered prompts + full transcript per stage
```

The worktree means your own checkout is never touched: run three pipelines in
parallel from the same repo and they can't step on each other. Branches are
`sketch/<slug>`, auto-suffixed on collision.

## Stage contracts

| Stage | Fresh context does | Must produce | Fails the run if missing |
|---|---|---|---|
| 10 intake | Reads the wireframe (vision) + the codebase; extracts intent, components, verbatim copy, states, and **open questions** - it is forbidden from resolving a `[?]` silently | `spec.md` with numbered acceptance criteria | ✔ |
| 20 plan | Turns spec into an approach + a **visual** plan page styled with the app's own design tokens, and a decision sheet with recommended answers | `plan.md`, `plan.html`, `questions.md`, `decisions.default.md` | ✔ |
| ⛩ gate | Human: browser opens `plan.html`, terminal prints the questions. Accept / edit / quit. Answers become `decisions.md`, which **overrides spec** downstream | `decisions.md` | - |
| 30 build | Implements per spec+decisions in the worktree; commits; self-checks every AC | commits + `build-notes.md` | ✔ |
| 40 review | **Adversarial, fresh eyes**: walks spec & decisions against the diff; fixes objective defects itself (`fix(review):`), escalates product judgment instead of deciding | `review.md` ending in a `VERDICT:` line | ✔ |
| 50 verify | Runs the app for real; drives every AC; screenshots as evidence; fixes-and-retries up to 3 rounds per AC, then records FAIL honestly | `evidence/report.md` + `side-by-side.html` | ✔ |
| 60 ship | Docs pass, lint/tests if configured, commits the **flight record** into the branch, writes the PR body with risk assessment | `pr.md` + `docs/runs/<id>/` committed | ✔ |

## Why the review stage is fresh-context

An agent that just wrote a feature has a context window full of reasons the
code is correct. Ask *it* to review and you get agreement, not review. Stage
40 starts empty: it gets the spec, the decisions, and the diff - and it's
explicitly told to treat `build-notes.md` as the accused's statement, not as
evidence. Objective bugs it fixes itself; anything requiring *product*
judgment it must escalate to you rather than guess. That split - fix
mechanics, escalate judgment - is what keeps `--auto` runs safe to leave
unattended.

## Evidence, not vibes

"Done" from stage 50 means: the app ran, each acceptance criterion was driven
for real, and there's a screenshot (or transcript) per criterion, plus a
`side-by-side.html` putting your wireframe next to the built result. Criteria
that couldn't pass after 3 fix rounds ship as recorded FAILs - the PR body is
generated from the report, so red can't quietly become green.

## The flight record

Stage 60 commits the run's paper trail - wireframe, spec, decisions, review,
evidence - into the branch at `docs/runs/<run-id>/`. The PR carries its own
receipts: a reviewer can check the side-by-side and risk assessment in two
minutes, and audit the full trail if the risk line warrants it. Don't want
records in history? Drop that one commit before merge.

## Swapping the agent

Adapters live in [`pipeline/adapters.sh`](../pipeline/adapters.sh) - one
`case` arm per harness (`claude` default; `codex`, `opencode`, and a `custom`
hook that pipes the prompt to any command on stdin, cwd = worktree). The
contract an engine must meet: read files **including images**, write files,
run shell, work headless without asking questions. Set `S2S_AGENT`, or pass
`--agent`, or point `S2S_AGENT_CMD` at anything you like.

## Extending the pipeline

Stages execute in filename order, `10 → 60`, gaps left on purpose. Want a
security pass after review? Add `45-security.md` with the same contract style
(inputs → rules → files it must produce), add a `stage 45-security.md` line +
a `need` check in `ship`, done. The stage files are the API.

## Failure behavior

- A stage exiting non-zero, or not producing its contract file, stops the run;
  the run directory and worktree are preserved, and `logs/<stage>.log` has the
  full transcript.
- Quitting at the plan gate keeps everything for later inspection.
- Escalations in `review.md` are echoed loudly at the end of the run - read
  them before merging.
- Cleanup is one command: `git worktree remove <run>/worktree` (the branch
  survives).
