# North Country: Icebound

A first-person ice fishing game set in northern Minnesota, for Android and Steam Deck.

This is an early build. It has twelve lakes, thirty-one kinds of fish, six kinds of weather, and morning, day and night. Lake of the Woods, Lake Superior off Duluth, Rice Lake north of Duluth, Lake Minnetonka, Leech Lake, Upper Red Lake, Lake Vermilion, Gull Lake, Fish Lake, Pike Lake, Mille Lacs and Lake Winnibigoshish each have five or six spots, their own fish and their own shoreline. Pick a lake on the Minnesota map.

There are three ways to fish. **Open ice** is one rod and one hole. **Fish house** is the same fishing from a warm room. On Lake of the Woods it is a resort rental, and the holes are drilled before you get there. **Flag up** sets four tip-ups around your bucket: sip your coffee, watch for a flag, then run. Dark roast, decaf and Kahlúa each change the run and the fight.

While your line is up you can pick a lure. You start with five, and there are five more to buy or earn. Each fish has its own taste, so the lure changes what bites. A second rod soaks a shiner or a waxworm in its own hole. When its bobber dips, grab it. The flasher shows the bottom, your lure and the fish under you. The button beside it (or T, or View on a gamepad) swaps it for the underwater camera, which shows the lure and any fish that come to look. Press again to turn both off. Settings has the same choice.

The journal has a page of 45 optional challenges, each done once. They pay points and gear in new colors. Twelve of them are streaks, one for each lake: land so many of one fish in a row there. Another kind of fish on that lake starts the streak over. A lost fish does not, and neither does leaving. The two events do not count. The challenges live in `src/data/goals.js`, and `npm run goals` checks that every one can be finished. A trip starts on the main menu and ends when you go back there.

The journal has a page of ranks. Each fish on each lake has three: Regular, Guide and Legend, such as "Mille Lacs Legend: Walleye". Each lake has the same three for itself, such as "Pike Lake Legend", and those take ranks in a share of its fish. On each lake, the easiest third of the Legend ranks count fish landed on any difficulty, the middle third count only Old Timer, and the hardest third count only Uff Da. `PACE` in `src/data/ranks.js` says how long one fish takes, and everything else follows from it. Measure it again with `node tools/ranks.mjs` after a change to bites, fights or what lives in a lake. A rank in the save is never taken back. The rules are in `src/ranks.js`, the page is in `src/rankpage.js`, and `npm run ranks` checks them. Ranks pay nothing, and they are apart from the points rank on the catch card.

The **Gear** button on the main menu and in the menu on the ice opens the Gear tab of the journal. It has one list for what you own and one for what you still have to get, with how to get each thing and how far along you are. The screen is `src/gear.js`. A new piece of gear needs a line in `GEAR` in `src/data/event.js` and a way to earn it, and `npm run gear` checks that every piece has one. A `lake` in that line keeps it on one lake. The purple guitar rod only comes out on Lake Minnetonka, and `worn` in `src/event/book.js` puts the rod you used before in your hand anywhere else.

Keeping and releasing fish matters after the trip. Good eaters in the pail make a supper, and supper pays 25% more points on the next trip. Big fish that you could have kept but let go make that lake better. Keeping many fish from one spot slows it for a few trips. The rules live in `src/keep.js`, the numbers in `src/data/supper.js`, and `npm run keep` checks them. The two events do not count.

Statewide daily limits count every fish you kept that day, on any lake. A lake's own limit counts only the fish you kept on that lake, and the northeast pike limit counts pike from every lake in that zone. The record is `keep.day` in the save. Selling the pail, changing lakes, closing the app and moving the journal do not change it. A day ends only when the player taps **Start a new day**, under **See your day** on the main menu, or sleeps from the Rules page of the journal. That page lists every lake fished today, then the statewide limits, then the limits that belong to one lake. Changing between morning, day and night does not end it. The Perch Power Hour is a day of its own, with its own pail. Fish weighed at the Extravaganza go back alive, so they are never on the record.

