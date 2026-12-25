# North Country: Icebound

A first-person ice fishing game set in northern Minnesota, for Android and Steam Deck.

This is Phase 1, the playable fishing prototype: five spots on Lake of the Woods, one rod, six kinds of fish, and morning, day and night.

There are two ways to fish. **Jig a hole** is one rod and one hole. **Flag up** sets four tip-ups around your bucket: sip your coffee, watch for a flag, then run.

## Run it

```
npm install
npm run build      # writes dist/icebound.html
```

`dist/icebound.html` is one file with nothing beside it. Open it in a browser. It plays offline.

## Controls

| Action | Touch | Steam Deck / gamepad | Keyboard and mouse |
| --- | --- | --- | --- |
| Jig | Drag on the right side | Right stick | Drag the mouse, or W |
| Set the hook | Swipe up fast, or Set hook | A | Space |
| Reel | Hold Reel | X | R |
| Let line out | Hold Let out | LB | F |
| Drag looser, tighter | − and + | LT, RT | Q, E |
| Look around | Drag sideways anywhere, or any way on the left side | Left stick | Right-drag, or A and D |
| Run (flag up) | Hold Run, drag to steer | Hold A or left stick, right stick to steer | Hold Space or W, A and D to steer |
| Pause | Pause button | Menu | Esc |

## Layout

- `src/progress.js` holds catch ratings, points and angler ranks.
- `src/data` holds species, lakes and lighting. Tune the game here first.
- `src/sim` holds the lure, fish behavior and the fight. It has no graphics code, so it runs in Node.
- `src/world` holds the 3D scene, built with three.js. All art is generated in code.
- `src/input.js`, `src/ui.js`, `src/audio.js`, `src/save.js` do what they say. All sound is synthesized.
- `npm run balance` plays the simulation with bots and prints catch rates and fight lengths.

The National Park typeface is under the SIL Open Font License 1.1. See `src/vendor/OFL.txt`.
