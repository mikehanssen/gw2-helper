import type { SubStep } from '@shared/legendary/tracker-types.ts'

/**
 * Collection items in achievement bit order, generated from /v2/achievements, /v2/items, /v2/skins and
 * /v2/minis. Instructions and nearest waypoints come from the GW2 wiki collection tables; text-only bits
 * use the achievement category icon. Verified on 2026-12-04.
 */

const RENDER = 'https://render.guildwars2.com/file/'
const WIKI_IMAGES = 'https://wiki.guildwars2.com/images/'

export const TOKEN_COLLECTOR_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Token 1 · Infernal Cape',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      "At the bottom of the east-south-east (4 o'clock) lava fall, there is a small alcove you can enter (to the right of the flow, looking at it from the water) containing a tunnel to the token.",
    tip: "Nearest: Destruction's Maw.",
    wikiPath: 'Token_Collector'
  },
  {
    bit: 1,
    name: 'Token 2 · Burning Grotto',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction: 'From token #3, climb upwards and along a narrow piece of rock to a nearby ledge.',
    tip: 'Nearest: Observation Outpost.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 2,
    name: 'Token 3 · Burning Grotto',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      'From the northern exit, head south into the cavern (and slightly up to the left) until you reach a Datamagic Camera near a lava flow in an alcove. Climb past the lava flow onto the shelf.',
    tip: 'Nearest: Observation Outpost.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 3,
    name: 'Token 4 · Burning Grotto',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      'Face south at the bottom chamber and walk towards the wall. There is a crack facing west and the token is inside.',
    tip: 'Nearest: Furnace Chamber.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 4,
    name: 'Token 5 · Smoldering Inlet',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      'In an alcove facing east to the north east of the point of interest (near where the rock changes color on the map).',
    tip: 'Nearest: Magma Outlet.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 5,
    name: 'Token 6 · Lava Flats',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      'Approach from the western side of the outlet and look into the lava cave. To get to the token, glide down from the ledge above.',
    tip: 'Nearest: Lava River.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 6,
    name: 'Token 7 · Fractured Caldera',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      "Starting from Quickk's Retreat, head east to the end of the rock and then north towards the inside of the volcano. In the wall of the volcano, there will be a dip – go to the left of the tunnel and drop through a small hole. This takes you into a cave with the token.",
    tip: "Nearest: Quickk's Retreat.",
    wikiPath: 'Token_Collector'
  },
  {
    bit: 7,
    name: 'Token 8 · Smoldering Inlet',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction: 'Go slightly north of the lava flow, up two shelves of rock, and through the (narrow) middle opening.',
    tip: 'Nearest: Magma Outlet.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 8,
    name: "Token 9 · Caliph's Steps",
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      'Right next to a tablet location, just take the entrance left to it to find it at the back of the little cave.',
    tip: 'Nearest: Twin Skulls.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 9,
    name: 'Token 10 · Burning Grotto',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      "This is on the shelf just below the highest updraft on the west side of the chamber. Approach the wall clockwise and head through a narrow gap. (Kill the Molten Dominator to make the chamber's updrafts appear, or use a mount to climb to the top of the outside of the chamber.)",
    tip: 'Nearest: Furnace Chamber.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 10,
    name: 'Token 11 · Smoldering Inlet',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      'Head south-south-east from where the lava flow meets the sea, to slightly over halfway towards the rocky outcropping. Swim down and go through a small entrance near the seabed.',
    tip: 'Nearest: Magma Outlet.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 11,
    name: 'Token 12 · Osprey Pillars',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction: 'Southwest side of the island, just under the cliff edge.',
    tip: 'Nearest: Osprey Aeries.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 12,
    name: 'Token 13 · Performance Field',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      "After successfully finishing the [Group Event] Protect the slublings from the sloth queen (80) event, quickly run into the Sloth Queen's quarters and enter a crack in the south wall next to some hay. Anyone standing on the token will not get kicked out of area when its gate closes.",
    tip: "Nearest: Sloth Queen's Showground.",
    wikiPath: 'Token_Collector'
  },
  {
    bit: 13,
    name: 'Token 14 · Infernal Cape',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      'From the left ear of the northwestern skull, glide down and through the cheek. The token is hidden behind the higher lava fall inside the skull.',
    tip: 'Nearest: Asuran Beachhead.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 14,
    name: 'Token 15 · Fractured Caldera',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      "It is located to the northwest of Quickk's Retreat, up two layers. Use the Thermal Tube slightly west of the point of interest and activate your glider mid-air, then face north-east. There are two pirate skritts on a rock shelf above. Head around the rock northwards and drop into the large crevice to your left (west). Then jump up on the rightmost corner of the rubble to climb over and locate the token behind it.",
    tip: "Nearest: Quickk's Retreat.",
    wikiPath: 'Token_Collector'
  },
  {
    bit: 15,
    name: 'Token 16 · Infernal Cape',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      'The underwater cave entrance is in the middle of the body of water to the west of Asuran Beachhead. Search for a pile of rocks west of the peninsula; on its east side is a shelf on ground level which you have to dive under from above. Dive directly downward from the location marked as Cave Entrance in the image to find the tunnel (underwater view). Consider trying for #39 next as you can continue on from here.',
    tip: "Nearest: Destruction's Maw.",
    wikiPath: 'Token_Collector'
  },
  {
    bit: 16,
    name: 'Token 17 · Skritt Anchorage',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      "The crow's nest of The Dread Shiny Point of Interest has a token. It is only accessible by air – use the ley line updraft nearby or a mount to get up to it.",
    tip: 'Nearest: The Dread Shiny.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 17,
    name: 'Token 18 · Burning Grotto',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      'Go to the very south of the island. Just east of the sandbar with basilisks, the first cove with a rock face has the underwater cave entrance. Note that there is also a cave in front of and on the sandbar where the token can be seen but not reached. The image shown is after having swam underwater. To get to the pool of water inside the cavern, dive in the shallow water to the east of the eastern most finger of the five southeast pointing finger-inlets of Burning Grotto. Tokens #18, #35, and #19 are in adjacent caves.',
    tip: 'Nearest: Furnace Chamber.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 18,
    name: 'Token 19 · Burning Grotto',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      'From token #35, head to the next nook to the east(counter-clockwise), swim under the ledge to get to a small cave chamber. On the north side, slightly underwater, is a gap leading to the token. Tokens #18, #35, and #19 are in adjacent caves.',
    tip: 'Nearest: Furnace Chamber.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 19,
    name: "Token 20 · Caliph's Steps",
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction: "Caliph's Steps: Next to the magma fall at the sealed entrance.",
    tip: 'Nearest: Sealed Entrance.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 20,
    name: 'Token 21 · Bleeding Pulpit',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      "Not the wall of the pedestal itself but the lava rock circle around it. From the large, flat plateau north of the Pedestal of Flames and west of the Asura researchers, the entrance is between the first two stone spikes to its west (or counter clockwise if you're looking form the Pedestal of Flames). There's a narrow, but deep and twisting crevice with two short forks, one leads to the coin the other is a dead end.",
    tip: 'Nearest: Pedestal of Flames.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 21,
    name: 'Token 22 · Fractured Caldera',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      'From the point of interest, go north into the volcano and towards the lava lake. At the lava lake, go south and follow the lava river through a cave – the token is on a ledge near the easternmost bend, close to the entrance.',
    tip: "Nearest: Quickk's Retreat.",
    wikiPath: 'Token_Collector'
  },
  {
    bit: 22,
    name: 'Token 23 · Sopor Titanum',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      'Inside the jumping puzzle (note that #25, #29, and #31 are also inside the jumping puzzle but earlier, you might want to start with them), starting from the point just before the final long glide, after the fifth Refreshing Mist (which provides the buff Checkpoint 4), glide to the northeast onto the wall connecting Sopor Titanum with the west side of Fractured Caldera (see image). There will be a hole. Glide on your way down the hole to land on the ledge with the token. Token #23 is just below this one, on the floor. PLEASE NOTE: Going after this token will cancel your refreshing mist buff for the Skip up the Volcano jumping puzzle. It is recommended to complete the jumping puzzle first if you want the chest and achievement. Tokens 23 and 24 can also be reached with the skyscale from the top of the ruins west side of Fractured Caldera, using Bond of Vigor and Bond of Faith and gliding west to crags and following crags south west. See these two images: map and entrance.',
    tip: 'Nearest: Chalice of Tears.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 23,
    name: 'Token 24 · Sopor Titanum',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      "Inside the jumping puzzle (see #23). Token #23 and #24 are in the same cave. #24 is on a ledge that you have to land on from above, token #23 is on the floor in a corner. Note: Other than using a form of portal; there's no way to get back up from the floor and the cave exit takes you out of the jumping puzzle. Order for Sopor Titanum: 25, 29, 31, 23 & 24. PLEASE NOTE: Going after this token will cancel your refreshing mist buff for the Skip up the Volcano jumping puzzle. It is recommended to complete the jumping puzzle first if you want the chest and achievement.",
    tip: 'Nearest: Chalice of Tears.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 24,
    name: 'Token 25 · Sopor Titanum',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      'At the start of the jumping puzzle, before the first Refreshing Mist with the Checkpoint Start effect, immediately after dropping down to the lava river (the first arrow in this image), jump northwest into a hidden cave. The inside does not apply stacks of Burning. Order for Sopor Titanum: 25, 29, 31, 23 & 24.',
    tip: 'Nearest: Chalice of Tears.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 25,
    name: 'Token 26 · Shipwrecked Beach',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      "On top of the rock spire between Titan's Perch and Castaway Circus Vista. You can use the Thermal Tubes starting at Quickk's Retreat and gliding or a flying mount to get to the token.",
    tip: "Nearest: Ivy's Circus Spectacular.",
    wikiPath: 'Token_Collector'
  },
  {
    bit: 26,
    name: 'Token 27 · Infernal Cape',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      "On one of the horns above Destruction's Maw Point of Interest. Accessible through a Thermal Tube at the top of updrafts formed in the Furnace Chamber after the defeat of the Molten Dominator. Alternatively reachable by climbing up the southern side of the volcano, using the Springer mount.",
    tip: "Nearest: Destruction's Maw.",
    wikiPath: 'Token_Collector'
  },
  {
    bit: 27,
    name: 'Token 28 · Shipwrecked Beach',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction: 'Under the Northeast hut in the back.',
    tip: "Nearest: Ivy's Circus Spectacular.",
    wikiPath: 'Token_Collector'
  },
  {
    bit: 28,
    name: 'Token 29 · Sopor Titanum',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      'Inside the jumping puzzle (#25 is also in the jumping puzzle and comes before this one, you might want to start with it), between the second and third Refreshing Mist (which provide buff Checkpoint 1 and Checkpoint 2 respectively). After the second long glide. To the right, after landing, are three Lava Elementals, the token is around on the left. Order for Sopor Titanum: 25, 29, 31, 23 & 24.',
    tip: 'Nearest: Chalice of Tears.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 29,
    name: 'Token 30 · Skritt Anchorage',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      'Requires doing the story step Igneous Breach to befriend the skritt, allowing you to enter the main hut. Take the token on the ground near Rhoban.',
    tip: 'Nearest: Rock Face Scratch.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 30,
    name: 'Token 31 · Sopor Titanum',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      'Inside the jumping puzzle (#25 and #29 are also in the jumping puzzle and both come before this), next to the fourth Refreshing Mist (which provides the buff Checkpoint 3), there is a hole you can drop down onto with this token, you may need to glide to get into it. You cannot get back out of this hole without teleporting. Order for Sopor Titanum: 25, 29, 31, 23 & 24. PLEASE NOTE: Going after this token will cancel your refreshing mist buff for the Skip up the Volcano jumping puzzle. It is recommended to complete the jumping puzzle first if you want the chest and achievement.',
    tip: "Nearest: Titan's Perch.",
    wikiPath: 'Token_Collector'
  },
  {
    bit: 31,
    name: "Token 32 · Caliph's Steps",
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      "At the base of the slope leading up to Caliph's Steps Vista, there is a Mursaat Lore Tablet. To the right is the entrance to a grotto behind the shelves, drop in, turn around, then glide to a ledge on the back wall. Token does not vanish after it is collected.",
    tip: 'Nearest: Sealed Entrance.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 32,
    name: "Token 33 · Caliph's Steps",
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      "Requires Lean Techniques for the forward speed. Starting the same way to #32, at the base of the slope leading up to Caliph's Steps Vista, there is a Mursaat Lore Tablet. To the right is the entrance to a grotto behind the rock shelves. This time glide forward to the rocks in purple light, then land below where two rock platforms meet over a gap that leads to the large room underneath. The token is on a high ledge at the back of this room. It is important to maintain height in the next glide in order to land on the high ledge underneath. This can take several attempts, and there is no way to climb back up after falling to the floor. Skills like Portal Entre / Portal Exeunt, Spectral Walk / Spectral Recall, Summon Flesh Wurm / Necrotic Traversal, Prepare Shadow Portal / Shadow Portal, or using a Prototype Position Rewinder will help. From the edge of the lower platform, jump forwards and glide through the gap, immediately turning to the right and holding forwards for the boost, all the way to the ledge, landing on the right side of it almost where it meets the wall. You should be touching the ceiling as you glide in from the hole. Try not to touch the right wall, as moving that far right will mean less height to make the ledge.",
    tip: 'Nearest: Sealed Entrance.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 33,
    name: "Token 34 · Caliph's Steps",
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction: 'In the nose of the east skull. You might also grab #38 at the same time.',
    tip: 'Nearest: Twin Skulls.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 34,
    name: 'Token 35 · Burning Grotto',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      'From token #18, head to the next nook to the east(counter-clockwise), then swim to the back. Tokens #18, #35, and #19 are in adjacent caves.',
    tip: 'Nearest: Furnace Chamber.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 35,
    name: 'Token 36 · Burning Grotto',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      "Go to the rocky platform to the east of the top of the chamber. Through a gap, you can go down to another platform just below, and then through an even smaller gap to the token. (Kill the Molten Dominator to make the chamber's updrafts appear, or use a mount to climb to the top of the outside of it).",
    tip: 'Nearest: Furnace Chamber.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 36,
    name: 'Token 37 · Burning Grotto',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      'Northwest of the Thermal Tube, go down two large layers of rock to a platform with a Death-Touched Destroyer and a steep drop. Turn around to face the shallow rock below the previous layer, and go down a small entrance to the left of it.',
    tip: 'Nearest: Furnace Chamber.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 37,
    name: "Token 38 · Caliph's Steps",
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction: "In a small crevice below the west skull's right eye socket.(Left side if you are facing it head on)",
    tip: 'Nearest: Twin Skulls.',
    wikiPath: 'Token_Collector'
  },
  {
    bit: 38,
    name: 'Token 39 · Bleeding Pulpit',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction:
      "Use the low northern Thermal Tube and glide to the northern side of Destruction's Maw. In the western nook of the lower shelf, there is a small hole in the floor. (You can use a skyscale to reach the shelf with the nook, bypassing the thermal tube.) Glide or jump into the hole and immediately glide south, the token is on a ledge close to the ceiling. You can also see the token by looking up from the floor of the crevice where you land, which may help in getting your bearing. An easier method is to rise to the surface from token #16, and do a short jumping puzzle that in the end just lets you walk onto the token's ledge without the need for precision gliding.",
    tip: "Nearest: Destruction's Maw.",
    wikiPath: 'Token_Collector'
  },
  {
    bit: 39,
    name: 'Token 40 · Ashen Skerries',
    iconUrl: `${RENDER}FF6CE1381E924D445715A0A4D0085EE1A8F92F25/1494333.png`,
    instruction: 'Slightly north of the Karka Hatchery Point of Interest.',
    tip: 'Nearest: Karka Hatchery.',
    wikiPath: 'Token_Collector'
  }
]