The journal has a log with a page for each day. Every fish you land writes its own line: its size, where it came from and what became of it. The top of the page sums up each lake and shows which limits are statewide and which are one lake's own. The reason a fish went back is saved in words, so a later change to the rules can't rewrite an old page. The log only remembers. `judge` in `src/data/limits.js` still decides what may stay, and `keep.day` still counts the limits. Each event gets a page of its own, because its fish don't count that day. The save holds 2,000 fish in full. Before that, each day keeps a count and its longest fish. The code that moves a journal holds the last 60 fish and 40 days, so it stays short enough to paste. The rules are in `src/log.js`, the page is in `src/logbook.js`, and `npm run log` checks them. "Save as a text file" writes the whole log out as plain text, with the journal code at the end, so a player can share it. Android asks where to put the file. The Steam Deck app puts it in Downloads.

The bait shop also sells things for the fish house. `src/data/decor.js` lists them, `src/world/decor.js` draws them, and `ROOM` in `src/world/houses.js` says where each house has room. One thing fits in each place, and it hangs on every lake. The purple set (guitar, icicle lights, velvet curtains and heeled boots) nods to the Minneapolis sound. Keep it to the style, with no real name, sign or song. Team pieces use colors and jokes only, with no real names or marks.

Each house has its own light and sound. `air` in `src/world/houses.js` says what burns there, how much wind gets in, and what else you hear: wood that pops, a tent wall that flaps, logs that creak, a radio, a hot tub. The sounds are made in `src/audio.js` and stay quieter than a bite. `under(x, z, w, d)` puts soft shade under something on the floor, and `shell` puts it in the corners. All the shade in a house is one mesh. Keep both holes and the rod stand clear.

The pail also sells at the fish fry, and the money goes in the bank. The bank is `event.cash` in the save. It is the one balance for the fry, the bait shop and the Extravaganza, and it moves with the journal. Money on the bar is kept apart, and only that money can be lost on pull tabs. Each pull tab game has its own pictures, price, rule, odds and prizes in `src/data/tabs.js`, prices are in `src/data/shop.js`, the rules are in `src/fry.js`, and `npm run fry` checks all of it. Four more games are seasonal: Ho Ho Dough in December everywhere, Mush Money in January around Duluth, Sven & Lena in February up north, and Hopper Stopper in March by Lake Vermilion. Each has a `season` and a list of `lakes` in `src/data/tabs.js`, and it is on the rack only then and there. The date comes from `monthOf(store)` in `src/data/months.js`, which is mid January until something sets `store.month`. It is pretend money. Nothing in the game takes real money.

The month is on the main menu, beside the weather. There are four, and a new month starts a new day. Mid January is the usual game. Late December has thin, dark ice, shallow walleye and pike, few neighbors, and pop-up tents in place of the heaviest fish houses. Only the harbor is safe on Superior. Mid February has deep snow, half again as many fish houses, and eelpout on shallow rock and sand to spawn. Mid March has gray ice and meltwater, with perch, crappie and sunfish up shallow. Walleye are closed everywhere but Lake of the Woods, so fewer of them bite. A month changes which fish you meet and not how many. `src/data/months.js` has the dates, and `src/data/season.js` says what each month changes.

The weather changes what bites. Each kind of weather is a temperature, a wind, a cloud cover and a snowfall. Fish notice three things: how dim it is, how hard it blows and how cold it is for the hour. Each species has its own `sky` row in `src/data/species.js`. Walleye and crappie like it dim. Perch and bluegill like the sun. A fish that likes the sky shows up more often, feeds harder and rides higher off the bottom. A fish that does not sits low. No weather is good or bad for every fish. One kind holds for 9 to 15 minutes and takes two and a half to turn. The numbers are in `src/data/weather.js`, and `npm run weather` checks them. The weather never costs you anything: there is no cold, no forecast and no gear for it.

The look of the lake is made to be cheap, because phones run hot. `src/world/noise.js` works out the noise and the clouds once, at the start, so the sky needs one look at a picture for each pixel. `src/world/trace.js` holds what lies on the snow: long shadows, sled trails, boot prints and morning mist. The real shadow map only covers the ground around the hole. Everything farther off throws a flat shadow worked out from its outline, so a new thing on the ice needs a line of `shade.add(...)`. `snowy` in `src/world/atmo.js` lays snow on whatever faces up. Measure the drawing time before and after you add to any of this.

