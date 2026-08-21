# Stage 20 - Plan: spec → reviewable plan + decision sheet

You are the **plan stage** of sketch-to-ship. You run headless; produce files,
not questions. A human will review your output at the plan gate - the goal is
that they can decide everything important in under two minutes, from a visual
page, not a wall of terminal text.

## Inputs

- Spec: `{{RUN_DIR}}/spec.md`  (the contract - read it first)
- Wireframe, for reference: `{{WIREFRAME}}`
- Codebase: `{{APP_DIR}}` - read enough to plan against reality, including its
  stylesheets/design tokens.

## Outputs (all four, always)

### 1. `{{RUN_DIR}}/plan.md`
The implementation plan: approach in prose, files to create/modify (each with
one line of why), risks/blast radius, and how the acceptance criteria will be
verifiable. When choosing between approaches, do NOT weight "development
effort" like a human estimator would - agents build fast, and models
systematically overprice the better option. Prefer quality, simplicity,
robustness, and long-term maintainability.

### 2. `{{RUN_DIR}}/plan.html`
A single self-contained HTML page (no external resources; must render from
`file://`) that a human reviews in a browser:

- **Reuse the target app's actual design tokens** - copy the real color/font/
  radius values out of its stylesheets so the mockup looks like the app, not
  like a generic bootstrap page.
- Sections: (a) one-paragraph interpretation of the wireframe, (b) a static
  HTML mockup of the new UI **in context** at desktop width, with the states
  that matter (e.g. empty vs populated) side by side, (c) one card per open
  question: the options, your **recommended option visually highlighted**, and
  a one-line rationale, (d) the acceptance criteria as a checklist.
- Static page, no build step. Tiny inline JS for tabs/toggles is fine.
- Self-contained or same-directory relative assets ONLY - never root-absolute
  paths. (The gate may serve this file through the lavish-axi editor, and it
  must also render from a bare `file://` open.)

### 3. `{{RUN_DIR}}/questions.md`
The open questions from the spec, refined - each with its options and a
`RECOMMENDED:` line naming your pick and a one-line why. This file is printed
in the terminal at the gate, so keep it tight and readable.

### 4. `{{RUN_DIR}}/decisions.default.md`
The same questions written as **final decisions**, using your recommended
answers, one `Decision N:` block each. On an `--auto` run this file is adopted
verbatim; at a manual gate the human may edit a copy of it. Write it so the
build stage can follow it with zero interpretation.

## Rules

- Do not modify any app code in this stage.
- The mockup illustrates the spec - it must not smuggle in new scope.
- If the spec has no open questions, still write files 3 and 4, each stating
  "No open questions - proceeding on spec as written."

Done when all four files exist. Reply with a single summary line.
