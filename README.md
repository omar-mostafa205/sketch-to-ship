# sketch-to-ship

**Hand it a wireframe. Get back a reviewed, tested, evidence-backed pull request.**

`ship` is a small, agent-agnostic pipeline that takes a UI sketch - a photo of
paper, a whiteboard, an Excalidraw/Figma export, even ASCII art - and drives a
coding agent through **intake → plan → build → adversarial review → end-to-end
verification → PR**, stopping for human judgment exactly twice: once to ratify
the plan, once to merge. Every PR ships with receipts: screenshots proving the
result matches the sketch.

<p align="center">
  <img src="examples/01-progress-panel/wireframe.png" alt="Hand-drawn wireframe of a progress panel" width="46%">
  &nbsp;→&nbsp;
  <img src="examples/01-progress-panel/run/evidence/ac01-panel-between-chips-and-list.png" alt="The built feature, screenshotted by the verify stage" width="46%">
</p>
<p align="center"><em>The example run, end to end: <a href="examples/01-progress-panel/">sketch in → PR out</a>, with the spec, decisions, review log, and evidence it produced along the way.</em></p>

## Why

- **Agents are strongest in the middle of a task; humans at the edges.** So
  the pipeline concentrates your time where judgment lives - a two-minute
  visual plan review up front, a two-minute evidence review at the end - and
  automates the long middle.
- **Reviewing walls of plan-text and raw diffs doesn't scale.** You cap your
  own throughput with it. A wireframe is a requirements doc you can draw in
  90 seconds, and a screenshot-vs-sketch comparison is a review you can do in
  10.
- **Trust is earned by process, not model vibes.** Fresh-context adversarial
  review, real end-to-end evidence, and an honest risk line per PR - the
  change argues for itself, or it doesn't merge.

## Quickstart

```bash
git clone https://github.com/omar-mostafa205/sketch-to-ship
cd your-app-repo   # any git repo; a coding-agent CLI must be installed (claude by default)
~/path/to/sketch-to-ship/ship  ~/Desktop/sketch.png  "progress panel above the task list"
```

What happens next:

1. **Intake** reads your sketch (vision) and your codebase → `spec.md` with
   acceptance criteria and open questions.
2. **Plan** produces `plan.html` - a visual plan styled with *your app's own
   design tokens* - and a decision sheet with recommended answers.
3. **⛩ Plan gate (you).** The plan opens in your browser; questions print in
   the terminal. Accept the recommendations, edit them, or bail. ~2 minutes.
4. **Build** implements it in an **isolated git worktree** on `sketch/<slug>`
   - your checkout is never touched; run several in parallel.
5. **Review** re-reads sketch-spec-vs-diff with fresh eyes, fixes objective
   defects itself, and *escalates* product judgment calls instead of guessing.
6. **Verify** runs the app for real and screenshots every acceptance
   criterion into `evidence/`, wireframe-vs-result side by side.
7. **Ship** writes the PR body with a risk assessment and commits the **flight
   record** (spec, decisions, review, evidence) into the branch. With `--pr`
   it pushes and opens the PR for you.

Useful flags: `--auto` (adopt recommended answers; unattended run) · `--pr`
(push + open the PR) · `--app <subdir>` (monorepos) · `--agent codex` ·
`--gate lavish` (annotate the plan in the lavish editor) · `--validate
no-mistakes` (gate the branch through a no-mistakes pipeline) ·
`--base <branch>` · `--rm-worktree`. Full details: `ship --help`.

Try it on the bundled demo app without touching your own code:

```bash
cd sketch-to-ship
./ship examples/01-progress-panel/wireframe.png "progress panel above the task list" --app demo-app
```

## How to give it wireframes

Five conventions, read straight off your sketch ([full guide](docs/wireframes.md)):

| Mark | Meaning |
|---|---|
| `"quoted text"` | Verbatim UI copy - lands character-for-character |
| arrow + note | Behavior, not layout ("hide when empty") |
| `[?]` | **Forces** a question at the plan gate - the pipeline may not guess |
| X through element | Out of scope; will not be built even though it'd be easy |
| labels on regions | Unlabeled boxes become visible `(guessed)` labels in the spec |

Ambiguity never gets silently resolved: it funnels into the plan gate, where
your answers become `decisions.md` - which overrides the spec downstream. On
`--auto` runs the recommended answers are adopted and stamped as such.

## The pipeline

```mermaid
flowchart LR
    W[wireframe] --> I["10 intake<br/><i>spec.md</i>"]
    I --> P["20 plan<br/><i>plan.html + decisions</i>"]
    P --> G{"⛩ plan gate<br/>(human, ~2 min)"}
    G --> B["30 build<br/><i>isolated worktree</i>"]
    B --> R["40 review<br/><i>fresh context, adversarial</i>"]
    R --> V["50 verify<br/><i>run app, screenshot evidence</i>"]
    V --> S["60 ship<br/><i>flight record + PR</i>"]
    S --> H{"⛩ PR gate<br/>(human, evidence-first)"}
```

