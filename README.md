# North Country: Icebound

A first-person ice fishing game set in northern Minnesota, for Android and Steam Deck.

This is an early build. It has ten lakes, twenty-seven kinds of fish, six kinds of weather, and morning, day and night. Lake of the Woods, Lake Superior off Duluth, Rice Lake north of Duluth, Lake Minnetonka, Leech Lake, Upper Red Lake, Lake Vermilion, Gull Lake, Fish Lake and Pike Lake each have five or six spots, their own fish and their own shoreline. Pick a lake on the Minnesota map.

There are three ways to fish. **Open ice** is one rod and one hole. **Fish house** is the same fishing from a warm room. On Lake of the Woods it is a resort rental, and the holes are drilled before you get there. **Flag up** sets four tip-ups around your bucket: sip your coffee, watch for a flag, then run. Dark roast, decaf and Kahlúa each change the run and the fight.

While your line is up you can pick one of five lures. Each fish has its own taste, so the lure changes what bites. A second rod soaks a shiner or a waxworm in its own hole. When its bobber dips, grab it. The flasher shows the bottom, your lure and the fish under you. You can turn it off in Settings.

## Run it

```
npm install
npm run build      # writes dist/icebound.html
```

`dist/icebound.html` is one file with nothing beside it. Open it in a browser. It plays offline.

## Install it

**Android.** `tools/build-android.sh` writes `dist/icebound.apk`. It is a small native app around the same HTML file. It has no internet permission. The script's comments list what it needs.

**Steam Deck.** `tools/build-deck.sh` writes `dist/deck/Icebound-SteamDeck.AppImage`. It wraps the same file with Electron. In Desktop Mode, make it executable and add it to Steam as a non-Steam game.

Each copy keeps its own journal. Settings, then "Move my journal", gives you a code to paste into another copy.

To ship an update, raise `version` in both `package.json` and `app/deck/package.json`.

## Controls

| Action | Touch | Steam Deck / gamepad | Keyboard and mouse |
| --- | --- | --- | --- |
| Jig | Drag on the right side | Right stick | Drag the mouse, or W |
| Set the hook | Swipe up fast, or Set hook | A | Space |
| Reel | Hold Reel | X | R |
| Let line out | Hold Let out | LB | F |
| Drag looser, tighter | − and + | LT, RT | Q, E |
| Change lure (line up) | Tap a lure | LT, RT | Q, E |
| Second rod | Tap Second rod | Y | G |
| Look around | Drag sideways anywhere, or any way on the left side | Left stick | Right-drag, or A and D |
| Run (flag up) | Hold Run, drag to steer | Hold A or left stick, right stick to steer | Hold Space or W, A and D to steer |
| Pause | Pause button | Menu | Esc |

## Layout

- `src/progress.js` holds catch ratings, points and angler ranks.
- `src/data` holds species, lakes, lighting, weather, coffee and the lines you say when a fish gets away. Tune the game here first.
- `src/data/limits.js` holds what you may keep on each lake, from the 2026 Minnesota winter rules. Check it each year. `npm run limits` tests it.
- `src/sim` holds the lure, fish behavior and the fight. It has no graphics code, so it runs in Node.
- `src/world` holds the 3D scene, built with three.js. All art is generated in code.
- `src/input.js`, `src/ui.js`, `src/audio.js`, `src/save.js` do what they say. All sound is synthesized, except the loons and any recordings you add. The loons are a public domain recording by the U.S. Fish and Wildlife Service. They call only at spots marked `loons` in `src/data/lakes.js`.
- `src/world/duluth.js` draws the Lift Bridge, the canal lights and the town, set out in real metres.
- `src/voice` is where recordings go. Its README says how to name them. `npm run build` packs them in.
- `npm run balance` plays the simulation with bots and prints catch rates and fight lengths. Add a lake id, such as `npm run balance superior`.
- `npm run rates` plays 20 minutes with a jig and a second rod on every spot, time and weather, and prints how often fish come. Add a lake id for one lake. The aim is about 10 fish in 20 minutes.

Lake depths and fish lists start from Minnesota DNR and Lake-Link pages, then bend to suit the game. Spot names are made up, except the bays on Lake Minnetonka. The state outline is US Census boundary data.

The National Park typeface is under the SIL Open Font License 1.1. See `src/vendor/OFL.txt`.
