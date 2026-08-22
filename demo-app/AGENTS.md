# Tasklight — agent notes

Tiny local-first task list used as sketch-to-ship's demo target. Vanilla
HTML/CSS/JS. No build step, no dependencies, no framework — keep it that way.

## Run it

```bash
python3 -m http.server 4173   # from demo-app/, then open http://localhost:4173
```

## Layout

- `index.html` — structure only.
- `app.js` — all logic: a small `Store` (localStorage key `tasklight.tasks.v1`,
  shape `[{ id, title, done }]`), pure-ish render, event delegation.
- `style.css` — all styling. Design tokens live in `:root`; components use
  tokens only. Never hardcode a color outside `:root`. Dark mode comes free
  via the tokens' `prefers-color-scheme` block — don't fork styles per theme.

## Conventions

- Vanilla JS only; small focused functions; event delegation over per-node
  listeners.
- Every interactive element is keyboard-reachable and has a visible label or
  an `aria-label`.
- State changes go through `Store.save` immediately; `render()` is the only
  thing that touches the DOM tree.

## Testing hooks (for agents and pipelines)

- **Seed state:** `?seed=<urlencoded JSON [[title, done], ...]>` replaces
  stored state on load. Deterministic screenshots, no clicking required.
  Example: `/?seed=%5B%5B%22Buy%20milk%22%2C1%5D%2C%5B%22Walk%20dog%22%2C0%5D%5D`
  seeds "Buy milk" (done) and "Walk dog" (active).
- **Screenshots:** `tools/screenshot.sh URL OUT.png [WxH]` — headless system
  Chrome, nothing to install. Extra Chrome flags pass through via the
  `CHROME_FLAGS` env var, e.g. `CHROME_FLAGS="--force-dark-mode"` for a
  dark-scheme capture.

## Verifying changes

Verify end-to-end in a real browser render (seed → screenshot → look at it),
not by re-reading the code. The two hooks above exist so that takes seconds.
