# How to give it wireframes

The pipeline is only as good as what the intake stage can read off your
sketch. The good news: agents read messy drawings well. The better news: a few
cheap conventions turn "pretty good guess" into "built exactly what I meant".

## What it accepts

| Input | Notes |
|---|---|
| Photo of paper / whiteboard | The default. Decent light, fill the frame, one feature per photo. |
| Excalidraw / tldraw export | Export as PNG or SVG. |
| Figma frame export | PNG export of the frame(s). Low fidelity is fine - this is a wireframe pipeline, not a pixel-perfect-handoff pipeline. |
| Rendered SVG | Passed as a file; the agent reads it like any image. |
| ASCII wireframe | A `.md`/`.txt` file with boxes drawn in text. Works surprisingly well for layout-heavy features. |

Multi-screen flows: put all frames in one image and **number them** - the
intake stage reads numbered frames as steps of one flow, in order.

## The five conventions

These are the exact conventions the intake stage is prompted with
([`pipeline/stages/10-intake.md`](../pipeline/stages/10-intake.md)) - use them
and the pipeline's behavior becomes predictable:

1. **"Quotes" mean verbatim.** Any text you put in quotation marks lands in
   the UI character-for-character. Unquoted text is a description the agent
   may rephrase.
2. **Arrows describe behavior.** An arrow from an element to a scribbled note
   ("hide this when list is empty") becomes an interaction requirement, not a
   layout hint.
3. **`[?]` forces a question.** Mark anything you're unsure about with `[?]`
   and the pipeline is *forbidden* from guessing - it must surface the
   question at the plan gate with options and a recommendation. This is the
   single highest-leverage mark on the page.
4. **X means out of scope.** Cross out an element and it will not be built,
   even if it would be easy. It's recorded in the spec's out-of-scope list so
   the reviewer also knows not to "helpfully" add it.
5. **Label your regions.** An unlabeled box becomes a `(guessed)` label in the
   spec. Guesses are visible and reviewable - but a four-word label costs you
   nothing and removes the guess.

## What happens to ambiguity

Everything ambiguous funnels into the spec's **Open questions**, which the
plan stage turns into decision cards with a recommended answer. Then:

- **Interactive run:** you see the questions at the plan gate (terminal +
  visual plan page), accept the recommendations or edit them. Your answers
  become `decisions.md` - which **overrides the spec** from that point on.
- **`--auto` run:** the recommended answers are adopted verbatim and stamped
  as such, so a later reader can tell "a human chose this" from "the pipeline
  defaulted to this".

## Anti-patterns

- **Tiny, blurry, dark photos.** If you squint, the model squints harder.
- **Ten features in one sketch.** One run = one feature = one PR. Split them.
- **Wireframing the whole app around the feature.** Sketch the new thing plus
  just enough surrounding context to place it.
- **Pixel-perfect mockups with no annotations.** The pipeline matches the
  app's existing design system (tokens), not your sketch's exact pixels - the
  annotations carry more signal than the straightness of your lines.

## A worked example

[`examples/01-progress-panel/`](../examples/01-progress-panel/) uses all five
conventions on one sketch - quoted copy, a behavior arrow, a `[?]` that became
a plan-gate question, a crossed-out settings gear that stayed unbuilt, and
labeled regions - and walks through what each one produced downstream.