export const CIN_BUSINESS_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Shipping Orders',
    iconUrl: `${RENDER}0DD50C0496765C6395BE623D3E0FA97CD6190649/65711.png`,
    instruction: 'Found in Lakeside Bazaar.',
    wikiPath: 'Shipping_Orders'
  },
  {
    bit: 1,
    name: 'White Mantle Rations',
    iconUrl: `${RENDER}EB78371F9DADA4A130EDBD0D192D320402370F47/433656.png`,
    instruction: 'Carried by White Mantle forces.',
    wikiPath: 'White_Mantle_Rations'
  },
  {
    bit: 2,
    name: 'Warm Animal Pelt',
    iconUrl: `${RENDER}0B10F83192919E5CF4C3A5B291BC057607C8C097/66500.png`,
    instruction: 'Found in the Harvest Cascades.',
    wikiPath: 'Warm_Animal_Pelt'
  },
  {
    bit: 3,
    name: 'Tower Shard',
    iconUrl: `${RENDER}A52545446DC607E26CC39AB90F10003BABC4B473/1423827.png`,
    instruction: 'Found in Watchtower Cliffs.',
    wikiPath: 'Tower_Shard'
  },
  {
    bit: 4,
    name: 'Cord of Stolen Wood',
    iconUrl: `${RENDER}576ED6A37FA1130DDD230D5D0E0D80484E25260C/220466.png`,
    instruction: 'Carried by Bandit Spirits in Doric Lumber Yard.',
    wikiPath: 'Cord_of_Stolen_Wood'
  },
  {
    bit: 5,
    name: 'Quaggan Food',
    iconUrl: `${RENDER}67B96EB0AAC8B63B025464247EA803701C637058/63117.png`,
    instruction: "Found near Saidra's Haven.",
    wikiPath: 'Quaggan_Food'
  },
  {
    bit: 6,
    name: 'Fancy Greatsword',
    iconUrl: `${RENDER}F04D5F110B62650F07352556AA1065BE6E3E0ECE/65625.png`,
    instruction: "Found in Doric's Landing.",
    wikiPath: 'Fancy_Greatsword'
  },
  {
    bit: 7,
    name: 'Fishing Supplies',
    iconUrl: `${RENDER}077FA8A55003E5E6112E05C7BE74CFE7D5B7CC46/66764.png`,
    instruction: 'Found in New Loamhurst.',
    wikiPath: 'Fishing_Supplies_(trophy)'
  },
  {
    bit: 8,
    name: 'Lost Locket',
    iconUrl: `${RENDER}6BBDDFC94C6DFAC00C400EA7E56739E769050AB9/66845.png`,
    instruction: "Found in Watcher's Hollow.",
    wikiPath: 'Lost_Locket'
  },
  {
    bit: 9,
    name: 'Magic-Imbued Peach Core',
    iconUrl: `${RENDER}DD80F9B2A1B22E1737DCB19DF97BBE5915120393/1633935.png`,
    instruction: "Found in Watcher's Hollow.",
    wikiPath: 'Magic-Imbued_Peach_Core'
  },
  {
    bit: 10,
    name: 'Pearl Shell',
    iconUrl: `${RENDER}F1DF5DC3BA2BDD684006A1FC73F647EB587F6D26/1205364.png`,
    instruction: 'Found in Eastern Divinity Reservoir.',
    wikiPath: 'Pearl_Shell_(trophy)'
  },
  {
    bit: 11,
    name: 'Bloodstone-Infused Toadstool',
    iconUrl: `${RENDER}6348566D2095ADB990D51328936373677ADC007B/219405.png`,
    instruction: "Found in Melandru's Refuge.",
    wikiPath: 'Bloodstone-Infused_Toadstool'
  },
  {
    bit: 12,
    name: "Pinkeens's Sextant",
    iconUrl: `${RENDER}701826D2FCA61752AEECBDE80CF3BD361814FB33/62978.png`,
    instruction: "Found in Saidra's Haven.",
    wikiPath: "Pinkeens's_Sextant"
  },
  {
    bit: 13,
    name: 'Mystic Cloth',
    iconUrl: `${RENDER}4B16CB07CD45A0D9193372E6B95CD8DE5F06FCD6/222886.png`,
    instruction: "Carried by Justiciar Agatha in Saidra's Haven.",
    wikiPath: 'Mystic_Cloth'
  },
  {
    bit: 14,
    name: 'Queenslayer Jade Chunk',
    iconUrl: `${RENDER}764233DA47F5FD5C0F51E679C17E22640AB4FDB6/1478771.png`,
    instruction: 'Carried by Legendary Cairn the Queenslayer in New Loamhurst.',
    wikiPath: 'Queenslayer_Jade_Chunk'
  },
  {
    bit: 15,
    name: 'Stolen Flank Steak',
    iconUrl: `${RENDER}276D5B6C55460C25F50FC5ABFA2114C0753C023C/63253.png`,
    instruction: 'Carried by Siegemaster Immelhoof in Watchtower Cliffs and the Harvest Cascades.',
    wikiPath: 'Stolen_Flank_Steak'
  },
  {
    bit: 16,
    name: 'Bottle of White Mantle Red Wine',
    iconUrl: `${RENDER}343496556E3E9273E499AEFDC0CB466B5935006A/63135.png`,
    instruction: 'Found in Fort Evennia.',
    wikiPath: 'Bottle_of_White_Mantle_Red_Wine'
  },
  {
    bit: 17,
    name: 'Doric Dam Splinter',
    iconUrl: `${RENDER}0DF93CAB2913940F5FD44FF66EF309632125DB28/65936.png`,
    instruction: "Found in Mantle's Breach.",
    wikiPath: 'Doric_Dam_Splinter'
  }
]

