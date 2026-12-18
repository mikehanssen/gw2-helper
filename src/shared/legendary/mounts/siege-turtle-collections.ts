import type { SubStep } from '@shared/legendary/tracker-types.ts'

/**
 * Collection items in achievement bit order, generated from /v2/achievements and /v2/items.
 * Instructions come from the GW2 wiki collection tables. Verified on 2026-12-18.
 */

const RENDER = 'https://render.guildwars2.com/file/'

const TALK_TO_ROTA = 'Talk to Rota just outside Arborstone to receive the list.'

export const STARTING_SMALL_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: "Rota's Baby Food List",
    iconUrl: `${RENDER}0435CEB80B460DD2ED0661F3DCD9D7E9D998B93C/2594271.png`,
    instruction: TALK_TO_ROTA
  },
  {
    bit: 1,
    name: 'Box of Chopped Kale',
    iconUrl: `${RENDER}740C2DC1FCAD97FCC87F0DD0BE3BB962275552A0/219407.png`,
    instruction: 'Trade 250 Kale Leaves to Fidget, opposite Rota outside Arborstone.',
    wikiPath: 'Kale_Leaf'
  },
  {
    bit: 2,
    name: 'Pack of Chopped Carrots',
    iconUrl: `${RENDER}1DFC0E57F3C04F0636F5FED3505F2F596B35BABD/339921.png`,
    instruction: 'Trade 150 Carrots to Fidget, opposite Rota outside Arborstone.',
    wikiPath: 'Carrot'
  },
  {
    bit: 3,
    name: 'Pile of Chopped Lettuce',
    iconUrl: `${RENDER}93661A035F55E8395B3EC001DD3855C0F5744A17/63147.png`,
    instruction: 'Trade 250 Heads of Lettuce to Fidget, opposite Rota outside Arborstone.',
    wikiPath: 'Head_of_Lettuce'
  },
  {
    bit: 4,
    name: 'Bowl of Chopped Strawberries',
    iconUrl: `${RENDER}1E2A1B48A36277E3CC6008AD2960411DF6574EAF/219418.png`,
    instruction: 'Trade 250 Strawberries to Fidget, opposite Rota outside Arborstone.',
    wikiPath: 'Strawberry'
  }
]

const FILLET_TIP = 'Fishmonger Taro Everclaw, next to Fidget, exchanges 5 fillets of one tier for 1 of the next.'

export const GETTING_STRONGER_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Turtle Food Fishing List',
    iconUrl: `${RENDER}3E0F16A46A3B7875313A9242B19464510F5932F3/2594270.png`,
    instruction: TALK_TO_ROTA
  },
  {
    bit: 1,
    name: 'Bowl of Chopped Fine Fish',
    iconUrl: `${RENDER}7F0E43F40322405AD8A490C81826EB5F0B4F2A19/63143.png`,
    instruction: 'Trade 100 Fine Fish Fillets to Fidget in Arborstone.',
    tip: FILLET_TIP,
    wikiPath: 'Fine_Fish_Fillet'
  },
  {
    bit: 2,
    name: 'Bowl of Chopped Fabulous Fish',
    iconUrl: `${RENDER}2C6C0B6FAB5029E2459B0DB93D0B5D20A8E6EFDF/433681.png`,
    instruction: 'Trade 50 Fabulous Fish Fillets to Fidget in Arborstone.',
    tip: FILLET_TIP,
    wikiPath: 'Fabulous_Fish_Fillet'
  },
  {
    bit: 3,
    name: 'Bowl of Chopped Flavorful Fish',
    iconUrl: `${RENDER}D8170B02AAAE8061C7FEA397B9AEFB926A4F0EBA/433680.png`,
    instruction: 'Trade 10 Flavorful Fish Fillets to Fidget in Arborstone.',
    tip: FILLET_TIP,
    wikiPath: 'Flavorful_Fish_Fillet'
  },
  {
    bit: 4,
    name: 'Bowl of Chopped Fantastic Fish',
    iconUrl: `${RENDER}9F440AD122D1BD2DC921D5A27628F7C9AB5FC5B9/561721.png`,
    instruction: 'Trade 5 Fantastic Fish Fillets to Fidget in Arborstone.',
    tip: FILLET_TIP,
    wikiPath: 'Fantastic_Fish_Fillet'
  }
]

