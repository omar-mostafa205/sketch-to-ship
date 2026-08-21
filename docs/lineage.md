# Lineage — what this borrows, and from whom

sketch-to-ship is a distillation exercise. The workflow it encodes comes from
studying how [Kun Chen](https://github.com/kunchenguid) — ex-principal
engineer (Meta/Microsoft/Atlassian), now building frontier coding-agent
tooling — actually ships 40–50 agent-written, production-tested PRs a day,
as walked through in his agentic-engineering workflow video. His tools are
free and open source; this repo re-implements the *ideas* in one small,
readable, wireframe-specific pipeline rather than wrapping his code.

## The ideas, and where they live here

**Spend human time at the edges, not the middle.** Kun's core loop: invest
judgment at the *start* (clarify requirements visually before code exists) and
the *end* (audit an evidence-backed PR), and let agents own everything
between. That's the two-gate design: the plan gate and the PR gate are the
only places `ship` stops. → [`ship`](../ship), gates A/B.

**Visual planning beats walls of text** (his *Lavish* editor). A plan you can
look at — rendered with the app's real design tokens, with decision cards and
recommended answers — gets reviewed in minutes; a 200-line terminal plan gets
skimmed and regretted. Stage 20 produces `plan.html` for exactly this reason,
and the wireframe itself is the conversation's starting artifact.
→ [`pipeline/stages/20-plan.md`](../pipeline/stages/20-plan.md).

**Don't review diffs; run a pipeline that earns trust** (his *no-mistakes*).
The insight that changed this repo's shape: an adversarial review must run in
a **fresh context window** — the builder's context is contaminated with
belief in its own code. Plus: obvious defects get self-corrected, *product*
ambiguity gets escalated to the human, end-to-end evidence gets recorded, and
a risk assessment tells you how much human review this change actually
deserves. Stages 40/50/60 are a compact re-derivation of that pipeline.
→ [`40-review.md`](../pipeline/stages/40-review.md),
[`50-verify.md`](../pipeline/stages/50-verify.md),
[`60-ship.md`](../pipeline/stages/60-ship.md).

**Worktree isolation with zero mental overhead** (his *treehouse*). Parallel
agents need parallel checkouts, but hand-managed worktrees become debt you
carry in your head. `ship` creates one per run under the run directory, names
the branch for you, reports where it is, and tells you the one command to
remove it. → worktree section of [`ship`](../ship).

**Agent ergonomics compound** (his *AXI* design principles — measured on
benchmarks: the same task at a third of the token cost with higher success,
purely from tool design). The demo app applies the small version of that
lesson: a documented `?seed=` state hook and a zero-install `screenshot.sh`
turn "verify in a real browser" from a flaky multi-tool dance into two shell
commands any agent gets right. → [`demo-app/AGENTS.md`](../demo-app/AGENTS.md),
[`demo-app/tools/screenshot.sh`](../demo-app/tools/screenshot.sh).

**Memory files are the onboarding doc** — keep the global one tiny, let each
project's `AGENTS.md` accumulate the project's learned conventions, and
symlink `CLAUDE.md → AGENTS.md` so every harness reads the same brain. The
demo app ships that way, and every stage prompt starts by reading it.
→ [`demo-app/`](../demo-app/).

**Correct the dev-cost bias.** Models trained on human estimates believe the
robust option is "weeks of work", so they pick cheap hacks. Kun's fix is a
standing instruction: don't weight development cost like a human; prefer
quality, simplicity, robustness, maintainability. It's baked into stages 20
and 30 verbatim-in-spirit. → [`30-build.md`](../pipeline/stages/30-build.md).

**E2E over unit tests as proof.** Reproduce and verify behavior the way an
end user experiences it; unit tests guard internals, not the promise you made.
Stage 50 refuses code-reading and unit tests as evidence — it must drive the
running app and keep screenshots. → [`50-verify.md`](../pipeline/stages/50-verify.md).

**Agent-agnostic on principle.** The model/harness leaderboard reshuffles
monthly; a workflow married to one CLI dies with it. Stage prompts are plain
markdown; engines are one `case` arm in
[`pipeline/adapters.sh`](../pipeline/adapters.sh).

## Where this repo deliberately diverges

- **Wireframes are the front door.** Kun's flow starts from a spoken/typed
  intent and plans visually mid-flight; here the visual artifact comes first —
  the sketch *is* the requirements doc, and the five reading conventions
  ([`docs/wireframes.md`](wireframes.md)) make it a surprisingly precise one.
- **Smaller and legible over featureful.** No PR babysitting, no overnight
  loops, no multi-project orchestrator *inside* `ship` — those live above this
  layer, driving `ship … --auto --pr` as a primitive. The difference from a
  rewrite: when Kun's actual tools are installed, `ship` composes with them —
  treehouse pools its worktrees, lavish hosts its plan gate, no-mistakes can
  replace its back half, gnhf and firstmate can drive it.
  [docs/integrations.md](integrations.md) has the verified recipes.
- **The whole pipeline is seven files you can read** — an orchestrator and six
  prompts. That's the point: fork it, reword a stage, add `45-security.md`.
  The pipeline is prose, and prose is programmable.