Two rules explain the design ([deep dive](docs/how-it-works.md)):

- **The orchestrator is dumb; the stages are smart.** [`ship`](ship) is ~250
  lines of bash moving files and holding gates. All judgment lives in six
  plain-markdown prompts under [`pipeline/stages/`](pipeline/stages/) -
  reading them *is* reading the pipeline, and editing them is extending it.
- **Every stage runs in a fresh context.** Stages communicate only through
  files. That's what makes stage 40 a real review: the builder's context is
  full of belief in its own code; the reviewer's context is empty of it.

## Agents

| Adapter | Engine | Status |
|---|---|---|
| `claude` (default) | Claude Code, headless (`claude -p`) | primary |
| `codex` | Codex CLI (`codex exec`) | per its documented headless mode |
| `opencode` | OpenCode (`opencode run`) | per its documented headless mode |
| `custom` | anything - prompt on stdin, cwd = worktree | your call |

The contract an engine must meet: read files **including images**, write
files, run shell - headless, no questions. Swapping engines is one `case` arm
in [`pipeline/adapters.sh`](pipeline/adapters.sh); the stage prompts don't
change. Headless runs skip permission prompts by necessity - the worktree
confines file churn, but shell access is real, so run inside a container/VM
when the codebase or wireframe isn't yours.

## The flight record

Stage 60 commits the run's paper trail into the branch at `docs/runs/<run-id>/`
- wireframe, spec, human decisions, review findings, screenshot evidence, PR
body. The PR carries its own audit trail; the risk line tells you how much
human attention it deserves; red verify results cannot be laundered into
green because the PR body is generated from the evidence report. Reviewers
who don't want records in history drop that one commit before merging.

## The example, end to end

[`examples/01-progress-panel/`](examples/01-progress-panel/) is a complete
run against the bundled demo app: a hand-drawn sketch using all five
conventions → a spec with 11 acceptance criteria and 4 open questions → plan
gate decisions (the `[?]`-marked chart was cut, exactly as the gate exists to
decide) → build → an adversarial review returning `VERDICT: clean` → **11/11
criteria screenshot-verified** →
[the pull request](https://github.com/omar-mostafa205/sketch-to-ship/pull/1)
with the full flight record. The walkthrough README traces what each
convention on the sketch produced downstream.

## Works with the original stack

The workflow distilled here comes from studying
[Kun Chen](https://github.com/kunchenguid)'s agentic engineering workflow and
his open-source tools - and `ship` composes with those tools directly when
they're installed ([full recipes](docs/integrations.md)):

| Tool | Composition |
|---|---|
| [treehouse](https://github.com/kunchenguid/treehouse) | auto-detected: worktrees lease from the pool (`get --lease` → `return`) instead of `git worktree add` - **verified against v2.2.1** |
| [lavish](https://github.com/kunchenguid/lavish-axi) | `--gate lavish` reviews/annotates `plan.html` in the lavish editor; the skill uses lavish `poll` so annotations *are* the gate answers |
| [no-mistakes](https://github.com/kunchenguid/no-mistakes) | `--validate no-mistakes` pushes the built branch to your no-mistakes gate - its pipeline replaces stages 40-60 |
| [gnhf](https://github.com/kunchenguid/gnhf) | overnight "sketch inbox": gnhf loops `ship --auto` over photographed sketches |
| [firstmate](https://github.com/kunchenguid/firstmate) | dispatch `ship` runs from a first mate; project modes map to `--validate`/`--pr` |
| [AXI](https://axi.md) / [npx skills](https://github.com/vercel-labs/skills) | the repo consumes and exposes agent-ergonomic interfaces; skill installs via `npx skills add omar-mostafa205/sketch-to-ship` |

[docs/lineage.md](docs/lineage.md) maps each *idea* to where it lives in this
repo and where it deliberately diverges. His tools are the industrial-strength
versions; this repo is the readable, wireframe-specific distillation.

## Repo map

```
ship                     the orchestrator (bash, ~250 lines, deliberately dumb)
pipeline/
  adapters.sh            engine adapters: claude | codex | opencode | custom
  stages/10..60-*.md     the six stage prompts - the actual pipeline
docs/                    wireframe guide · how it works · lineage · integrations
demo-app/                Tasklight: vanilla JS app with agent testing hooks
examples/01-…/           a real run: sketch → spec → decisions → evidence → PR
skills/sketch-to-ship/   the skill (npx skills add omar-mostafa205/sketch-to-ship)
```

## License

[MIT](LICENSE)