`wantFps` in `src/main.js` picks how often the game draws: 60 a second in a fight, on a ride or while you look around, 40 while you only jig on a fast screen, 30 while you wait and 20 on the main menu. It draws nothing when paused or behind a page, and it sleeps between frames. A new thing that moves fast needs a word there. The Frame rate setting also sets how sharp the 3D picture is (`sharpen` in `src/world/scene.js`).

There are three augers: gas, hand and electric. You earn the electric one by landing ten fish. `AUGERS` in `src/data/event.js` sets how fast each one cuts and how long the big fish stay close after it.

Changing spots starts a short snowmobile ride, about ten seconds. "Go right there" skips it. The ride is in `src/ride.js` and the machine is in `src/world/sled.js`. It is built the first time you ride.

The camera lives in `src/world/below.js`. It draws a second small scene into the `#lens` box, and it is only built the first time you use it. Each lake in `src/data/lakes.js` sets the color of its water and how far you can see with `water`. A spot can set `litter: 'wood'` for stumps in place of rocks.

## The Extravaganza

The Brainerd Jaycees Ice Fishing Extravaganza is a contest on Hole-in-the-Day Bay, on Gull Lake. Pick Gull Lake, then tap **Extravaganza** on the main menu. Buy a ticket, pick one of about 5,000 numbered holes, pack your sled and check in at the gate. The cannon fires at noon and again at 3 PM. Only your heaviest fish counts, and you have to get it to the weigh-in tent alive. A Standard event takes 30 real minutes from the parking lot to the awards, with 18 of them to fish. Quick takes 20 and Championship takes 45, with the same shares. The shares are in `STAGES` in `src/data/event.js`.

You can also practice on Friday, walk around as a guest, or try the Extravaganza Run. The Run has one hole, two lures, a little bait and cold hands. Every year has its own weather, ice, layout, crowd and prizes.

- `src/data/event.js` holds the calendar, rules, prizes, vendors, gear and speaker lines. Change the event here when the real one changes.
- `src/event` holds the contest. `contest.js` and `holes.js` have no graphics, and `npm run event` tests them. `play.js` is the part you play. `screens.js` draws the pages.
- `src/world/site.js` builds the bay and `src/world/crowd.js` draws the people.

Where the spec's systems live: ExtravaganzaManager, ContestantManager, NPCContestantSimulation, EventRulesEngine, EventLeaderboard and WeighInManager are in `contest.js`. EventCalendar and the year's prizes are in `calendar.js`. ContestAreaManager and FishingHoleAssignment are in `holes.js`. EventProgressionManager is `book.js`. EventRegistration, PrizeManager and EventVendorManager are pages in `screens.js`. EventAudioManager is part of `src/audio.js`.

The event's name, place and rules are real. Its sponsors, vendors, prizes, good causes and anglers are made up. Nothing in the game gives money to a real charity.

## Run it

```
npm install
npm run build      # writes dist/icebound.html
```

`dist/icebound.html` is one file with nothing beside it. Open it in a browser. It plays offline.

## Install it

**Android.** `tools/build-android.sh` writes `dist/icebound.apk`. It is a small native app around the same HTML file. It has no internet permission. The script's comments list what it needs.

**Keep how the Android app starts.** Versions 0.11.0 to 0.11.4 ran on a Galaxy S21+ with WebView 159 but showed a blank screen, while the same page drew fine in the phone's browser. 0.11.5 fixed it. It loads the page from its file, hides the system bars through the WebView, builds no shaders in the background, and does not fade the 3D picture in. Those changed together, so we don't know which one mattered. Do not bring the old way back as the default without trying it on a real phone. `WAYS` in `MainActivity.java` lists the ways to start. The app looks at its own screen after each start, and moves to the next way if it is blank. The save is kept by the app (`IceApp.get` and `IceApp.set`), not by the page.