export const SUITING_UP_ITEMS: readonly SubStep[] = [
  {
    bit: 0,
    name: 'Turtle Saddle Parts List',
    iconUrl: `${RENDER}E908EF2ED50824BF6E0DA66DCA7B4D567FE292C7/2594268.png`,
    instruction: TALK_TO_ROTA
  },
  {
    bit: 1,
    name: 'Luxon Tools',
    iconUrl: `${RENDER}95C0EAC37AC9C8FDE9AC701F3FC0964F9576CF3C/1766885.png`,
    instruction: "Complete the event to kill the Void-Corrupted Jade Maw at Miner's Folly in Dragon's End.",
    wikiPath: 'Luxon_Tools'
  },
  {
    bit: 2,
    name: 'Turret Plans',
    iconUrl: `${RENDER}516512140F4AABA6A55C4CED666EE13AF91CBD01/1998848.png`,
    instruction: 'Buy from renown heart vendor Elora for 16 gold and 7,000 Karma.',
    wikiPath: 'Turret_Plans'
  },
  {
    bit: 3,
    name: 'Turret Power Unit',
    iconUrl: `${RENDER}9707C84CF35107EB07E904940D10FE25BFD5F77B/1925524.png`,
    instruction: 'Complete the Aetherblade Assault meta event in Seitung Province.',
    wikiPath: 'Turret_Power_Unit'
  },
  {
    bit: 4,
    name: 'Alleola Oil',
    iconUrl: `${RENDER}08ABFC1A56BEFE9059B340EF0FB701FD0CFF3F92/2140398.png`,
    instruction:
      'Complete the sap collection event, or the following ritual defense event, at the Forever Tree in The Echovald Wilds.',
    wikiPath: 'Alleola_Oil'
  },
  {
    bit: 5,
    name: 'Deluxe Leather Seating',
    iconUrl: `${RENDER}D910630363C33CF5FEC314D2DA76514803199605/2140314.png`,
    instruction:
      'Kill an Adolescent Leviathan: at Seitung Harbor in Seitung Province, by Kaineng Docks in New Kaineng City, or in the Tumultuous Sea in Janthir Syntri.',
    wikiPath: 'Deluxe_Leather_Seating'
  },
  {
    bit: 6,
    name: 'Thruster Plans',
    iconUrl: `${RENDER}300BAD0F809D641DC93807EE0FFF90FBE75AF6B6/1999092.png`,
    instruction: 'Buy from renown heart vendor Kestrel Michiko for 16 gold and 7,000 Karma.',
    wikiPath: 'Thruster_Plans'
  },
  {
    bit: 7,
    name: 'Thruster Control Unit',
    iconUrl: `${RENDER}9DD00CF913C9A5E04CDD92A0BC1E20D437C40BA5/1925527.png`,
    instruction: 'First Kaineng Overlook raid clear of the week (not Quickplay).',
    tip: 'Or buy it from a Requisitions Specialist in Gyala Delve for 1,000 Research Notes and 500 Imperial Favor.',
    wikiPath: 'Thruster_Control_Unit'
  },
  {
    bit: 8,
    name: 'Saddle Color Selection',
    iconUrl: `${RENDER}BBEFB810B048A751D97AEA0CA5C9EE3A1638CB08/1766884.png`,
    instruction: 'Trade 25 Unidentified Dyes to Fidget in Arborstone.',
    wikiPath: 'Saddle_Color_Selection'
  }
]
