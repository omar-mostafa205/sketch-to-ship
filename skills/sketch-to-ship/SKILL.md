---
name: sketch-to-ship
description: Turn a wireframe (photo, Excalidraw/Figma export, SVG, or ASCII sketch) into an implemented, reviewed, evidence-backed feature branch and PR. Use whenever the user provides a wireframe/mockup/sketch of a UI and wants it built in their repo.
license: MIT
metadata:
  author: Omar Mostafa (omar-mostafa205)
  argument-hint: <wireframe path> <one-line intent>
---

# sketch-to-ship (skill)

The user gave you a wireframe and wants the feature built. Run the
sketch-to-ship pipeline rather than freestyling.

Install this skill into any harness with
[`npx skills`](https://github.com/vercel-labs/skills):
`npx skills add omar-mostafa205/sketch-to-ship --skill sketch-to-ship`

## Preferred: run the orchestrator

From inside the target repo (any git repo):

```bash
<sketch-to-ship>/ship <wireframe-path> "<one-line intent>" [--app <subdir>] [--auto] [--pr]
```

- Interactive session: run WITHOUT `--auto`. When the plan gate prints its
  questions, relay them to the user with the recommendations, collect answers,
  and continue. If the `lavish` skill is available, prefer opening the plan
  visually instead: run `npx -y lavish-axi <run-dir>/plan.html`, then
  `npx -y lavish-axi poll <run-dir>/plan.html` (foreground) and treat the
  user's annotations and queued prompts as their gate answers.
- The user explicitly asked for hands-off: use `--auto`; add `--pr` only if
  they asked for a PR.
- If the repo has a `no-mistakes` remote configured (`no-mistakes init` was
  run), offer `--validate no-mistakes` to gate the branch through the user's
  existing no-mistakes pipeline instead of the builtin stages 40-60.
- Afterwards, show the user: `evidence/side-by-side.html`, the review
  `VERDICT:` line, and the PR body's risk section. Do not paraphrase evidence
  — link the files.

## Fallback: no orchestrator available

Execute `pipeline/stages/*.md` in filename order yourself with the same file
contract, substituting the `{{VARS}}` by hand — and run each stage in a
FRESH context (a subagent per stage), never in your own accumulated context.
The fresh-context rule is load-bearing for stage 40 (review); skipping it
turns the review into self-agreement. Create the worktree exactly as `ship`
does: `git worktree add .runs/<id>/worktree -b sketch/<slug> <base>` (or
lease one from a treehouse pool: `treehouse get --lease`).

## Never

- Never skip the plan gate silently in an interactive session.
- Never mark verify PASS without an evidence file produced from the running app.