**Turning the phone.** A phone closed the app when it was turned while the game loaded. 0.11.35 held the screen still with `setRequestedOrientation` in `onCreate`, and then every start stayed black on a Galaxy S21+, so that is out again. Touch nothing about the window or the way it faces before the picture is up. That may have been wrong, though: 0.11.36 had no hold and closed too, and then a fresh install of it opened. So something the app had saved may have been the cause.

**Starts that repair themselves.** `MainActivity.java` writes down that a start began, and clears it when the picture is up or the player leaves. If the next start finds it, the app closed. That start, and each way after a blank one, trusts less of what is saved: first it clears the drawing caches (`c`), then it opens on the plainest scene (`d`, `plainTrip` in `src/save.js`). The journal is never touched. Settings and the help screen list the failed starts with the trip each opened on, and what Android wrote about the app closing (`readStops`).

**Steam Deck.** `tools/build-deck.sh` writes `dist/deck/Icebound-SteamDeck.AppImage`. It wraps the same file with Electron. In Desktop Mode, make it executable and add it to Steam as a non-Steam game.

Each copy keeps its own journal. Settings, then "Move my journal", gives you a code to paste into another copy.

To ship an update, raise `version` in both `package.json` and `app/deck/package.json`.

## Menus

Each thing has one place, and it keeps that place on every lake and in every mode. Put a new button with its own kind. The test for every item is the name over it: if it does not belong under that name, it goes somewhere else. Do not put a link to one page at the bottom of another.

- **Main menu, right side:** where you fish. The lake, its red event button, and its spots.
- **Main menu, left side:** how you fish, then **Walk out and fish**, then one bar of pictures and words: Journal, Ranks, Gear, Town, Settings. What only Flag up needs (coffee and bait) is in one row that comes and goes.
- **Menu on the ice:** the two ways out are at the top, **Back to fishing** and **Main menu**. Then the places to go, then the same bar as the main menu with Rules in place of Town, and then the day's choices. An event hides what it does not allow (`.free` in `src/index.html`). The bar is always there.
- **Journal:** seven tabs. Fish, Log, Ranks, Challenges, Gear, Rules and Manual. `BOOK` in `src/main.js` lists them, and `open('ranks')` opens the journal at that tab. Everything about rank is under Ranks, with the points rank at the top.
- **Town:** two tabs, the bait shop and the pull tabs at the bar.
- **Settings:** Help, View, Sound and feel, and Your save.
- **Every page:** its name or tabs on the left and **Done** on the right. They stay put while the page scrolls. A page that ends in a choice keeps its buttons in view at the bottom.

## Perch Power Hour

A ten minute event in late March, off Ravens Point on Lake Winnibigoshish. Pick the lake, then tap the red button on the main menu. Two schools of perch go from hole to hole, and you follow them. Kids on their feet mean fish. Ten perch in the pail is a good day.

`src/data/perch.js` holds the numbers, `src/sim/schools.js` moves the schools, `src/event/perch.js` runs the day and `src/world/perchbay.js` draws it. `npm run perch` tests it. It runs on the lake with the id `winnie`, off its `ravens` spot.

## Survival

An optional day trip on Lake of the Woods or Upper Red Lake, from the red button on the menu. You leave the landing at 8 AM with limited gas, food, bait and lures, and three extra things you pick. Each day has one goal. Finish it and get back to the landing, and you win the day. Home without it is no win, but you keep the points and fish. If somebody has to fetch you, you lose both. The fishing is the same as everywhere else, and nothing here changes an ordinary day.