export const LESSONS_LEARNED_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: "Recording 1 · Heathen's Hold",
    iconUrl: `${RENDER}09DE0653ABAE58F8A048BB7F73D62AD9FCB70F41/1677315.png`,
    instruction:
      "From the waypoint, go north, north of the Mercenary Encampment PoI and east of the Iota Vault PoI. Find the prison, a fenced-in area with friendly (green) prisoners and a sniper tower in the middle. Directly southeast of the prison's eastern metal door is a metal plate that leads south to a scaffold with a lantern sticking up. Behind the lantern is a small ramp that descends far into the rock. The recording is at the very bottom in a corner.",
    tip: "Nearest: Heathen's Hold Waypoint.",
    wikiPath: 'Lessons_Learned'
  },
  {
    bit: 1,
    name: 'Recording 2 · Rata Arcanum',
    iconUrl: `${RENDER}09DE0653ABAE58F8A048BB7F73D62AD9FCB70F41/1677315.png`,
    instruction:
      "Use the Thermal Tube north of the waypoint to get launched towards the Gate of Fire point of interest. From there, run northwest to get the Oakheart Essence past the Diving Goggles. From the Oakheart Essence, glide south west, looking for a lower platform filled with destroyers. Enter a small tunnel on this ledge and go to the very end of the tunnel, and use the Oakheart's Reach skill to get the recording which can be found on the ledge above. An alternative way is to head towards the vista in Rata Arcanum by using the thermal tube north of the Heathen's Hold Waypoint. In the corner by the western bouncing mushroom below the vista is a hard to notice hole that drops down to the recording.",
    tip: "Nearest: Heathen's Hold Waypoint.",
    wikiPath: 'Lessons_Learned'
  },
  {
    bit: 2,
    name: 'Recording 3 · Rata Arcanum',
    iconUrl: `${RENDER}09DE0653ABAE58F8A048BB7F73D62AD9FCB70F41/1677315.png`,
    instruction:
      "Roughly above the Sub Landing POI, head towards the vista in Rata Arcanum by using the thermal tube north of the Heathen's Hold Waypoint and heading northwest towards the Diving Goggles. From the vista, head west and glide down into a small hole for the recording.",
    tip: "Nearest: Heathen's Hold Waypoint.",
    wikiPath: 'Lessons_Learned'
  },
  {
    bit: 3,
    name: "Recording 4 · Heathen's Hold",
    iconUrl: `${RENDER}09DE0653ABAE58F8A048BB7F73D62AD9FCB70F41/1677315.png`,
    instruction:
      "Take the metal ramps from the northeastern edge of Wurm's Furnace, first north, and then to the east. Go under the rock arch that is between the tent and a rock pillar, going straight until you hit a dark brown wall. Follow the wall to your right (southeast) until you fall into the small hole with the recording.",
    tip: 'Nearest: Mercenary Encampment.',
    wikiPath: 'Lessons_Learned'
  },
  {
    bit: 4,
    name: "Recording 5 · Heathen's Hold",
    iconUrl: `${RENDER}09DE0653ABAE58F8A048BB7F73D62AD9FCB70F41/1677315.png`,
    instruction:
      "Take the metal ramps from the northeastern edge of Wurm's Furnace, first north, and then to the east, to reach a tent located under three copper pipes. The recorder is behind that tent.",
    tip: 'Nearest: Mercenary Encampment.',
    wikiPath: 'Lessons_Learned'
  },
  {
    bit: 5,
    name: 'Recording 6 · Blistering Abyss',
    iconUrl: `${RENDER}09DE0653ABAE58F8A048BB7F73D62AD9FCB70F41/1677315.png`,
    instruction:
      "From the Heathen's Hold waypoint, run southwest towards the edge of the cliff. Glide in this direction until you spot an area with wasps and fireflies. With Ley Line Gliding, you can make it to the ledge southwest of Zeta Vault. Run up the hill past the Oakheart's Essence and take both bouncing mushrooms. Run south southwest towards the path shown on your map. Follow the left wall to find a small cave up a few rocks, it will appear to have pale yellow webbing in it. Enter the cave to find the recording.",
    tip: 'Nearest: Eternal Pool.',
    wikiPath: 'Lessons_Learned'
  },
  {
    bit: 6,
    name: 'Recording 7 · Ancient Hollow',
    iconUrl: `${RENDER}09DE0653ABAE58F8A048BB7F73D62AD9FCB70F41/1677315.png`,
    instruction:
      "Head northeast from the waypoint, picking up the Oakheart's Essence. Continue northeast until you find yourself on a ledge in with what looks like two caves with blue plants growing from the ceiling. Glide towards them and aim Oakhearts reach up in the ceiling of the left cave to reach the area. If you miss, it's possible to hit with Oakheart's Reach from the ground. The recording is in the back of the cave. Alternate route: Head northeast from the waypoint and use a skyscale mount to fly across to a cave above the mushroom soldiers with blue glow in it. The recording is just inside this small cave.",
    tip: 'Nearest: Ancient Hollow Waypoint.',
    wikiPath: 'Lessons_Learned'
  },
  {
    bit: 7,
    name: 'Recording 8 · Rata Arcanum',
    iconUrl: `${RENDER}09DE0653ABAE58F8A048BB7F73D62AD9FCB70F41/1677315.png`,
    instruction:
      "Using the thermal tube north of the Heathen's Hold Waypoint, and then use the second thermal tube near there but start gliding when you are able to and head towards the Sandstone Archway point of interest. Pick up the Oakheart Essence on top of the arch and glide northwest. Use Oakheart's Reach to get into the cave full of grubs and bats past the earth elementals. Head west and deeper into the cave. Use Oakheart's Reach on the upper portion of the southwest wall to reach the ledge with the recorder.",
    tip: 'Nearest: Nu II Vault.',
    wikiPath: 'Lessons_Learned'
  },
  {
    bit: 8,
    name: "Recording 9 · Heathen's Hold",
    iconUrl: `${RENDER}09DE0653ABAE58F8A048BB7F73D62AD9FCB70F41/1677315.png`,
    instruction:
      "From the Heathen's Hold waypoint, run west to the edge, then jump off and turn around to glide toward the waypoint. Glide down slightly and northwest of the Peace Grounds point of interest toward a plateau that has wasps and an Oakheart's Essence. From the Oakheart Essence, follow the rock formation to the left. Look above you for a small crevice with blue hanging strands. Pull yourself into the crevice using no more than two charges of Oakheart's Reach. Once inside, use the last charge to pull yourself upward to the recorder. Alternatively, the jump can be made with a Springer (with high jump mastery) and a well timed launch from your mount (requires Bond of Faith Mastery).",
    tip: 'Nearest: Peace Grounds.',
    wikiPath: 'Lessons_Learned'
  },
  {
    bit: 9,
    name: 'Recording 10 · Ancient Hollow',
    iconUrl: `${RENDER}09DE0653ABAE58F8A048BB7F73D62AD9FCB70F41/1677315.png`,
    instruction:
      'Head northwest from the waypoint for a short distance until you find a small opening near the corner. Jump down into the hole to find the recording.',
    tip: 'Nearest: Ancient Hollow Waypoint.',
    wikiPath: 'Lessons_Learned'
  },
  {
    bit: 10,
    name: 'Recording 11 · Savage Rise',
    iconUrl: `${RENDER}09DE0653ABAE58F8A048BB7F73D62AD9FCB70F41/1677315.png`,
    instruction:
      "From Heathen's Hold waypoint, run south and glide down to the bristleback nest (east of and above Viraddi's Salvation). Pick up an Oakheart's Essence near the bristlebacks or smogscales in the area and head north around the rock on the map. The recorder is visible in a small cave at the north end of the area (visible when approaching from the south).",
    tip: "Nearest: Viraddi's Salvation.",
    wikiPath: 'Lessons_Learned'
  },
  {
    bit: 11,
    name: "Recording 12 · Heathen's Hold",
    iconUrl: `${RENDER}09DE0653ABAE58F8A048BB7F73D62AD9FCB70F41/1677315.png`,
    instruction:
      'Get to Iota Vault using an Oakheart Essence and enter it by activating the Entrance Terminal. Go into the cage to your right just as you enter, head to the back corner and grapple up to the ledge to find the recording. Note: It is possible to enter the vault without activating the Entrance Terminal. Standing flush against the door and then triggering a reload of the map (by relogging or a temporary switch such as entering Heart of the Mists or Guild Hall then exiting) will load the player inside the vault. The door can be opened by the Exit Terminal inside to allow other players through.',
    tip: 'Nearest: Iota Vault.',
    wikiPath: 'Lessons_Learned'
  },
  {
    bit: 12,
    name: 'Recording 13 · Savage Rise',
    iconUrl: `${RENDER}09DE0653ABAE58F8A048BB7F73D62AD9FCB70F41/1677315.png`,
    instruction:
      'From the Heathen\'s Hold waypoint, run southwest in the direction of the letter A in "Blistering Abyss" on the map. Jump off the edge and continue in this direction until you spot an area filled with wasps, you can either drop down to it or continue gliding if you are able, but start heading south east, looking for an Oakheart\'s Essence in front of a rockface with blue glowing plants. Pick up the Oakhearts Reach from the Essence, and look south for a crevice with Cave Bats inside, and use Oakheart\'s Reach to enter it, then make a right when inside to find the recording. Alternatively, if you are on the layer below the waypoint, it is south of Viraddi\' Salvation, so if you approach from the cave with Rolling Devils, look up for a ledge with blue fungus hanging below. The cave is above those fungus strands.',
    tip: "Nearest: Viraddi's Salvation.",
    wikiPath: 'Lessons_Learned'
  },
  {
    bit: 13,
    name: 'Recording 14 · Scalding Gorge',
    iconUrl: `${RENDER}09DE0653ABAE58F8A048BB7F73D62AD9FCB70F41/1677315.png`,
    instruction:
      "With Ley Line Gliding: Start at Ancient Hollow Waypoint, head to the southwestern edge and follow the ley-line up towards a cave filled with mushrooms. Take an Oakheart's Essence from the west end of the cave. At the westernmost edge of the cave, you should see an open area filled with updrafts and unbound magic. On your right is a ledge with another Oakheart's Essence and some earth elementals. Glide to it, using Oakheart's Reach to gain height mid-glide. Enter the cave on the ledge, and head to the northeast corner to find the recorder. Without Ley Line Gliding: Start at the sandstone archway, then head west into the mushroom cave. From there, follow the same route as above.",
    tip: 'Nearest: Nu II Vault.',
    wikiPath: 'Lessons_Learned'
  }
]

