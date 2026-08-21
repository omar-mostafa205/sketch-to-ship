#!/usr/bin/env bash
# Agent adapters for sketch-to-ship.
#
# The pipeline is agent-agnostic on purpose: models and harnesses leapfrog each
# other every few months, and the stage prompts are plain markdown, so swapping
# the engine should cost one line here — not a rewrite.
#
# Contract every adapter must honor:
#   - runs with cwd = the isolated worktree (never the user's checkout)
#   - receives one fully rendered prompt (a pipeline/stages/*.md file)
#   - the agent must be able to read files (including IMAGES, for intake),
#     write files, and run shell commands — headless, without asking questions
#   - exits non-zero on hard failure
#
# Status: the claude adapter is what this repo's example run model uses.
# codex / opencode flags follow their documented headless modes (Aug 2026);
# if their CLIs change, this file is the only place to touch.

agent_check() {
  case "$1" in
    claude)   command -v claude   >/dev/null 2>&1 || die "claude CLI not found (npm i -g @anthropic-ai/claude-code, then run 'claude' once to log in)";;
    codex)    command -v codex    >/dev/null 2>&1 || die "codex CLI not found";;
    opencode) command -v opencode >/dev/null 2>&1 || die "opencode CLI not found";;
    custom)   [ -n "${S2S_AGENT_CMD:-}" ]         || die "custom agent: set S2S_AGENT_CMD (receives prompt on stdin)";;
    *)        die "unknown agent '$1' — claude | codex | opencode | custom";;
  esac
}

run_agent() { # $1 = agent name, $2 = workdir (worktree), $3 = prompt file
  local agent="$1" wd="$2" prompt
  prompt="$(cat "$3")"
  case "$agent" in
    claude)
      # --dangerously-skip-permissions: a headless pipeline cannot answer
      # permission prompts, so they'd become silent denials. The worktree
      # confines file churn, but shell access is real — run the pipeline in a
      # container/VM when the codebase or the wireframe isn't yours.
      (cd "$wd" && claude -p "$prompt" --output-format text --dangerously-skip-permissions ${S2S_AGENT_FLAGS:-});;
    codex)
      (cd "$wd" && codex exec --full-auto ${S2S_AGENT_FLAGS:-} "$prompt");;
    opencode)
      (cd "$wd" && opencode run ${S2S_AGENT_FLAGS:-} "$prompt");;
    custom)
      (cd "$wd" && printf '%s' "$prompt" | eval "$S2S_AGENT_CMD");;
  esac
}
