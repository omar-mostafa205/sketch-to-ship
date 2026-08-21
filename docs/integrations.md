# Using sketch-to-ship with the original stack

`ship` is fully standalone — plain bash, git, one agent CLI. But the workflow
it distills comes from [Kun Chen](https://github.com/kunchenguid)'s tools, and
when those tools are installed, `ship` composes with them directly. Status
labels below are honest: **verified** means exercised against the real tool
while building this repo; **per docs** means the integration follows the
tool's documented interface and flags.

## treehouse — pooled worktrees *(verified, v2.2.1)*

[treehouse](https://github.com/kunchenguid/treehouse) manages a pool of
reusable, isolated worktrees — instant acquire, dependencies and build caches
intact, in-use detection so parallel agents never collide.

`ship` auto-detects it: when the `treehouse` CLI is on `PATH`, worktree
acquisition switches from `git worktree add` to

```
treehouse get --lease --lease-holder sketch-to-ship/<run-id>   # path on stdout
git -C <path> checkout -b sketch/<slug> <base>
```

and the epilogue releases the lease with `treehouse return <path>` (with
`--rm-worktree`) or prints the release command. The lease survives with no
process inside the worktree, and `treehouse status` shows which run holds it.
Set `S2S_WORKTREE=git` to force plain worktrees. The full
lease → branch → commit → return cycle was verified against treehouse v2.2.1
while building this integration.

## lavish — the plan gate, upgraded *(per docs)*

[lavish-axi](https://github.com/kunchenguid/lavish-axi) opens agent-generated
HTML artifacts in a local editor where you can annotate elements, select text,
and send feedback — precisely what a plan review wants to be.

- **Orchestrated runs:** `ship … --gate lavish` opens `plan.html` via
  `npx -y lavish-axi` instead of the plain browser. Annotate in the editor;
  type decisions at the terminal prompt as usual.
- **Interactive agent sessions** (the richer loop): the
  [sketch-to-ship skill](../skills/sketch-to-ship/SKILL.md) tells the agent to
  open the plan with lavish and `poll` for your annotations — your margin
  notes *become* the gate answers, no terminal round-trip.

Stage 20's `plan.html` contract (fully self-contained, relative-only asset
paths, the target app's own design tokens) is deliberately lavish-servable —
the same rules lavish's own skill enforces for artifacts.

## no-mistakes — swap in the industrial back half *(per docs)*

[no-mistakes](https://github.com/kunchenguid/no-mistakes) puts a local git
proxy in front of your remote: push a branch to the `no-mistakes` remote and
its pipeline (understand intent → review → e2e test → docs → lint → push → PR,
plus CI babysitting) takes over in a disposable worktree.

`ship`'s stages 40–60 are a compact, wireframe-aware version of that idea —
they verify against the *sketch's acceptance criteria* and produce the
wireframe-vs-screenshot evidence. If you already run no-mistakes, you can
hand it the back half instead:

```bash
no-mistakes init                                    # once per repo
ship sketch.png "billing page" --validate no-mistakes
```

After the build stage, `ship` pushes `sketch/<slug>` to the `no-mistakes`
remote and stops; follow the run with `no-mistakes` (TUI). You trade ship's
sketch-specific evidence for no-mistakes' deeper generic gate — or take both:
run `ship` with the builtin stages, then `git push no-mistakes sketch/<slug>`
for the CI-babysitting layer on top.

## gnhf — overnight sketch inbox *(per docs)*

[gnhf](https://github.com/kunchenguid/gnhf) ("good night, have fun") loops an
agent toward an objective with iteration/token caps, committing each
successful iteration. `ship --auto` is a natural iteration body:

```bash
mkdir -p sketches/inbox sketches/done
gnhf --max-iterations 6 --max-tokens 3000000 \
  "Take ONE file from sketches/inbox/ (oldest first). Read the intent line \
   from its sidecar .txt if present, else infer one from the sketch. Run: \
   ./ship <file> \"<intent>\" --auto  — then move the sketch and sidecar to \
   sketches/done/ and end the iteration. If inbox is empty, stop."
```

Sketch on paper all day, photograph the pages into `sketches/inbox/`, wake up
to `sketch/*` branches with evidence attached.

## firstmate — a crew above the pipeline *(per docs)*

[firstmate](https://github.com/kunchenguid/firstmate) is an agent distro: you
talk to one first mate, it dispatches crewmates into treehouse worktrees and
supervises them. `ship` slots in as the task primitive:

- Register your app repo as a firstmate project (its project modes —
  `no-mistakes`, `direct-PR`, `local-only` — line up with `ship`'s
  `--validate` / `--pr` / default modes).
- Then dispatch from chat: *"ahoy — run sketch-to-ship on
  `~/sketches/checkout-flow.png` in the storefront project, intent 'redesigned
  checkout', auto mode, and bring me the PR when evidence is green."*

firstmate needs a session backend (tmux by default; herdr/cmux/zellij/Orca
are supported alternatives) and an authenticated harness + `gh`.

## AXI — the ergonomics standard *(applied)*

[AXI](https://axi.md) is Kun's design standard for agent-ergonomic tools —
the measured result being higher task success at a fraction of the token
cost. This repo applies the small version of the lesson everywhere it can:
`treehouse get --lease` is consumed exactly as an AXI should be (one line out,
machine-readable), the demo app exposes a `?seed=` hook and a one-command
screenshot helper, and stage contracts are terse files rather than chatty
protocols. If you have browser AXIs installed (e.g. `chrome-devtools-axi`),
the verify stage may use them for driving and screenshots.

## npx skills — distribute the skill *(per docs)*

This repo ships its skill in the
[Agent Skills](https://github.com/vercel-labs/skills) layout
(`skills/sketch-to-ship/SKILL.md`), so any harness can install it:

```bash
npx skills add omar-mostafa205/sketch-to-ship --skill sketch-to-ship
npx skills add kunchenguid/lavish-axi --skill lavish   # pairs well at the gate
```

## OpenSuperWhisper — speak your intents *(optional cockpit)*

The `<intent>` argument is one spoken sentence away:
[OpenSuperWhisper](https://github.com/starmel/OpenSuperWhisper) transcribes
locally and pairs naturally with `ship` — say the intent, type the file path.