export const AURORA_II_EMPOWERING_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Hidden Electrum',
    iconUrl: `${WIKI_IMAGES}0/0c/Hidden_Electrum.png`,
    instruction: 'Infuse a Xunlai electrum ingot at the Hidden Ourobon in Harathi Hinterlands.',
    tip: 'Nearest: Barricade Camp Waypoint.',
    wikiPath: 'Hidden_Electrum'
  },
  {
    bit: 1,
    name: 'Plundered Electrum',
    iconUrl: `${WIKI_IMAGES}7/7f/Plundered_Electrum.png`,
    instruction: "Infuse a Xunlai electrum ingot at Bloody Bill's Base in Bloodtide Coast.",
    tip: 'Nearest: Remanda Waypoint.',
    wikiPath: 'Plundered_Electrum'
  },
  {
    bit: 2,
    name: 'Sonic Electrum',
    iconUrl: `${WIKI_IMAGES}b/b2/Sonic_Electrum.png`,
    instruction: 'Infuse a Xunlai electrum ingot at Copperhammer Mines in Timberline Falls.',
    tip: 'Nearest: White Paper Waypoint.',
    wikiPath: 'Sonic_Electrum'
  },
  {
    bit: 3,
    name: 'Stony Electrum',
    iconUrl: `${WIKI_IMAGES}a/a7/Stony_Electrum.png`,
    instruction: 'Infuse a Xunlai electrum ingot at Dostoev Sky Peak in Dredgehaunt Cliffs.',
    tip: 'Nearest: Grey Road Waypoint.',
    wikiPath: 'Stony_Electrum'
  },
  {
    bit: 4,
    name: 'Seared Electrum',
    iconUrl: `${WIKI_IMAGES}8/86/Seared_Electrum.png`,
    instruction: 'Infuse a Xunlai electrum ingot at the Cozen Desolation in Fireheart Rise.',
    tip: 'Nearest: Pig Iron Waypoint.',
    wikiPath: 'Seared_Electrum'
  },
  {
    bit: 5,
    name: 'Graven Electrum',
    iconUrl: `${WIKI_IMAGES}f/f8/Graven_Electrum.png`,
    instruction: 'Infuse a Xunlai electrum ingot at the Sunken Halls of Clarent in Iron Marches.',
    tip: 'Nearest: Bloodfin Lake Waypoint.',
    wikiPath: 'Graven_Electrum'
  },
  {
    bit: 6,
    name: 'Volcanic Electrum',
    iconUrl: `${WIKI_IMAGES}3/38/Volcanic_Electrum.png`,
    instruction: 'Infuse a Xunlai electrum ingot at the Volcanic Rim in Mount Maelstrom.',
    tip: 'Nearest: Magmatic Waypoint.',
    wikiPath: 'Volcanic_Electrum'
  },
  {
    bit: 7,
    name: 'Envenomed Electrum',
    iconUrl: `${WIKI_IMAGES}d/d0/Envenomed_Electrum.png`,
    instruction: 'Infuse a Xunlai electrum ingot at the Shattercleft Hills in Sparkfly Fen.',
    tip: 'Nearest: Caer Brier Waypoint.',
    wikiPath: 'Envenomed_Electrum'
  },
  {
    bit: 8,
    name: 'Scavenged Electrum',
    iconUrl: `${WIKI_IMAGES}e/e0/Scavenged_Electrum.png`,
    instruction: "Infuse a Xunlai electrum ingot at the Scavenger's Chasm in Malchor's Leap.",
    tip: "Nearest: Pagga's Waypoint.",
    wikiPath: 'Scavenged_Electrum'
  },
  {
    bit: 9,
    name: 'Blighted Electrum',
    iconUrl: `${WIKI_IMAGES}6/65/Blighted_Electrum.png`,
    instruction: 'Infuse a Xunlai electrum ingot at the Corpse Grove in Verdant Brink.',
    tip: "Nearest: Mellaggan's Valor Waypoint.",
    wikiPath: 'Blighted_Electrum'
  },
  {
    bit: 10,
    name: 'Atmospheric Electrum',
    iconUrl: `${WIKI_IMAGES}c/c3/Atmospheric_Electrum.png`,
    instruction: 'Infuse a Xunlai electrum ingot at the Holdfast Hollow in Verdant Brink.',
    tip: 'Nearest: Day: Shrouded Ruins Waypoint Night: Pact Encampment Waypoint.',
    wikiPath: 'Atmospheric_Electrum'
  },
  {
    bit: 11,
    name: 'Luminous Electrum',
    iconUrl: `${WIKI_IMAGES}e/e6/Luminous_Electrum.png`,
    instruction: "Infuse a Xunlai electrum ingot at the Luminate's Throne in Auric Basin.",
    tip: 'Nearest: Westwatch Waypoint.',
    wikiPath: 'Luminous_Electrum'
  },
  {
    bit: 12,
    name: 'Poisoned Electrum',
    iconUrl: `${WIKI_IMAGES}c/c3/Poisoned_Electrum.png`,
    instruction: 'Infuse a Xunlai electrum ingot at the Burnisher Quarry in Auric Basin.',
    tip: 'Nearest: Northwatch Waypoint.',
    wikiPath: 'Poisoned_Electrum'
  },
  {
    bit: 13,
    name: 'Goopy Electrum',
    iconUrl: `${WIKI_IMAGES}f/f9/Goopy_Electrum.png`,
    instruction: 'Infuse a Xunlai electrum ingot at the Nuhoch Lane in Tangled Depths.',
    tip: 'Nearest: Ley-Line Confluence Waypoint.',
    wikiPath: 'Goopy_Electrum'
  },
  {
    bit: 14,
    name: 'Covert Electrum',
    iconUrl: `${WIKI_IMAGES}5/5f/Covert_Electrum.png`,
    instruction: 'Infuse a Xunlai electrum ingot at the Order of Whispers Outpost in Tangled Depths.',
    tip: 'Nearest: Order of Whispers Camp Waypoint.',
    wikiPath: 'Covert_Electrum'
  },
  {
    bit: 15,
    name: 'Bloodstone-Infused Electrum',
    iconUrl: `${WIKI_IMAGES}1/10/Bloodstone-Infused_Electrum.png`,
    instruction: 'Infuse a Xunlai electrum ingot in the Temple of Renewal in Bloodstone Fen.',
    tip: 'Nearest: Depths of the Maw Waypoint.',
    wikiPath: 'Bloodstone-Infused_Electrum'
  },
  {
    bit: 16,
    name: 'Pyroclastic Electrum',
    iconUrl: `${WIKI_IMAGES}1/1c/Pyroclastic_Electrum.png`,
    instruction: "Infuse a Xunlai electrum ingot at the Caliph's Steps in Ember Bay.",
    tip: 'Nearest: Castaway Circus Waypoint.',
    wikiPath: 'Pyroclastic_Electrum'
  },
  {
    bit: 17,
    name: 'Frosted Electrum',
    iconUrl: `${WIKI_IMAGES}a/a8/Frosted_Electrum.png`,
    instruction: 'Infuse a Xunlai electrum ingot in the Bitter Cold in Bitterfrost Frontier.',
    tip: "Nearest: Sorrow's Eclipse Waypoint.",
    wikiPath: 'Frosted_Electrum'
  },
  {
    bit: 18,
    name: 'Misty Electrum',
    iconUrl: `${WIKI_IMAGES}3/39/Misty_Electrum.png`,
    instruction: "Infuse a Xunlai electrum ingot at Melandru's Flourish in Lake Doric.",
    tip: 'Nearest: Lakeside Bazaar Waypoint.',
    wikiPath: 'Misty_Electrum'
  },
  {
    bit: 19,
    name: 'Sulfuric Electrum',
    iconUrl: `${WIKI_IMAGES}d/d7/Sulfuric_Electrum.png`,
    instruction: 'Infuse a Xunlai electrum ingot at the Western Boiling Sea in Draconis Mons.',
    tip: 'Nearest: Ancient Hollow Waypoint.',
    wikiPath: 'Sulfuric_Electrum'
  },
  {
    bit: 20,
    name: 'Scorched Electrum',
    iconUrl: `${WIKI_IMAGES}2/26/Scorched_Electrum.png`,
    instruction: "Infuse a Xunlai electrum ingot at the Lava Leap in Siren's Landing.",
    tip: "Nearest: Camp Reclamation Waypoint Then, use the insight near Balthazar's Heart.",
    wikiPath: 'Scorched_Electrum'
  }
]
