import { DIFFICULTY } from '../sim/fishSim.js';

// The manual, a page of the journal. Each chapter is a list of short entries: a heading, a few plain
// sentences, and sometimes a tension bar drawn as { line, drag, hot } in percent of what the line holds.
// Words in braces, such as {reel}, turn into the player's own buttons from BUTTONS.
export const BUTTONS = {
  touch: { reel: 'Reel', out: 'Let out', thumb: 'Thumb', act: 'the orange button', set: 'Swipe up fast, or tap Set hook', rod: 'Drag up and down on the right side', pop: 'Drag up fast on the right side, then back down', pound: 'Drag up on the right side, then back down until it thumps', drag: '− and +', two: 'Tap Second rod', view: 'the button by the flasher', lure: 'Tap a lure' },
  pad: { reel: 'X', out: 'LB', thumb: 'LB', act: 'A', set: 'Press A', rod: 'Use the right stick', pop: 'Push the right stick up fast, then let go', pound: 'Push the right stick up, then all the way down', drag: 'LT and RT', two: 'Press Y', view: 'the View button', lure: 'Press LT or RT' },
  keys: { reel: 'R', out: 'F', thumb: 'F', act: 'Space', set: 'Press Space', rod: 'Drag the mouse, or hold W', pop: 'Press W, then let go', pound: 'Hold W, then hold S', drag: 'Q and E', two: 'Press G', view: 'T', lure: 'Press Q or E' }
};
export const MANUAL = {
  basics: { name: 'Basics', items: [
    ['Get a line down', 'Hold {act} to drill. Skim the slush, then drop your jig. It stops on the bottom. Reel up a foot or two, because most fish swim just above it. From there, lower the rod all the way and the jig still touches bottom.'],
    ['Jig, then wait', '{rod} to lift the jig, and let it fall. Do that a few times. Then hold still. Most fish hit on the pause.'],
    ['Set the hook', 'A nibble is a light tap. Hold still for it. A strike is a hard pull. {set}. Too soon or too late, and you miss. The game calls out your first few bites. After that it calls out about one in three. For the rest, watch the rod tip bend, listen for the thump, and feel for the buzz.'],
    ['Bring it up', 'Hold {reel} to reel. Stop when the fish runs. At the hole, use {act} to land it. A big fish that is still fresh will bolt, so tire it first.']
  ] },
  drag: { name: 'Drag', items: [
    ['What drag does', 'Drag is how hard a fish must pull before your reel gives it line. Set it to 3 pounds, and the line slips out when the pull goes over 3. The line slips so that it doesn’t break. Change the drag with {drag} during a fight.'],
    ['Read the bar', 'The blue is the pull on your line. The white mark is your drag. The red end is where the line starts to give. Keep the white mark out of the red.', { line: 40, drag: 45 }],
    ['Too loose', 'The fish takes a lot of line and hardly tires. When the bar says the drag is slipping, tighten it.', { line: 15, drag: 15 }],
    ['Too tight', 'A big fish runs, the drag can’t slip, and the line breaks. Loosen it.', { line: 88, drag: 93, hot: true }],
    ['No two fights alike', 'Every fish has its own way to fight, and you can’t tell which until it is on. Some make one long run. Some make short runs, one after another. Some stay down and pull. Some come up easy and then wake up. A run can also start hard and fade, or start soft and build.'],
    ['Let it run', 'Stop reeling when a fish runs. Reeling locks the spool, and then the drag can’t help you. A run is good for you. Every foot of line it pulls against the drag tires it.'],
    ['Thumb the spool', 'When a fish runs, the button lights up. Stop reeling and hold {thumb}. The pull goes up and the ring fills. When the ring is full, the fish turns and comes your way. Reel fast, because for two seconds it comes in much quicker. If the pull reaches the red, let up, then press again. The ring drains slowly.'],
    ['When not to thumb', 'Your thumb holds the spool, so let up before you reel. A lower drag leaves more room for your thumb. At 3 pounds you can lean on most fish. At 6 pounds a big one can break you off.'],
    ['Near the hole', 'A long line stretches and softens a run. A short line doesn’t. A good fish pulls harder in the last 9 feet, so loosen the drag a little as it comes up.'],
    ['One good fight', 'Start near 3 pounds. When it runs, let go of the reel and thumb the spool. When it turns, reel hard. Tighten the drag as it tires. Loosen a click or two near the hole. Perch and other small fish can’t pull that hard, so just reel them in.']
  ] },
  lures: { name: 'Lures', items: [
    ['Jig for the fish you want', 'Fish don’t all like the same jigging. Walleye want a lift and a wait. Perch want a small quiver and a dead stop. Lake trout want to chase. The Fish page in the journal says how each one likes it. Watch the finder. If a fish comes in and then backs off, change what you do, and it may come back. In Easygoing, fish hardly mind. In Old Timer and Uff Da, the wrong way costs you close to half of them.'],
    ['Change your lure', 'Reel all the way up. {lure}. Each fish has its favorite. Tiny jigs are for perch and panfish. Rattles and swimming minnows call bigger fish.'],
    ['Bait box', 'Some lures take bait. Open the bait box while your line is up. New bait changes what bites.'],
    ['More lures and bait', 'You start with five lures and nine baits. The bait shop in town sells three more of each. You earn two more of each from challenges. The Gear page in the journal shows them all, and how to get the rest. A new lure is not better than the old ones. It is better for some fish and worse for others.'],
    ['Baits with rules', 'Minnesota lets you use a spawn bag only on Lake Superior, so it stays in your box on other lakes. A smelt is too long for the Extravaganza. A plastic tail has to move, so it is not for the second rod.'],
    ['Second rod', 'It fishes by itself in its own hole. When it gets a bite, grab it. {two}.'],
    ['Call a pike', 'Four hard pops can call a pike. Use the gold spoon or the rattle spoon, and let your line down. {pop}. That is one pop. Do four within 10 seconds, and don’t reel. Then go easy and watch. At best it works half the time. If no pike comes, wait two minutes and try again.'],
    ['Call an eelpout', 'Pound the bottom after dark. That means you let the lure hit the bottom of the lake, over and over. Use the gold spoon, the rattle spoon or the bright jig. Hold {out} until the lure is down. {pound}. You hear a thump when it hits. Get four hits within 12 seconds. If an eelpout comes to look, keep pounding. At best it works half the time. If none comes, wait two minutes and try again.']
  ] },
  finder: { name: 'Finder', items: [
    ['Flasher', 'The top of the dial is the ice. Follow it clockwise to the bottom, which is brown. The thin white line is your lure. Colored bars are fish. Blue is weak, yellow is stronger, and red is strong.'],
    ['Use it', 'Keep your lure just above the fish. If a bar moves up toward your lure, a fish came to look.'],
    ['Underwater camera', 'Use {view} to change from the flasher to the camera. It shows the lure and any fish close by.'],
    ['Weather and light', 'Weather and time of day change what bites. Walleye and crappie like it dim. Perch and bluegill like the sun. No weather is bad for every fish.']
  ] },
  flags: { name: 'Flag up', items: [
    ['Four tip-ups', 'Sit by your bucket and watch. When a flag pops, run to it. The longer you take, the more line the fish has.'],
    ...(DIFFICULTY.uffda ? [['Flags on Uff Da', 'Nothing tells you that a flag is up. There are no words, no sound and no marker. Look around for an orange flag, face it, and run.']] : []),
    ['Fight by hand', 'A tip-up has no reel. You pull the line in with your hands. Your grip works like drag, and Squeeze works like a thumb on the spool.'],
    ['Coffee', 'Dark roast makes you quick and shaky. Decaf does nothing. Kahlúa makes your arms strong and your feet wander.']
  ] },
  keeping: { name: 'Keeping', items: [
    ['Keep it or let it go', 'Good eaters make a supper. A good supper pays more points on your next trip. Let the big ones go, and that lake gets better.'],
    ['Limits', 'The card tells you if you may keep a fish. Some limits count every lake you fished that day. Tap Rules to see them all.'],
    ['Look up the rules', 'Out on the ice, tap Menu, then Rules. The page shows your lake first, and you can pick any other.'],
    ['Start a new day', 'Your limits start over when you sleep. Tap See your day on the main menu.'],
    ['Easygoing or Old Timer', 'In Easygoing, a hooked fish rarely gets off, and it has few tricks. An Old Timer fish has more of them. It may run once, or run three times in a row. It may swim at you. It may dive at the hole once, twice or not at all. The rod tip nods just before most runs, and now and then the nod is a bluff. The hook can tear out, so the red comes sooner. Pike chew the line, so watch the white mark creep toward the red.'],
    ...(DIFFICULTY.uffda ? [['Uff Da', 'The hardest way to fish. You get fewer bites, the fish spook easily, and they fight a little harder than Old Timer fish. Nobody calls the flags on your tip-ups, so you have to look for them.']] : [])
  ] },
  survival: { name: 'Survival', items: [
    ['One day, out and back', 'Survival is on Lake of the Woods and Upper Red Lake, under the red button in the menu. You leave the landing at 8 in the morning with a goal for the day, gas, bait, lures, a hot meal and a thermos of coffee. The clock runs while you fish. A whole day is about 15 minutes.'],
    ['How you win', 'Every day has one goal, such as five walleye or sauger. Finish the goal and get back to the landing, and you win the day. The corner of the screen counts for you. Tap Goal there, or open the menu, to see the whole goal. Only fish you keep count. A win pays half again the points and $30, and your first win on each lake gets you new gear.'],
    ['Prizes', 'Each lake you win gives you a patch for your coat. Your first win also gives you a carved decoy for the shelf in your fish house. Win on both lakes and pike spearing opens.'],
    ['The hard way', 'Win on both lakes the hard way, and you get a rare painted decoy that calls the biggest pike in spearing. There are two hard ways. Leave both the heater and the hotdish at home, or drill at least 3 holes and never sharpen your blades. Each lake can be won either way. Tap Goal to see how today stands.'],
    ['How you lose', 'If you get home without the goal, it is not a win, but you keep your points and fish. If you get too cold, call for help, or are still out at 6:30 PM, you lose the day’s points and fish. Your gear and your journal are always safe.'],
    ['Gas', 'Miles of gas run the sled and the heater. A hole with the gas auger takes 2 miles. The hand auger takes none. The corner of the screen shows how much gas the road home needs. Wind and heavy snow make it more.'],
    ['Steering', 'You steer the sled the whole way. The compass at the top shows where you are pointed, and the orange mark shows where you want to go. Look for the tall orange flag. Every extra mile burns gas, daylight and warmth. If the tank runs dry, you go on by foot, and that is slow and cold.'],
    ['Two ways across', 'The staked road is safe, and longer. Stay between the stakes, because deep snow is slow and burns more gas. Straight across saves gas, but you find your own heading, and the dark patches are thin ice. Steer around them. If you break through, you lose warmth, gas and half your bait, and you are soaked. The ice chisel puts flags where it is safe.'],
    ['Wind on Upper Red', 'The rides are short there, but the lake is wide open. An hour of hard wind cracks the ice and closes the staked road. Then the only way home is straight across, over thin ice. The road opens again about two hours after the wind drops. Listen to the radio in Camp.'],
    ['Stay warm', 'The warmth bar in the corner shows how you are doing. At the end of it, the trip is over. Cold hands make a fish harder to fight. Open Camp to eat, to use the heater, to hear the radio, and to ride.'],
    ['Coffee', 'Tap Coffee at the hole, or drink it in Camp. A cup warms you a little, and then the cold bites half as hard for up to 45 minutes. One cup works at a time. The thermos cools all day, so a cup in the morning does twice as much as a cup at dusk.'],
    ['Wet clothes', 'If you break through the ice, wet clothes nearly double how fast you lose heat. They take about four hours to dry on you, or less than one by the heater. If you packed dry clothes, change in Camp.'],
    ['Cook a fish', 'With the heater on, you can cook a fish from your pail in Camp. It warms you as much as a meal, and it takes about 20 minutes. The fish still counts toward your limit, but not toward your goal.'],
    ['Work', 'Drilling a hole by hand warms you up. It is slower than the gas auger, and it saves 2 miles of gas.'],
    ['Gear wears out', 'Three things wear on a Survival trip. Drilling dulls your blades, so the next hole is slower and burns more gas. Fish fray your line, and a frayed line breaks sooner. Big fish, pike and time in the red fray it most. The heater soots up and goes out, faster in the wind. Camp shows how each one is doing.'],
    ['Fix it on the ice', 'You can fix all three in Camp. It costs daylight, about 5 to 15 minutes each. A tool roll cuts that to a third. Fix the line before you go after a big fish, and the blades before you drill again. Every trip starts with good gear.'],
    ['Quit any time', 'You can save and leave in the middle of a ride. You come back on the sled, where you were.']
  ] },
  spearing: { name: 'Spearing', items: [
    ['How you unlock it', 'Win a Survival day on Lake of the Woods and on Upper Red Lake. Then go to Mille Lacs and tap Pike spearing in the menu.'],
    ['The painted decoy', 'It is a prize. Win Survival on both lakes the hard way, and it is on the spearing page with the other decoys. The Survival pages say how.'],
    ['Work the decoy', 'Slide your thumb on the round pad, and the decoy swims that way. Tap the pad to tug it. The bar above the pad shows how hard you work it. With no pike close, work it hard to call one in. When a pike comes close, part of the bar turns green. Keep the white mark in the green to hold the pike. In the gray it gets bored, and in the orange you scare it.'],
    ['Throw the spear', 'Drag on the water to move the spear, or tap where you want it. Ease it over, because fast hands scare fish. Aim just behind the head, then throw. Hold Pull to bring the pike up.'],
    ['Judge the size', 'You can’t put a speared pike back. The decoy is 10 inches long, so a pike longer than three decoys is over 30 inches and over the limit. Let it swim and you get points for the good call.'],
    ['Fines', 'A fine comes out of your bank. The first is $50, the next is $100, and then $150. A muskie costs double. Three fines end the morning. If the bank can’t cover a fine, the warden keeps your spear until you pay the rest.'],
    ['How hard', 'In Easygoing, pike give you time and stay on the spear. In Old Timer, they scare easily, and a speared pike thrashes when you pull. Let go of Pull and it quits right away. Then pull again. If you hold on, it tears loose. In Uff Da, few pike come by.'],
    ['The season', 'Spearing ends on the last day of February. Speared pike count toward your limit for the day, and you can sell them at the fish fry.']
  ] },
  controls: { name: 'Controls', items: [] }
};
