# Gutter Surf (working title)

A tiny surfer — an original anthropomorphic beaver — rides the water running down a street gutter.
90s-arcade-cabinet style: chrome logo, attract mode with high-score table, stage cards, EXTEND! checkpoints,
big combo callouts, results tally and 3-letter initials entry. Single-file HTML (Three.js r160 inlined),
iPhone-landscape first, with touch, keyboard and gamepad controls.

- Rename the hero in one place: `const HERO_NAME` in `src/part1_core.js`.
- Build: `python3 art-src/make_art_arcade.py` (paints textures/sprites, embeds fonts -> `art-src/assets.json`), then `python3 build.py` -> `index.html`.
- Tests (Playwright, headless Chromium): `python3 tests/arcade.py m` (844x390 touch) and `python3 tests/arcade.py d` (1280x720 keyboard), `tests/arcade_streets.py`. Old v1 tests are in `tests/legacy-v1/` (written for the first UI).
- Controls: carve = ◀ ▶ / arrows or A D / stick or d-pad; curb grab = GRAB / Space or Shift / A or RB; pause = P or Esc / Start; mute = M. Initials: type letters, or ▲▼ + OK.
- Audio: all original, synthesized live with WebAudio (music, SFX, "announcer" formant shouts).
- Fonts (subset, embedded): Titan One, Bungee, Press Start 2P — all SIL Open Font License 1.1.
- Private until Bill says "push". GitHub Pages is NOT enabled.