- `src/data/survival.js` holds the numbers, the packing list and the goals. Tune it here first. `TRIPS` holds the lakes. On Upper Red Lake, wind cracks the ice and closes the staked road.
- `src/sim/survival.js` holds the rules, with no graphics. A trip is plain data in `store.survival.open`, so it survives a closed app.
- `src/survive.js` is the part you play, and `src/world/thin.js` lays out the thin ice.
- `src/sim/way.js` lays out a ride and works out what a bad line costs. `src/world/way.js` draws the staked road and the flag you ride to. The snow moves along with the sled, so the ride has no edge.
- Warmth is one number from 1 to 0. Cold, wind, wet clothes and the ride take it away. Coffee, meals, the heater, a cooked fish and drilling by hand give it back. `S.leg` in a saved trip is a ride you quit in the middle.
- Blades, line and heater wear from 1 to 0 and are fixed in Camp. The numbers are `wear` and `fix` in `src/data/survival.js`. Nothing wears out in Casual play.
- `src/sim/reward.js` holds what a win gets you: a coat patch for each lake, a carved decoy for the fish house shelf, and a working painted decoy for winning every lake the hard way. The hard way is no heater and no hotdish, or three holes with blades you never sharpened. The patches and the carved decoy come from the gear in the save, so old wins count. `S.holes`, `S.honed`, `S.bare` and `store.survival.hard` track the hard way.
- `npm run survival` checks the rules and the save, and plays days with six kinds of bots. A careful one gets home, and a careless one does not.
- `npm run tips` checks which tips an old save already had, and that the save keeps them.
- `npm run pole` bends the pole under every pull and checks that it stays above the ice.
- `npm run second` checks that nothing covers the second hole or stands in front of it.

## Pike spearing

A dark house on Mille Lacs. It opens once you win Survival on both lakes. The game works that out from the gear each first win gives, so old wins count.

- `src/data/spear.js` holds the numbers. The size and count limits come from `src/data/limits.js`.
- `src/sim/spear.js` holds the rules, the decoy, the fish and the fines, with no graphics. `npm run spear` plays mornings with careful and careless bots on all three difficulties.
- `src/world/darkhouse.js` draws the hole and the room with the game's own renderer. `src/spearing.js` is the part you play.
- The spear flies along the line of sight, so it hits what is under the ring if the fish is still there. A deeper fish has longer to leave.
- A speared pike thrashes only while you pull, above Easygoing. Letting go for 0.15 seconds stops it. `THRASH` in the data file holds the times.
- `gate` in `darkhouse.js` turns the handle and the rope so they always come up through the opening, never through the boards or the ice.
- A speared fish can't go back. A pike over 30 inches, a walleye or a muskie costs money from the bank. What the bank can't cover is owed, and the page stays shut until it is paid.
- `OPEN_SPEAR=1 npm run build` makes a build with spearing already open, for trying it out. Never ship that build.

## Easygoing, Old Timer or Uff Da

Pick one on the main menu or the pause screen. You can switch at any time.

- **Easygoing** is where you start. A fish almost never gets off once it is hooked.
- **Old Timer** fish bite just as often, but they fight dirty. They may run several times in a row, swim at you to make slack, and dive when they see the light. No fish has to do any of it. Reel against a run and the hook tears out or the line parts. A late hook set barely holds. Pike and muskie chew the line. The rod nods and the phone buzzes just before a run, and now and then the nod is a bluff.
- **Uff Da** is Old Timer on a slow day. You catch a bit over half as many fish. A bite is over sooner, fish spook more easily, and they pull a bit harder. The water still wakes up after a long dry spell.

On Uff Da nobody calls a flag in Flag up. There are no words, sound, buzz, arrow or flag count, and the button says Run only while you look at a raised flag. Nothing blocks the view from the bucket to a tip-up, and the flat of each flag faces you. This is `hunt` in `src/data/hardness.js`.

The game does not call out every bite. Until you have landed three fish it always says "Fish on!". After that it does so for about one bite in three. The rod bend, the thump and the buzz come with every bite. The numbers are `TELL` in `src/data/hardness.js`. Turning off **Bite help** in Settings stops the words for all of them.

## Drag

The drag is how many pounds a fish must pull before the reel gives line. It starts at 3 lb on 8 lb line.

