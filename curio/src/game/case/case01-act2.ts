import type { CaseFile } from "./types";
import { case01 } from "./case01";

/**
 * Case 1, Act 2: The Trail to London. NCERT "Footprints without Feet", pp. 26–28 (facts F01–F20).
 * Frame material (the reporter, the burnt notes, the reconstructions) sets scenes only; every story
 * fact a player learns points at a fact ID in docs/case-01-footprints-without-feet.md.
 */

const AMBER = 0xffab52;

export const case01act2: CaseFile = {
  id: "case-01-act-2",
  title: "The Footprints Case",
  act: "Act 2: The Trail to London",
  source: case01.source,
  start: { location: "london-street", at: { x: 700, y: 700 } },

  characters: {
    ...case01.characters,
    boys: {
      id: "boys",
      name: "The two boys",
      role: "Saw muddy bare footprints appear on the steps of a house.",
      art: "boys",
      faces: "left",
      tint: "#e8c27a",
    },
    shopkeeper: {
      id: "shopkeeper",
      name: "The shopkeeper",
      role: "Owns a theatre shop in Drury Lane. Attacked and robbed.",
      art: "shopkeeper",
      faces: "left",
      tint: "#d9a46c",
    },
    assistant: {
      id: "assistant",
      name: "A store assistant",
      role: "Works in the big London store. Chased a stranger one morning.",
      art: "assistant",
      faces: "right",
      tint: "#b9cbe0",
    },
    reporter: {
      id: "reporter",
      name: "The reporter",
      role: "Writes for a London newspaper. Loves a ghost story.",
      art: "reporter",
      faces: "left",
      tint: "#c9b6e4",
    },
    griffin: {
      id: "griffin",
      name: "Griffin",
      role: "The scientist who made himself invisible.",
      art: "griffin-clothed",
      faces: "right",
      tint: "#e0e0e0",
    },
  },

  locations: {
    "london-street": {
      id: "london-street",
      name: "A street in London",
      called: "the London street",
      bg: "london-street",
      walk: { x0: 40, x1: 1336, y0: 598, y1: 752 },
      height: { back: 215, front: 320 },
      light: 0xc9ced8,
      ambience: "wind",
      fx: {
        glows: [
          { x: 606, y: 322, r: 70, color: AMBER, flicker: 0.25, alpha: 0.5 },
          { x: 766, y: 322, r: 70, color: AMBER, flicker: 0.25, alpha: 0.5 },
        ],
      },
      // From the steps down to the street, then off towards the alley, fainter all the way.
      trail: [
        { x: 688, y: 486 },
        { x: 706, y: 512 },
        { x: 688, y: 540 },
        { x: 672, y: 572 },
        { x: 636, y: 602 },
        { x: 580, y: 628 },
        { x: 512, y: 650 },
        { x: 436, y: 666 },
        { x: 358, y: 680 },
        { x: 280, y: 692 },
        { x: 204, y: 702 },
      ],
      npcs: [{ id: "boys", at: { x: 1010, y: 688 }, facing: "left" }],
      hotspots: [
        {
          id: "steps",
          label: "The muddy steps",
          rect: { x: 595, y: 470, w: 210, h: 88 },
          stand: { x: 880, y: 630 },
          variants: [
            {
              when: { heard: ["boys:saw"], notEvidence: ["footprints"] },
              lines: [
                { who: "narration", text: "Smears of mud on every step. If the prints came down here, they went somewhere." },
                { who: "wren", text: "Let's follow them, the way the boys did." },
              ],
              effects: [{ open: "trail" }],
            },
            {
              when: { evidence: ["footprints"] },
              lines: [{ who: "narration", text: "The steps where the footprints first appeared." }],
            },
            {
              lines: [
                { who: "narration", text: "Stone steps up to a black front door, smeared with mud." },
                { who: "wren", text: "Those two boys keep staring at them. Ask them why." },
              ],
            },
          ],
        },
        {
          id: "door",
          label: "The black front door",
          rect: { x: 648, y: 330, w: 76, h: 140 },
          stand: { x: 690, y: 604 },
          variants: [
            {
              lines: [
                { who: "narration", text: "An ordinary front door. The muddy prints start on the steps below it." },
              ],
            },
          ],
        },
        {
          id: "shop",
          label: "The shop window",
          rect: { x: 1134, y: 330, w: 230, h: 210 },
          stand: { x: 1230, y: 612 },
          variants: [
            {
              lines: [{ who: "narration", text: "A shop with a faded striped awning. Nothing here but steamed-up glass." }],
            },
          ],
        },
      ],
      exits: [
        {
          id: "to-burnt",
          label: "The burnt house, down the alley",
          to: "burnt-house",
          rect: { x: 160, y: 440, w: 86, h: 122 },
          stand: { x: 205, y: 604 },
          arrive: { x: 1230, y: 700 },
        },
        {
          id: "to-drury",
          label: "Drury Lane",
          to: "drury-lane",
          rect: { x: 0, y: 300, w: 44, h: 468 },
          stand: { x: 50, y: 690 },
          arrive: { x: 170, y: 706 },
        },
        {
          id: "to-store",
          label: "The big store",
          to: "store",
          rect: { x: 1332, y: 300, w: 44, h: 468 },
          stand: { x: 1326, y: 690 },
          arrive: { x: 170, y: 716 },
        },
      ],
    },

    "burnt-house": {
      id: "burnt-house",
      name: "The burnt lodging house",
      called: "the burnt house",
      bg: "burnt-house",
      walk: { x0: 40, x1: 1336, y0: 612, y1: 752 },
      height: { back: 225, front: 315 },
      light: 0xc4c8d0,
      ambience: "wind",
      fx: { dust: true },
      npcs: [{ id: "reporter", at: { x: 1010, y: 700 }, facing: "left" }],
      hotspots: [
        {
          // [frame] The scorched notes are a game device; what they say is F01–F03.
          id: "papers",
          label: "Half-burnt papers",
          rect: { x: 430, y: 560, w: 340, h: 90 },
          stand: { x: 600, y: 690 },
          variants: [
            {
              when: { notEvidence: ["rare-drugs"] },
              lines: [
                { who: "narration", text: "Scorched pages of notes, blown out of the house. Most are ash. A few lines survive." },
                { who: "narration", text: "‘...made the human body transparent... proved it by experiments...’" },
                { who: "narration", text: "‘...swallowed certain rare drugs... transparent as a sheet of glass, but still as solid as glass.’" },
                { who: "wren", text: "Not a ghost, then. Not magic. A scientist, and a brilliant one." },
              ],
              effects: [{ give: "rare-drugs" }],
            },
            { lines: [{ who: "narration", text: "Ash and scorched paper. We've read everything that survived." }] },
          ],
        },
        {
          id: "ruin",
          label: "The burnt house",
          rect: { x: 420, y: 60, w: 540, h: 480 },
          stand: { x: 690, y: 640 },
          variants: [
            {
              lines: [
                { who: "narration", text: "Blackened brick and empty windows. Whoever lived here lost everything." },
              ],
            },
          ],
        },
        {
          id: "reconstruct",
          label: "Work out what happened the night of the fire",
          rect: { x: 560, y: 380, w: 260, h: 170 },
          stand: { x: 690, y: 640 },
          showWhen: { evidence: ["landlords-fire", "rare-drugs"], notFlags: ["fire-flashback-done"] },
          variants: [
            {
              lines: [
                { who: "wren", text: "We know who lived here and what he could do. Let's think it through, the way it must have happened." },
              ],
              effects: [{ open: "choice:fire-why" }],
            },
          ],
        },
      ],
      exits: [
        {
          id: "to-street",
          label: "Back to the street",
          to: "london-street",
          rect: { x: 1332, y: 300, w: 44, h: 468 },
          stand: { x: 1326, y: 700 },
          arrive: { x: 230, y: 640 },
        },
      ],
    },

    "drury-lane": {
      id: "drury-lane",
      name: "A theatre shop in Drury Lane",
      called: "the shop in Drury Lane",
      bg: "drury-lane",
      walk: { x0: 80, x1: 1290, y0: 622, y1: 756 },
      height: { back: 370, front: 440 },
      light: 0xf1dcc4,
      ambience: "room",
      fx: { dust: true, glows: [{ x: 690, y: 170, r: 120, color: AMBER, flicker: 0.15, alpha: 0.35 }] },
      npcs: [{ id: "shopkeeper", at: { x: 440, y: 706 }, facing: "left" }],
      hotspots: [
        {
          id: "stock-book",
          label: "The stock book on the counter",
          rect: { x: 728, y: 385, w: 170, h: 70 },
          stand: { x: 812, y: 650 },
          variants: [
            {
              when: { heard: ["shopkeeper:missing"], notEvidence: ["clothes-and-face"] },
              lines: [
                { who: "narration", text: "The stock book. Five things crossed out in angry ink." },
                { who: "wren", text: "Five things. And one stranger in Iping, covered from hat to chin. Let's match them up." },
              ],
              effects: [{ open: "match" }],
            },
            {
              when: { evidence: ["clothes-and-face"] },
              lines: [{ who: "narration", text: "The stock book, with the stolen disguise crossed out." }],
            },
            {
              lines: [{ who: "narration", text: "A stock book, full of crossings-out. Ask the shopkeeper what's missing first." }],
            },
          ],
        },
        {
          id: "till",
          label: "The till",
          rect: { x: 905, y: 305, w: 175, h: 160 },
          stand: { x: 992, y: 650 },
          variants: [{ lines: [{ who: "narration", text: "The till drawer hangs open. There's nothing in it." }] }],
        },
        {
          id: "stairs",
          label: "The stairs to the storeroom",
          rect: { x: 1060, y: 130, w: 230, h: 460 },
          stand: { x: 1120, y: 660 },
          variants: [
            {
              lines: [
                { who: "narration", text: "The stock is kept upstairs. A thief nobody could see could walk straight up." },
              ],
            },
          ],
        },
        {
          id: "wigs",
          label: "The wig stands",
          rect: { x: 78, y: 70, w: 232, h: 270 },
          stand: { x: 200, y: 650 },
          variants: [
            {
              lines: [
                { who: "narration", text: "False beards and side-whiskers on wooden heads. Actors wear these to look like somebody else." },
                { who: "wren", text: "Or to look like somebody at all." },
              ],
            },
          ],
        },
      ],
      exits: [
        {
          id: "to-street",
          label: "Back to the street",
          to: "london-street",
          rect: { x: 0, y: 160, w: 70, h: 600 },
          stand: { x: 90, y: 700 },
          arrive: { x: 90, y: 700 },
        },
      ],
    },

    store: {
      id: "store",
      name: "The big store",
      called: "the big store",
      bg: "store",
      walk: { x0: 80, x1: 1300, y0: 640, y1: 758 },
      height: { back: 385, front: 445 },
      light: 0xc2cbe0,
      ambience: "room",
      fx: { dust: true },
      npcs: [{ id: "assistant", at: { x: 930, y: 712 }, facing: "left" }],
      hotspots: [
        {
          id: "reconstruct",
          label: "Work out how he spent the night here",
          rect: { x: 612, y: 330, w: 210, h: 230 },
          stand: { x: 680, y: 660 },
          showWhen: { heard: ["assistant:lost"], notFlags: ["store-flashback-done"] },
          variants: [
            {
              lines: [
                { who: "wren", text: "Let's walk through it as him. What does a cold, naked, invisible man need when the doors are locked?" },
                { who: "narration", text: "Night. The store is shut. It is the middle of winter, and bitterly cold." },
              ],
              effects: [{ travel: { to: "store-night", at: { x: 200, y: 716 } } }],
            },
          ],
        },
        {
          id: "quilts",
          label: "The pile of quilts",
          rect: { x: 1150, y: 430, w: 220, h: 270 },
          stand: { x: 1150, y: 700 },
          variants: [{ lines: [{ who: "narration", text: "Quilts, folded and stacked high. Soft enough to sleep on." }] }],
        },
      ],
      exits: [
        {
          id: "to-street",
          label: "Back to the street",
          to: "london-street",
          rect: { x: 0, y: 300, w: 60, h: 468 },
          stand: { x: 90, y: 710 },
          arrive: { x: 1290, y: 700 },
        },
      ],
    },

    "store-night": {
      id: "store-night",
      name: "The big store, that night",
      called: "the store that night",
      bg: "store",
      walk: { x0: 80, x1: 1300, y0: 640, y1: 758 },
      height: { back: 385, front: 445 },
      light: 0xd8c3a0,
      ambience: "room",
      fx: { dust: true },
      flashback: { clothedWhen: { flags: ["store-dressed"] } },
      npcs: [],
      hotspots: [
        {
          id: "clothes",
          label: "The clothing counter",
          rect: { x: 40, y: 300, w: 340, h: 300 },
          stand: { x: 260, y: 680 },
          variants: [
            {
              when: { notFlags: ["store-dressed"] },
              lines: [
                { who: "narration", text: "Boxes and wrappers. He picks out shoes, an overcoat and a wide-brimmed hat." },
                { who: "narration", text: "Dressed, he's warm at last. And now anyone could see him." },
              ],
              effects: [{ flag: "store-dressed" }],
            },
            { lines: [{ who: "narration", text: "He has shoes, an overcoat and a wide-brimmed hat already." }] },
          ],
        },
        {
          id: "kitchen",
          label: "The restaurant kitchen",
          rect: { x: 560, y: 220, w: 240, h: 330 },
          stand: { x: 680, y: 660 },
          variants: [
            {
              when: { notFlags: ["store-ate"] },
              lines: [{ who: "narration", text: "In the restaurant kitchen he eats cold meat and drinks coffee." }],
              effects: [{ flag: "store-ate" }],
            },
            { lines: [{ who: "narration", text: "He's already eaten here." }] },
          ],
        },
        {
          id: "grocery",
          label: "The grocery counter",
          rect: { x: 900, y: 300, w: 280, h: 290 },
          stand: { x: 1000, y: 680 },
          variants: [
            {
              when: { notFlags: ["store-sweets"] },
              lines: [{ who: "narration", text: "From the grocery, he helps himself to sweets and wine." }],
              effects: [{ flag: "store-sweets" }],
            },
            { lines: [{ who: "narration", text: "Sweets and wine. He's had his fill." }] },
          ],
        },
        {
          id: "quilts",
          label: "The pile of quilts",
          rect: { x: 1150, y: 430, w: 220, h: 270 },
          stand: { x: 1150, y: 700 },
          variants: [
            {
              when: { flags: ["store-dressed", "store-ate", "store-sweets"] },
              lines: [
                { who: "narration", text: "Warm, fed and dressed, he lies down on a pile of quilts and falls asleep." },
                { who: "narration", text: "Then it is morning." },
              ],
              effects: [{ open: "choice:store-morning" }],
            },
            {
              lines: [{ who: "narration", text: "Not yet. He's still cold and hungry. What else does he need first?" }],
            },
          ],
        },
      ],
      exits: [],
    },
  },

  conversations: {
    boys: {
      npc: "boys",
      greeting: [
        { who: "boys", text: "Are you police? We saw it! We really did!" },
      ],
      again: [{ who: "boys", text: "Back again? We'll tell it again. We'll tell it a hundred times." }],
      topics: [
        {
          id: "saw",
          ask: "What did you see?",
          lines: [
            { who: "boys", text: "Footprints! Fresh muddy ones, bare feet, coming down those steps." },
            { who: "boys", text: "Except nobody was making them. There was nobody there at all!" },
            { who: "wren", text: "Fresh prints, one after another, from an empty street. Let's look at those steps." },
          ],
        },
        {
          id: "followed",
          ask: "Did you follow them?",
          when: { heard: ["boys:saw"] },
          lines: [
            { who: "boys", text: "Course we did. Down the street. They got fainter and fainter." },
            { who: "boys", text: "Then they just stopped. Whoever it was got away from us, easy." },
          ],
        },
        {
          id: "ghost",
          ask: "What do you think made them?",
          when: { heard: ["boys:saw"] },
          lines: [
            { who: "boys", text: "A ghost!" },
            { who: "boys", text: "Ghosts don't tread in mud, stupid." },
            { who: "wren", text: "He's right. Whatever made them had real feet. Solid ones." },
          ],
        },
      ],
    },
    shopkeeper: {
      npc: "shopkeeper",
      greeting: [
        { who: "shopkeeper", text: "We're closed. Unless you're from the police." },
        { who: "wren", text: "Close enough." },
      ],
      again: [{ who: "shopkeeper", text: "Found him yet? No? Then what do you want?" }],
      topics: [
        {
          id: "missing",
          ask: "What was taken?",
          lines: [
            { who: "shopkeeper", text: "Things from my stock upstairs. Bandages. Dark glasses. A false nose." },
            { who: "shopkeeper", text: "Big bushy side-whiskers. And a large hat." },
            { who: "wren", text: "Bandages, dark glasses, whiskers, a big hat... Where have we heard that before?" },
          ],
          effects: [{ give: "stolen-disguise" }],
        },
        {
          id: "attack",
          ask: "What happened to you?",
          lines: [
            { who: "shopkeeper", text: "I never saw a thing. Someone hit me from behind." },
            { who: "shopkeeper", text: "And every penny I had was taken. Every penny he could find." },
            { who: "wren", text: "From behind, so he'd never be seen. That's cold." },
          ],
          effects: [{ give: "attack-from-behind" }],
        },
        {
          id: "why",
          ask: "Why would a thief want theatre things?",
          when: { heard: ["shopkeeper:missing"] },
          lines: [
            { who: "shopkeeper", text: "Search me. Actors buy them to look like somebody else." },
            { who: "wren", text: "Check your stock book against the stranger at Iping. I think I know." },
          ],
        },
      ],
    },
    assistant: {
      npc: "assistant",
      greeting: [{ who: "assistant", text: "Is this about that business? I've told it so many times." }],
      again: [{ who: "assistant", text: "Still on about that morning?" }],
      topics: [
        {
          id: "morning",
          ask: "What happened that morning?",
          lines: [
            { who: "assistant", text: "We came in to open up, and there was a man in the store. In a coat and hat off our own shelves." },
            { who: "assistant", text: "A couple of us went over to him. He panicked and ran, and we chased him." },
          ],
        },
        {
          id: "lost",
          ask: "Did you catch him?",
          when: { heard: ["assistant:morning"] },
          lines: [
            { who: "assistant", text: "No. He was tearing his clothes off as he ran. Then there was nobody left to chase." },
            { who: "wren", text: "He got away by taking off the clothes. Again." },
            { who: "wren", text: "Let's work out how he spent the night in here." },
          ],
        },
      ],
    },
    reporter: {
      npc: "reporter",
      greeting: [
        { who: "reporter", text: "Ah, the detectives! I'm writing up the London Phantom. Front page." },
        { who: "reporter", text: "Tell me something juicy and I'll put your names in it." },
      ],
      again: [{ who: "reporter", text: "Got anything for my story?" }],
      topics: [
        {
          id: "lodger",
          ask: "Who lived here?",
          lines: [
            { who: "reporter", text: "A scientist rented rooms here. That's all anyone will tell me." },
            { who: "reporter", text: "His landlord couldn't stand him. Tried to throw him out." },
          ],
        },
        {
          id: "fire",
          ask: "How did the fire start?",
          when: { heard: ["reporter:lodger"] },
          lines: [
            { who: "reporter", text: "Then the house went up in flames. And the lodger? Nobody saw him leave." },
            { who: "wren", text: "His landlord tried to throw him out, and then the house burned. Revenge?" },
          ],
          effects: [{ give: "landlords-fire" }],
        },
      ],
    },
  },

  // Cards from Iping stay in the casebook and can be used on the board.
  evidence: {
    ...case01.evidence,
    footprints: {
      id: "footprints",
      title: "Footprints without Feet",
      summary: "Two boys saw fresh, muddy prints of bare feet appear on the steps of a house and go down the street, growing fainter until they vanished. He escaped the boys easily.",
      facts: ["F08", "F09", "F10"],
      page: "pp. 26–27",
      art: { bg: "london-street", x: 560, y: 400, w: 300, h: 190 },
    },
    "rare-drugs": {
      id: "rare-drugs",
      title: "The Rare Drugs",
      summary: "Griffin was a scientist. He swallowed certain rare drugs, and his body became as transparent as a sheet of glass, but still as solid as glass. Brilliant, but rather a lawless person.",
      facts: ["F01", "F02", "F03", "F04"],
      page: "p. 26",
      art: { bg: "burnt-house", x: 430, y: 520, w: 340, h: 180 },
    },
    "landlords-fire": {
      id: "landlords-fire",
      title: "The Landlord's Fire",
      summary: "His landlord disliked him and tried to throw him out. In revenge, Griffin set fire to the house.",
      facts: ["F05", "F06"],
      page: "p. 26",
      art: { bg: "burnt-house", x: 420, y: 60, w: 540, h: 400 },
    },
    "naked-escape": {
      id: "naked-escape",
      title: "Invisible Means Naked",
      summary: "To get away from the fire unseen, he had to take off his clothes. Now he was a homeless wanderer: no clothes, no money, and invisible.",
      facts: ["F07"],
      page: "p. 26",
      art: { bg: "burnt-house", x: 700, y: 120, w: 300, h: 300 },
    },
    "night-in-store": {
      id: "night-in-store",
      title: "A Night in the Store",
      summary: "In bitter mid-winter he slipped into a big London store. He took shoes, an overcoat and a wide-brimmed hat, ate cold meat and coffee, sweets and wine, and slept on a pile of quilts.",
      facts: ["F11", "F12", "F13", "F14"],
      page: "p. 27",
      art: { bg: "store", x: 40, y: 260, w: 560, h: 340 },
    },
    chased: {
      id: "chased",
      title: "Chased at Dawn",
      summary: "He overslept. When a couple of assistants came near, he panicked and ran. He escaped only by taking off his new clothes, naked again in the chill January air.",
      facts: ["F15", "F16"],
      page: "pp. 27–28",
      art: { bg: "store", x: 1000, y: 380, w: 370, h: 320 },
    },
    "stolen-disguise": {
      id: "stolen-disguise",
      title: "The Stolen Disguise",
      summary: "From a theatre shop in Drury Lane he took bandages, dark glasses, a false nose, big bushy side-whiskers and a large hat.",
      facts: ["F18", "F19"],
      page: "p. 28",
      art: { bg: "drury-lane", x: 0, y: 60, w: 420, h: 300 },
    },
    "clothes-and-face": {
      id: "clothes-and-face",
      title: "Clothes and a Face",
      summary: "Why a theatre shop? He needed clothes, and something to hide the empty space above his shoulders.",
      facts: ["F17", "F18"],
      page: "p. 28",
      art: { bg: "drury-lane", x: 480, y: 330, w: 330, h: 200 },
    },
    "attack-from-behind": {
      id: "attack-from-behind",
      title: "The Attack from Behind",
      summary: "To get away without being seen, he attacked the shopkeeper from behind and robbed him of all the money he could find.",
      facts: ["F20"],
      page: "p. 28",
      art: { bg: "drury-lane", x: 880, y: 290, w: 220, h: 200 },
    },
  },

  choices: {
    "fire-why": {
      id: "fire-why",
      who: "wren",
      prompt: "Why did he set fire to the house?",
      options: [
        {
          text: "It was an accident during one of his experiments.",
          correct: false,
          reply: [{ who: "wren", text: "Think about what happened just before the fire. Who was trying to get rid of him?" }],
        },
        {
          text: "To burn all his notes, so that nobody else could copy his discovery.",
          correct: false,
          reply: [{ who: "wren", text: "Nothing we found says that. Who did the reporter say couldn't stand him?" }],
        },
        {
          text: "Revenge. His landlord had tried to throw him out.",
          correct: true,
          reply: [{ who: "wren", text: "Revenge. Someone crossed him, so he burned the house down." }],
        },
      ],
      effects: [{ open: "choice:fire-how" }],
    },
    "fire-how": {
      id: "fire-how",
      who: "wren",
      prompt: "The house is burning and people are coming. How does he get away without being seen?",
      options: [
        {
          text: "He runs out into the street with a scarf over his face.",
          correct: false,
          reply: [{ who: "wren", text: "Then people would have seen a man running. What can't anyone see?" }],
        },
        {
          text: "He hides in the cellar until everyone has gone.",
          correct: false,
          reply: [{ who: "wren", text: "In a burning house? And nobody saw him leave. How?" }],
        },
        {
          text: "He takes off all his clothes.",
          correct: true,
          reply: [
            { who: "wren", text: "His body is invisible, but his clothes aren't. So off they come." },
            { who: "wren", text: "No clothes, no money, nowhere to live. Just a homeless wanderer that nobody can see." },
          ],
        },
      ],
      effects: [{ give: "naked-escape" }, { flag: "fire-flashback-done" }],
    },
    "store-morning": {
      id: "store-morning",
      who: "narration",
      prompt: "Morning. What happens next?",
      options: [
        {
          text: "He slips out quietly before the doors open.",
          correct: false,
          reply: [{ who: "wren", text: "That's not what the witnesses saw. The assistant said they found him in the store." }],
        },
        {
          text: "He hides behind a counter until the shop is full of people.",
          correct: false,
          reply: [{ who: "wren", text: "No. The assistants walked right up to him. Why was he still out in the open?" }],
        },
        {
          text: "He oversleeps, and the assistants find him.",
          correct: true,
          reply: [{ who: "narration", text: "He has overslept, and the assistants are arriving. When two of them come near, he panics and runs. They chase him." }],
        },
      ],
      effects: [{ open: "choice:store-escape" }],
    },
    "store-escape": {
      id: "store-escape",
      who: "narration",
      prompt: "They're right behind him. How does he get away?",
      options: [
        {
          text: "He fights them off with his bare hands, one by one.",
          correct: false,
          reply: [{ who: "wren", text: "Then they'd have caught a man in a coat and hat. What makes him impossible to catch?" }],
        },
        {
          text: "He hides under the pile of quilts.",
          correct: false,
          reply: [{ who: "wren", text: "The assistant said there was nobody left to chase. Not that they lost him."}],
        },
        {
          text: "He tears off his new clothes.",
          correct: true,
          reply: [{ who: "narration", text: "Invisible again, and naked again, out in the chill January air." }],
        },
      ],
      effects: [{ give: "chased" }, { give: "night-in-store" }, { flag: "store-flashback-done" }, { travel: { to: "store", at: { x: 640, y: 716 } } }],
    },
  },

  match: {
    prompt: "Each missing item hid one part of the stranger in Iping. Pick an item, then the part it covered.",
    items: [
      { id: "bandages", text: "Bandages" },
      { id: "glasses", text: "Dark glasses" },
      { id: "nose", text: "A false nose" },
      { id: "whiskers", text: "Bushy side-whiskers" },
      { id: "hat", text: "A large hat" },
    ],
    slots: [
      { id: "forehead", text: "Wrapped round his forehead" },
      { id: "eyes", text: "Over his eyes" },
      { id: "middle", text: "The middle of his face" },
      { id: "cheeks", text: "Down his cheeks" },
      { id: "top", text: "The top of his head" },
    ],
    answer: { bandages: "forehead", glasses: "eyes", nose: "middle", whiskers: "cheeks", hat: "top" },
    wrong: "Picture Mrs Hall's stranger, from the top down. Where would that go?",
    solved: [
      { who: "wren", text: "Every piece of Mrs Hall's stranger came out of this shop." },
      { who: "wren", text: "He didn't just need clothes. He needed something to hide the empty space above his shoulders." },
    ],
    effects: [{ give: "clothes-and-face" }],
  },

  trail: {
    prompt: "Follow the footprints. Click each one.",
    solved: [
      { who: "narration", text: "Fainter with every step... and then nothing at all." },
      { who: "wren", text: "Bare feet, fresh mud, and nobody standing in them. Feet that leave mud are solid, not ghostly." },
    ],
    effects: [{ give: "footprints" }],
  },

  reenactment: {
    title: "Put his whole story in order",
    prompt: "The chapter doesn't tell it in order. Put what really happened first, first.",
    moments: [
      { id: "boys", text: "Two boys see muddy bare footprints on some steps" },
      { id: "train", text: "He takes a train to Iping and stays at the inn" },
      { id: "drugs", text: "He swallows rare drugs and becomes transparent" },
      { id: "store", text: "He spends a night in a big London store" },
      { id: "landlord", text: "His landlord tries to throw him out" },
      { id: "chased", text: "He oversleeps, is chased, and strips to escape" },
      { id: "fire", text: "He sets fire to the house in revenge" },
      { id: "drury", text: "He takes a disguise in Drury Lane and robs the shopkeeper" },
      { id: "strip", text: "He takes off his clothes to get away unseen" },
      { id: "iping", text: "He robs the clergyman, unmasks, and escapes Jaffers" },
    ],
    order: ["drugs", "landlord", "fire", "strip", "boys", "store", "chased", "drury", "train", "iping"],
    wrong: "Not quite. The chapter opens with the boys, but that isn't where his story starts. What had to happen before he could leave invisible footprints?",
    clues: {
      drugs: "The drugs come before the landlord. The chapter tells us he made himself invisible first. The trouble at the house comes after that.",
      landlord: "The fire was his revenge. What had to happen first, for him to want revenge?",
      fire: "He took off his clothes to get away unseen. Get away from what?",
      strip: "The boys saw footprints and nobody above them. So his clothes were already off by then.",
      boys: "He was wandering the streets without clothes when he stepped in that mud. He went into the store afterwards, to get warm.",
      store: "He can't oversleep in the store before he has spent the night there.",
      chased: "In Drury Lane he was looking for clothes again. How had he lost the ones from the store?",
      drury: "Mrs Hall's stranger arrived in bandages and dark glasses. So where had he been before the train?",
      train: "He can't rob anybody in Iping before he gets there.",
    },
    solved: [
      { who: "wren", text: "The chapter starts with the footprints. But they come fifth in his story." },
      { who: "wren", text: "First the drugs and the fire. Then a freezing winter in London, and a train to Iping." },
      { who: "wren", text: "Now there's one person left who's got it all wrong. That reporter, back at the burnt house." },
    ],
    effects: [{ flag: "timeline-done" }],
  },

  board: {
    id: "character",
    question: "What kind of man is Griffin?",
    intro: [
      { who: "wren", text: "Exam question, detective: what kind of man is he? Every answer needs proof." },
      { who: "wren", text: "We still have our cards from Iping. Use them too." },
    ],
    claims: [
      {
        id: "science",
        text: "His invisibility was science, not magic.",
        valid: ["rare-drugs", "footprints", "naked-escape", "chased"],
        required: ["rare-drugs"],
        min: 2,
        wrong: {
          witchcraft: "That's what Iping believed. Believing it doesn't make it true.",
          "landlords-fire": "The fire shows what he did, not how his invisibility works.",
          "attack-from-behind": "That shows how cruel he was, not how invisibility works.",
          "stolen-disguise": "A disguise hides him. It doesn't explain why he needed hiding.",
          "night-in-store": "That shows he needed food and warmth. What shows he's a solid body?",
        },
        solved: "Rare drugs, not spells. And a body solid enough to leave mud on the steps.",
      },
      {
        id: "lawless",
        text: "He broke the law whenever it suited him.",
        valid: ["landlords-fire", "attack-from-behind", "night-in-store", "stolen-disguise", "empty-study", "sudden-cash"],
        required: [],
        min: 2,
        wrong: {
          "rare-drugs": "Swallowing drugs for his experiment wasn't a crime. What did he do to other people?",
          footprints: "Walking down a street isn't against the law.",
          "clothes-and-face": "That's why he went to the shop. What did he do there?",
          "naked-escape": "Taking his clothes off isn't the crime. What was he running from?",
          chased: "Being chased isn't the crime. What had he done in the store?",
          witchcraft: "That's village gossip, not something he did.",
        },
        solved: "Arson, theft, robbery. The book's word for him is ‘lawless’.",
      },
      {
        id: "cruel",
        text: "He was cruel to anyone who got in his way.",
        valid: ["attack-from-behind", "landlords-fire", "shirt-that-flew"],
        required: ["attack-from-behind"],
        min: 2,
        wrong: {
          "night-in-store": "He took things, but nobody in the store was hurt.",
          "stolen-disguise": "Taking things is theft. Who did he actually hurt?",
          "rare-drugs": "That's about his science, not how he treated people.",
          "sudden-cash": "That's about money. Who did he hurt?",
          "empty-study": "Nobody was hurt in the study. Who did he actually harm?",
          chased: "He ran away; he didn't hurt anyone there.",
        },
        solved: "He burned a man's house for revenge, hit a shopkeeper from behind, and knocked out a constable.",
      },
    ],
    wrongDefault: "That card doesn't prove this statement. Think about what it actually shows.",
    outro: [
      { who: "wren", text: "A brilliant scientist. But lawless, and cruel when it suited him." },
      { who: "wren", text: "One last job before we write it up: get his story in the right order." },
    ],
    effects: [{ flag: "board-solved" }, { open: "reenact" }],
  },

  confrontation: {
    id: "set-it-straight",
    npc: "reporter",
    title: "Set the reporter straight",
    intro: [
      { who: "reporter", text: "Here it is! ‘THE LONDON PHANTOM’. Front page tomorrow." },
      { who: "wren", text: "Read it out. We'll tell you what's true." },
    ],
    statements: [
      {
        id: "ghost",
        says: "A ghost drank a magic potion and walked through London!",
        answer: ["rare-drugs", "footprints"],
        rebut: "That doesn't stop him being a ghost, does it?",
        breaks: [
          { who: "wren", text: "Rare drugs, not a potion. And ghosts don't leave muddy footprints. He was transparent, but as solid as glass." },
        ],
      },
      {
        id: "store-fire",
        says: "The phantom burned down the big store in revenge!",
        answer: ["landlords-fire"],
        rebut: "Fine, but he still burned the store.",
        breaks: [{ who: "wren", text: "Wrong building. He set fire to his landlord's house, because the landlord tried to throw him out." }],
      },
      {
        id: "invisible-clothed",
        says: "Bold as brass, he went about invisible in his fine new clothes.",
        answer: ["chased", "naked-escape", "shirt-that-flew"],
        rebut: "That doesn't tell me anything about his clothes.",
        breaks: [{ who: "wren", text: "His clothes could always be seen. To vanish, he had to take them off." }],
      },
      {
        id: "paid",
        says: "He paid a Drury Lane shop handsomely for his costume.",
        answer: ["attack-from-behind"],
        rebut: "So he went shopping. What of it?",
        breaks: [{ who: "wren", text: "Paid? He hit the shopkeeper from behind and robbed him of all the money he could find." }],
      },
      {
        id: "summer",
        says: "And all on one warm summer's night!",
        answer: ["night-in-store", "chased"],
        rebut: "Weather's not important. Summer sounds nicer.",
        breaks: [{ who: "wren", text: "It was mid-winter. Bitterly cold. That's why he needed the store at all." }],
      },
    ],
    outro: [
      { who: "reporter", text: "No ghost. No potion. Just a clever man who used his cleverness for himself." },
      { who: "reporter", text: "It's not as exciting. But it's true. I'll write it properly." },
      { who: "wren", text: "Drugs, fire, footprints, store, theatre shop, Iping. That's his whole trail." },
      { who: "wren", text: "A brilliant scientist, and rather a lawless person. Now let's go back to Iping." },
    ],
    effects: [{ flag: "act2-done" }],
    when: { flags: ["timeline-done"] },
  },

  resume: [{ when: { flags: ["board-solved"], notFlags: ["timeline-done"] }, open: "reenact" }],

  intro: [
    { who: "wren", text: "London. Smoke, mud and a million people. Somewhere in this city, Griffin's story started." },
    { who: "wren", text: "We'll follow his trail backwards. Those two boys over there look like they've seen something." },
    { who: "wren", text: "If you get stuck, click me." },
  ],

  objectives: [
    {
      id: "street",
      text: "Find out what the two boys saw.",
      when: { notEvidence: ["footprints"] },
      hints: [
        "The two boys are standing on this street. Talk to them.",
        "Ask the boys what they saw, then look at the muddy steps.",
        "Click the steps of the house in the middle, then click each footprint in turn.",
      ],
    },
    {
      id: "gather",
      text: "Follow his trail: the burnt house, the big store and Drury Lane.",
      when: { notFlags: ["board-unlocked"] },
      hints: ["", "", ""],
    },
    {
      id: "board",
      text: "Open the deduction board. What kind of man is Griffin?",
      when: { notFlags: ["board-solved"] },
      hints: [
        "Each statement needs at least two cards that prove it.",
        "Science: what made him invisible, and what shows he's solid? Lawless: which crimes did he commit? Cruel: who did he hurt?",
        "Science: The Rare Drugs and Footprints without Feet. Lawless: The Landlord's Fire and The Attack from Behind. Cruel: The Attack from Behind and The Landlord's Fire.",
      ],
    },
    {
      id: "timeline",
      text: "Put his whole story in the order it really happened.",
      when: { notFlags: ["timeline-done"] },
      hints: [
        "The chapter starts in the middle. What had to happen before he could leave invisible footprints?",
        "First the drugs, then the landlord and the fire. The boys come after that.",
        "Drugs, landlord, fire, clothes off, boys, store, chased, Drury Lane, train, Iping.",
      ],
    },
    {
      id: "report",
      text: "Go back to the burnt house and set the reporter straight.",
      when: { notFlags: ["act2-done"] },
      hints: [
        "The reporter is outside the burnt house, down the alley on the left of the street.",
        "Talk to the reporter and choose ‘I know what really happened’.",
        "Answer each claim with the card that proves it wrong.",
      ],
    },
  ],

  boardNeeds: [
    { evidence: "naked-escape", hint: "At the burnt house, work out how he got away from the fire without being seen." },
    { evidence: "clothes-and-face", hint: "Ask the Drury Lane shopkeeper what was taken, then look at the stock book in the shop." },
    { evidence: "footprints", hint: "Ask the two boys what they saw, then follow the footprints from the steps." },
    { evidence: "rare-drugs", hint: "The burnt house is down the alley on the left of the street. Look at the papers on the ground." },
    { evidence: "landlords-fire", hint: "Ask the reporter at the burnt house who lived there, and how the fire started." },
    { evidence: "night-in-store", hint: "The big store is off the right of the street. Talk to the assistant, then work out how he spent the night." },
    { evidence: "attack-from-behind", hint: "Drury Lane is off the left of the street. Ask the shopkeeper what happened to him." },
  ],

  learned: [
    { text: "Griffin was a brilliant scientist. He swallowed rare drugs and became as transparent as glass, but still as solid as glass.", page: "p. 26" },
    { text: "He was brilliant, but rather a lawless person.", page: "p. 26" },
    { text: "His landlord disliked him and tried to throw him out. In revenge, Griffin set fire to the house.", page: "p. 26" },
    { text: "To escape unseen he took off his clothes, and became a homeless wanderer with no clothes and no money.", page: "p. 26" },
    { text: "Two boys saw fresh muddy prints of bare feet appear on some steps and fade away down the street. He escaped them easily.", page: "pp. 26–27" },
    { text: "In mid-winter he spent a night in a big London store: shoes, overcoat and hat, cold meat and coffee, sweets and wine, a bed of quilts.", page: "p. 27" },
    { text: "He overslept, was chased by assistants, and escaped only by taking off his new clothes, in the chill January air.", page: "pp. 27–28" },
    { text: "In Drury Lane he took bandages, dark glasses, a false nose, bushy side-whiskers and a large hat, then attacked the shopkeeper from behind and robbed him.", page: "p. 28" },
    { text: "The chapter opens with the footprints, but his story begins with the drugs and the fire.", page: "pp. 26–28" },
  ],
  doneFlag: "act2-done",
  next: {
    title: "Next: The Voice in the Bar",
    teaser: "Back in Iping, the bar is empty at dusk. Or is it? Someone you can't see wants to tell you his side of the story.",
    act: 3,
  },
  outro: [],
};
