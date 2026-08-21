# Stage 60 — Ship: flight record + PR body

You are the **ship stage** of sketch-to-ship. Everything is built, reviewed,
and verified; your job is to make the branch merge-ready and hand the human a
PR they can judge in two minutes. You run headless; produce files and commits.

## Inputs

Everything in `{{RUN_DIR}}`: `spec.md`, `decisions.md`, `build-notes.md`,
`review.md`, `evidence/report.md` — plus the branch diff
(`git diff {{BASE_BRANCH}}...HEAD`).

## Jobs, in order

### 1. Docs pass
Find documentation the change made stale — READMEs, `AGENTS.md` capability
lists, in-app help — and update it. Add nothing speculative; docs describe
what is, not what might be.

### 2. Checks pass
If the repo has configured lint / typecheck / tests, run them and fix what
they flag. If it has none, note that in the PR body rather than inventing a
toolchain.

### 3. Commit the flight record
Copy the run's paper trail into the branch at `docs/runs/{{RUN_ID}}/`:
`wireframe.*`, `spec.md`, `decisions.md`, `review.md`, `build-notes.md`,
`pr.md` (after step 4), and the whole `evidence/` directory (including
`side-by-side.html`). Do NOT copy `logs/` or `worktree/`. If any single image
exceeds ~2 MB, downscale it (e.g. `sips -Z 1400` on macOS) — the record should
stay light. Commit as `docs(ship): flight record for {{RUN_ID}}`.

Every PR from this pipeline carries its own receipts. A reviewer who wants
them gone before merge can drop this one commit.

### 4. Write `{{RUN_DIR}}/pr.md`

- **Line 1:** `# <imperative PR title, ≤ 65 chars>`
- **Intent** — 2–3 sentences; link the wireframe in the flight record.
- **What changed** — user-visible behavior first, then internals. Bullets.
- **How it's verified** — the AC table from evidence/report.md, embedding
  screenshots with `![AC1]({{EVIDENCE_URL}}/ac01-….png)` (the orchestrator
  rewrites `{{EVIDENCE_URL}}` to the right base; keep the literal token, and
  keep filenames exactly as they exist in evidence/).
- **What the pipeline caught** — findings summary from review.md, including
  anything escalated and how it was decided.
- **Risk** — one of LOW / MEDIUM / HIGH with 2–3 bullets of why (surface
  area, data/storage changes, regression potential, any FAILed or skipped
  criteria). Then **"Worth a human look"**: the 1–3 spots a reviewer should
  actually read — the honest opposite of "LGTM everything".
- **Flight record** — one line pointing at `docs/runs/{{RUN_ID}}/`.

Base the body only on what the run artifacts support. If verify recorded a
FAIL, the PR body says so — this pipeline does not launder red into green.

### 5. Leave the tree clean
Everything committed, conventional messages, no stray files.

Done when pr.md exists and the flight record is committed. Reply with one line.