- A fish over about 1 lb runs harder than it swims, so a set drag slips and a stiff one does not. Panfish are easy on any setting.
- Reeling during a run locks the spool, and then the drag can't help.
- Every foot a fish pulls against the drag tires it.
- **Thumb** (Let out, during a fight) turns a run. The pull goes up and the drag holds 2.5 lb more. After about a second, longer for a big fresh fish, the fish turns: the run ends, the fish loses 9% of its strength, and for 2.2 seconds it reels in 1.7 times as fast. Letting up early keeps most of the progress. A thumb also holds the spool, so reeling with it on is slow. Fish of 1 lb or less don't need it.
- A run lasts up to 1.8 times as long when the reel lets it go. Cranking against it does not lengthen it.
- `src/sim/moods.js` makes each fight its own. A fish draws a mood when it is hooked: steady, sprinter, scrapper, sulker or sleeper. Each run then rolls its own length, strength and shape. `TRICKS` in `src/sim/fight.js` sets how often a fish runs again, swims at you, bluffs or dives, in Easygoing and above it. `npm run fightmix` checks that two fish of one size rarely fight the same way.
- Under 9 feet of line, a run pulls up to 30% harder, because a short line does not stretch.

The numbers are `DRAG` and `FEEL` in `src/sim/fight.js`. `Fight.call` picks the words under the tension bar, and `Fight.fit` picks the word in the drag box. `npm run drag` checks that a loose drag never tires a big fish, a tight one breaks off, a good one lands it, and small fish stay easy. In Flag up the same rules are called Grip and Squeeze.

The manual is the last page of the journal, and **See the controls** in Settings opens its Controls chapter. Its words are in `src/data/manual.js`. Change them when a mechanic changes.

`npm run rates [lake] [normal, old or uffda]` prints how often fish bite. `npm run fights` plays thousands of fights with careful and careless bots and prints how many fish get off.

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
| Thumb the spool, in a fight | Hold Thumb | LB | F |
| Look around | Drag sideways anywhere, or any way on the left side | Left stick | Right-drag, or A and D |
| Run (flag up) | Hold Run, drag to steer | Hold A or left stick, right stick to steer | Hold Space or W, A and D to steer |
| Walk (Extravaganza) | Hold Walk, drag to steer | Left stick | Hold W, A and D to steer |
| Extra buttons (Extravaganza) | Tap them | Y, B, View | G, C, T |
| Pause | Pause button | Menu | Esc |

## Layout

