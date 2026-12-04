# [G0728] Fresco Rheostat (Horror | Hard)
Steer charged mosaic nodes along conveyor rails in a Renaissance dome at night. Brass rheostat dials set rail speeds; the lime plaster around each dial hardens once touched and finally locks it.

## Run
ES modules do not load from `file://`. From this folder run `python -m http.server 8000` and open http://localhost:8000 (or use VS Code Live Server).

## Controls
Up/Down or Tab: select dial. Left/Right or A/D: lower/raise speed (Shift = fine). Space: fresh plaster on the selected dial. R: reset level. Esc: pause. Mouse: click a dial, drag up/down or scroll to turn. Touch devices get on-screen buttons. "Reduced effects" disables flicker, shake and blackouts (also on by default with prefers-reduced-motion).

## Rules
Nodes that touch on a rail collide (health loss). Two nodes of the same charge (same colour AND symbol) on one rail arc (health loss). Rail speed = dial value x 240 px/s; a rail with several dials uses their product.

## Levels
1 Lantern Stair (1 dial, no horror) / 2 Cold Blue Vault (3 dials, first same-charge rule) / 3 Sepia Plaster (a 10s dial, faces stir) / 4 Crossing Chapel (shared rails, 1 refill, short blackouts) / 5 Ash Grey Choir (converging same-charge rails, fast plaster, long blackouts) / 6 Dawn Gold Oculus (5 dials, 2 refills, faces turn for the last 4 nodes).

## Structure
`src/levels.js` data, `game.js` state + scene machine + the single rAF loop, `rheostats.js`, `conveyors.js`, `charges.js`, `plaster.js`, `dread.js`, `input.js`, `renderer.js`, `main.js`. Tests: `node test/test.mjs` (needs `package.json` "type":"module", included).
