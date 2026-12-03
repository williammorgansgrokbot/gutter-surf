# Gutter Surf (working title)

A tiny surfer — an original anthropomorphic beaver — rides the water running down a street gutter.
Single-file HTML game (Three.js r160 inlined), iPhone-landscape first, with touch, keyboard and gamepad controls.

- Rename the hero in one place: `const HERO_NAME` in `src/part1_core.js`.
- Build: `python3 art-src/make_art.py` (paints the textures/sprites -> `art-src/assets.json`), then `python3 build.py` -> `index.html`.
- Tests (Playwright, headless Chromium): `tests/full.py`, `tests/streets.py`, `tests/bot.py`, `tests/misc.py`.
- Controls: carve = ◀ ▶ buttons / arrows or A D / stick or d-pad; curb grab = GRAB / Space or Shift / A or RB; pause = P or Esc / Start; mute = M.
- Private until Bill says "push". GitHub Pages is NOT enabled.