- `src/progress.js` holds catch ratings, points and angler ranks.
- `src/data` holds species, lakes, lighting, weather, coffee and the lines you say when a fish gets away. Tune the game here first.
- `src/sim/roam.js` moves the perch school on Big Winnie. It leaves after five to eight minutes, and moving to another of its spots finds it again. A lake turns this on with `roam` in `src/data/lakes.js`. `npm run roam` checks that moving pays.
- `src/box.js` says which lures and baits a player has. A lure or a bait with `extra` is not there at the start. Either it has a price in `TACKLE` in `src/data/shop.js`, or a challenge in `src/data/goals.js` has it in `wins`. A won one is not saved, because the done challenge is the proof. A `lake` on a bait keeps it on one lake: a spawn bag is only legal on Lake Superior. The extras work in Survival and in both events, except for smelt, which is over the contest's 4-inch limit. An extra should trade some fish for others and not catch more. `tools/ranks.mjs` and `npm run rates` use only the first five lures, so no rank asks for an extra. `npm run box` checks all of this.
- `src/data/bait.js` holds the baits and which fish take them. `rig` in `src/data/lures.js` puts a bait on a lure. A change of bait should change what bites, not how often. `npm run baits` prints both.
- `src/tips.js` keeps track of the tips you have had, so each one is said once per save and not once per start. New tips go through `tip(id, ...)` in `src/main.js` with an id of their own. If you change what a tip teaches, change its id too. Add the id to `ALL` too, for the count in Settings. The **Tips** switch turns them all off. Turning it on starts them over. The code that moves a journal leaves them out, because another device has other controls.
- `src/data/moves.js` holds the seven ways to work a lure, with the source for each. `move` in `src/data/species.js` says which one a fish wants, `src/sim/moves.js` scores what the rod is doing, and `commit` in `src/sim/fishSim.js` decides if a fish backs off. `jig` in `DIFFICULTY` sets how often: seldom on Easygoing, and most of the time on Old Timer and Uff Da. A fish that backed off comes back if the player finds its move in a few seconds. Bumping the bottom counts the touches of the last ten seconds and not the depth, so the player can lift or reel up after it. The second rod and the tip-ups don't count. `npm run moves` checks it.
- `src/thief.js` holds the jig thief: a big pike that bites off a tiny jig while you fish for panfish, and stays by that spot with it. Only a bigger lure, the second rod or a tip-up can catch it. Catch it and you get points and a mount for the fish house. There is one at a time, and none in the events. `npm run thief` tests it.
- Noise calls fish. Four hard pops of a spoon can bring a pike, and four hits on the bottom with a big lure can bring an eelpout after dark. `Lure.listen` hears it, and `callIn` in `src/sim/fishSim.js` answers. The fish takes the place of the next one due, so noise changes what you meet, not how many. `npm run thief` measures that too.
- `src/data/bartalk.js` holds what people say at the bar and the fish fry.
- `src/data/limits.js` holds what you may keep on each lake, from the 2026 Minnesota winter rules. Its `judge` is the only place that decides whether a fish is kept, released or turned in. The catch card, the pail, the fish fry, both events and the rules page of the journal (`src/rulebook.js`) all read it. The top of the file says where each rule was checked. Check it each March, and each December for Upper Red and Mille Lacs. `npm run limits` tests it, and `npm run limits x` prints every rule as the player reads it.
- `src/sim` holds the lure, fish behavior and the fight. It has no graphics code, so it runs in Node.
- `src/world` holds the 3D scene, built with three.js. All art is generated in code.
- `src/world/scenery.js` has two parts. The shore belongs to the lake and is built once. The place belongs to the spot and is built when the spot changes: islands, banks, rocks, reeds, neighbors, road and landmarks. Each spot's `scene` in `src/data/lakes.js` says what is there, and its `homes` says how many fish houses and tents it can hold in January, and the top of that file explains the fields. The ice road is a plowed lane with wooden stakes on both sides, and so is the staked road in Survival. Both use `stakeGeometry` in `src/world/trace.js`. The landmarks are in `src/world/marks.js`.
- `src/input.js`, `src/ui.js`, `src/audio.js`, `src/save.js` do what they say. All sound is synthesized, except the loons and the Extravaganza's crowd, cannon and anthem. Everything people say is text on screen. The loons are a public domain recording by the U.S. Fish and Wildlife Service. They call only at spots marked `loons` in `src/data/lakes.js`.
- `src/world/duluth.js` draws the Lift Bridge, the canal lights and the town, set out in real metres.
- `src/voice` holds those recordings. Its README says where each one came from. `npm run build` packs them in.
- `npm run balance` plays the simulation with bots and prints catch rates and fight lengths. Add a lake id, such as `npm run balance superior`.
- `npm run months` checks that January is untouched, that the other months differ in the right ways and fish about as fast, and that the date reaches the rules, the log and the journal code.
- `npm run rates` plays 20 minutes with a jig and a second rod on every spot, time and weather, and prints how often fish come. Add a lake id for one lake. The aim is about 10 fish in 20 minutes.

Lake depths and fish lists start from Minnesota DNR and Lake-Link pages, then bend to suit the game. Spot names are made up, except the bays on Lake Minnetonka. The state outline is US Census boundary data.

Fish Lake, Rice Lake, Pike Lake and Lake Superior are held to real facts. `dow` in `src/data/lakes.js` is the state's number for each water. Their fish follow state surveys, and `npm run lakes` checks their kinds, depths and rules. **See the lake** on the lake map shows a true outline of any lake, with towns, dams or landings. The outlines are in `src/data/charts.js`. `tools/charts.py` draws them from US Geological Survey data, which is in the public domain. The shore is real. Spots sit where a state or NOAA survey has their depth, or on a printed depth of NOAA chart 14999 on Lake of the Woods. Upper Red has no state survey, so its spots are rougher. The dashed line on it is the edge of the water open to anglers with a state license. `npm run lakes` checks that every lake has a chart with every spot on it. Nobody publishes ice thickness for Fish, Rice and Pike Lakes, so `tools/ice.py` works it out from Duluth's daily temperatures. `hear` in `src/data/lakes.js` sets what each lake sounds like.

The National Park typeface is under the SIL Open Font License 1.1. See `src/vendor/OFL.txt`.
