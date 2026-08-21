# sketch-to-ship - agent notes

Wireframe → feature pipeline.
The orchestrator is [`ship`](ship) (bash); all judgment lives in [`pipeline/stages/*.md`](pipeline/stages/); each stage runs in a fresh agent context.
Read [docs/how-it-works.md](docs/how-it-works.md) before changing pipeline behavior.
The demo app has its own [AGENTS.md](demo-app/AGENTS.md) with app-specific run and testing hooks.

## House rules

- Never use the em dash ("—", U+2014). Use a plain dash "-" instead.
- When writing or substantially editing long Markdown files, put each full sentence on its own line.
  Preserve normal Markdown structure, but avoid wrapping multiple sentences onto one physical line.
- When writing commit messages, NEVER auto-add your agent name as co-author.
- Never manually modify files marked as auto-generated.
- When making technical decisions, do not give much weight to development cost.
  Prefer quality, simplicity, robustness, scalability, and long term maintainability.
- When doing bug fixes, start by reproducing the bug in an E2E setting as close to the end user's experience as possible.
- When end-to-end testing, be picky about the UI you see.
  If something clearly looks off, even if unrelated to your task, get it fixed or recorded.
- Apply the same standard to lint, test failures, and flakiness: see it, fix it, even if you didn't cause it.

## Repo conventions

- `ship` stays bash-3.2 compatible (macOS default bash) and dependency-free.
- Stage prompts are the public API: inputs, rules, files produced. Keep them terse; gaps in the numbering (10, 20, ...) are for inserting stages.
- Run directories under `.runs/` are historical records - never rewrite their contents.
- Screenshots and evidence come from running apps, never from mockups.
