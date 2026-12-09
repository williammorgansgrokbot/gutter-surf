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

## wave-face branch (redesign, not live)
Low side-on camera from the street: a curling gutter wave peels along a towering curb; tiny beaver surfs the face.
- Build: `python3 build.py` (concats src/part1_core.js, part2_hero.js, part2_wave.js, part3_wave.js into index.html; expects Three r160 at vendor/three-r160.min.js — `npm pack three@0.160.0`, gitignored).
- Touch: BOARD PAD (lower-left) — two fingers, tail finger + nose finger tilt the board (up = climb face, down = drop); one-finger fallback = drag from pad center. TRICK button (lower-right): on face = lip slash / tube stall; in air = grab (flat), spin (tilt), flip (steep).
- Keyboard: arrows/WASD steer, Space/J/K/Shift trick, Esc/P pause, Enter start. Gamepad: left stick/d-pad, A/X/RB trick, Start pause.
- Tests: `python3 tests/wave.py m` (844x390 touch incl. CDP two-finger), `python3 tests/wave.py d` (1280x720 keyboard), `tests/wave_gamepad.py`, `tests/wave_streets.py`. Screenshots in screenshots-review/wave/.

### wave-face fix pass (2026-12-08)
- Bigger hero (HS 0.92 + closer camera, about 2x on screen at 844x390) with a clearer beaver silhouette: bigger ears, buck teeth that jut out, raised paddle tail.
- Curling lip: rounded cubic curl with an inner fold for thickness, glassy fresnel/glint shader, foam and mist along the lip.
- Board pad is smaller (204x96), semi-transparent while idle and has a larger invisible hit area. TRICK button 116px.
- Curb texture is drawn on a canvas in code: cracks, moss, drip stains, wet waterline, form seams, chipped painted stripe. Drains are bigger, with a painted ring, a glow, and thinner spray nearby.
- Air landings: auto-level assist near touchdown, wider clean window (~55 deg), SKETCHY landing tier before BAILED.
- Coins are spinning 3D discs; litter is a tilted, tumbling card with a thick edge.
- Old arcade high scores (`gs_hi`) are merged into `gs_hiw` once if `gs_hiw` doesn't exist yet.
- `GS_OUT=/dir/ python3 tests/wave.py m` writes screenshots elsewhere.

### Five cities + layered parallax (2026-12-08)
- `src/part2_city.js` replaces the 3 streets with 5 city stages: Honolulu (sunset, Diamond Head, hotel strip, palms), Sydney (Opera House sails, Harbour Bridge arch, harbour blue), Los Angeles (palm boulevard, pier with Ferris wheel + coaster, hills, red curb), Rio de Janeiro (Sugarloaf + Urca with cable car, Corcovado with open-arms statue silhouette, wavy mosaic curb), Tokyo night (neon street with abstract glyph signs, lattice tower, raked scramble crossing, stars).
- Everything is built in code (instanced buildings/palms, merged sign/cloud quads, canvas textures), with no image assets, logos or readable signage.
- Parallax layers: sky k=1, landmarks k=0.86, mid buildings/palms k=0.45, fore props k=0. Each layer's x follows camera.x*k (`updateCity`).
- Camera pulled out (z≈10.6, fov 56), curb lowered to 7.0, hero scale 1.12. Camera far plane 1600.
- Music: 5 themes. Honolulu=bright, Sydney=pentatonic four-on-floor, LA=driving minor, Rio=samba, Tokyo=night synth.
- High scores: `gs_hic` (5 lists). Migrated once from `gs_hiw`/`gs_hi`: Sunny Lane→Honolulu, Downpour Ave→Sydney, Lamplight Row→Tokyo. LA and Rio start fresh. Selected city is saved as `gs_city`.
- Tests: `tests/cities.py` (title picker + per-city gameplay + air parallax → screenshots-review/cities/), `tests/wave_streets.py` (all 5 cities).

### Polish + big beaver (2026-12-08)
- Hero scale 1.62 (about 1.45x the five-city build). The air camera tracks tighter (pulls back 0.3 per unit of height instead of 1.0). Soft contact shadow under the board that shrinks and fades in the air. Hemisphere fill light.
- Compact HUD on landscape phones (`@media (max-height:520px)`). The SPEED bar moves under the timer so the bottom centre is free for the hero.
- Skylines: `skyline()` (two facade textures, HSL jitter, accents, gaps, slight yaw) + `roofKit()` (setbacks, tanks, antennas).
- Sydney fore: sandstone balustrade, heritage lamps, fig trees, plus a needle-spire accent. Fore palms set back and shorter so their crowns fit in frame. Diamond Head right of centre, sunset sun to its left.
- Tokyo scramble crossing is real geometry: slab, kerbs, 3D zebra bars, signal poles, and an instanced crowd walking the diagonals (3 crossings in the mid layer).
