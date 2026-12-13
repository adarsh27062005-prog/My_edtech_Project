import type { CaseFile } from "./types";

/**
 * Case 1, Act 1: "The Haunted Village".
 * Source: NCERT "Footprints without Feet" (Class 10 supplementary reader), ch. 5, pp. 26–31.
 * Fact IDs (F01–F46) refer to docs/case-01-footprints-without-feet.md, section 2.
 * Lines marked [frame] in comments are invented around the story, never inside it.
 */

const AMBER = 0xffab52;
const COLD = 0x9fc2ff;

export const case01: CaseFile = {
  id: "case-01",
  title: "The Footprints Case",
  act: "Act 1: The Haunted Village",
  source: "Based on “Footprints without Feet” by H.G. Wells, NCERT Class 10",
  start: { location: "village", at: { x: 760, y: 700 } },

  characters: {
    detective: { id: "detective", name: "You", role: "Detective", art: "detective", faces: "right", tint: "#c9d4e0" },
    wren: { id: "wren", name: "Wren", role: "Your partner. Sharp, and she knows it.", art: "wren", faces: "left", tint: "#e3b04b" },
    "mrs-hall": { id: "mrs-hall", name: "Mrs Hall", role: "The landlord's wife at the village inn. The stranger stayed with her.", art: "mrs-hall", faces: "left", tint: "#8fb0d8" },
    landlord: { id: "landlord", name: "The landlord", role: "Runs the inn with Mrs Hall. A man of few words.", art: "landlord", faces: "left", tint: "#c4a27a" },
    clergyman: { id: "clergyman", name: "The clergyman", role: "His study was robbed very early in the morning.", art: "clergyman", faces: "left", tint: "#b9b9c9" },
    "clergy-wife": { id: "clergy-wife", name: "The clergyman's wife", role: "Woke with her husband to noises in the study.", art: "clergy-wife", faces: "left", tint: "#b98aa6" },
    jaffers: { id: "jaffers", name: "Mr Jaffers", role: "The village constable. Tried to arrest the stranger.", art: "jaffers", faces: "left", tint: "#8aa0c9" },
  },

  locations: {
    village: {
      id: "village",
      name: "Iping, the village street",
      called: "the village street",
      bg: "village",
      walk: { x0: 40, x1: 1330, y0: 628, y1: 752 },
      height: { back: 160, front: 285 },
      light: 0xc7d1e2,
      ambience: "wind",
      fx: {
        snow: "heavy",
        prints: true,
        glows: [
          { x: 470, y: 515, r: 95, color: AMBER, flicker: 0.25, alpha: 0.45 },
          { x: 656, y: 515, r: 95, color: AMBER, flicker: 0.25, alpha: 0.45 },
          { x: 540, y: 488, r: 38, color: AMBER, flicker: 0.6, alpha: 0.7 },
          { x: 614, y: 488, r: 38, color: AMBER, flicker: 0.6, alpha: 0.7 },
          { x: 462, y: 232, r: 40, color: AMBER, flicker: 0.2, alpha: 0.35 },
          { x: 252, y: 520, r: 50, color: AMBER, flicker: 0.2, alpha: 0.3 },
        ],
      },
      exits: [
        { id: "to-inn", label: "The inn", to: "inn-bar", rect: { x: 540, y: 470, w: 64, h: 140 }, stand: { x: 572, y: 640 }, arrive: { x: 150, y: 705 } },
        { id: "to-study", label: "The clergyman's house", to: "study", rect: { x: 1250, y: 470, w: 126, h: 298 }, stand: { x: 1300, y: 700 }, arrive: { x: 150, y: 725 } },
        { id: "to-jaffers", label: "Constable Jaffers' cottage", to: "jaffers", rect: { x: 55, y: 495, w: 85, h: 175 }, stand: { x: 120, y: 680 }, arrive: { x: 1050, y: 680 } },
      ],
      npcs: [],
      hotspots: [
        {
          id: "inn-sign",
          label: "The inn sign",
          rect: { x: 560, y: 320, w: 110, h: 140 },
          stand: { x: 640, y: 650 },
          variants: [{ lines: [
            { who: "narration", text: "The village inn. Lamplight in every window, and the snow by the door trampled flat by half of Iping." },
            { who: "wren", text: "Everyone in the village has been through that door since yesterday. Our turn." },
          ] }],
        },
        {
          id: "church",
          label: "The church tower",
          rect: { x: 1135, y: 115, w: 150, h: 340 },
          stand: { x: 1100, y: 660 },
          variants: [{ lines: [
            { who: "narration", text: "The church tower, grey in the snow. The clergyman's house is along the lane to the right." },
          ] }],
        },
      ],
    },

    "inn-bar": {
      id: "inn-bar",
      name: "The inn, the bar room",
      called: "the bar at the inn",
      bg: "inn-bar",
      walk: { x0: 70, x1: 955, y0: 592, y1: 756 },
      height: { back: 330, front: 440 },
      light: 0xf4dfc6,
      ambience: "fire",
      fx: {
        dust: true,
        glows: [
          { x: 232, y: 560, r: 150, color: AMBER, flicker: 1, alpha: 0.5 },
          { x: 452, y: 205, r: 75, color: AMBER, flicker: 0.4, alpha: 0.5 },
          { x: 690, y: 125, r: 80, color: AMBER, flicker: 0.4, alpha: 0.5 },
          { x: 1100, y: 80, r: 90, color: AMBER, flicker: 0.4, alpha: 0.55 },
        ],
      },
      exits: [
        { id: "to-street", label: "Back to the street", to: "village", rect: { x: 0, y: 430, w: 62, h: 338 }, stand: { x: 85, y: 705 }, arrive: { x: 575, y: 660 } },
        { id: "to-room", label: "Upstairs: the stranger's room", to: "inn-room", rect: { x: 455, y: 230, w: 170, h: 250 }, stand: { x: 555, y: 600 }, arrive: { x: 1140, y: 700 } },
      ],
      npcs: [
        { id: "mrs-hall", at: { x: 742, y: 718 }, facing: "left" },
        { id: "landlord", at: { x: 900, y: 660 }, facing: "left" },
      ],
      hotspots: [
        {
          id: "fireplace",
          label: "The fireplace",
          rect: { x: 130, y: 400, w: 200, h: 240 },
          stand: { x: 330, y: 690 },
          variants: [{ lines: [
            { who: "narration", text: "A low fire. The chairs nearest it still stand at odd angles, pushed back in a hurry." },
            { who: "wren", text: "This is where it happened. The bar was full when he tore off his disguise." },
          ] }],
        },
        {
          id: "counter",
          label: "The bar counter",
          rect: { x: 990, y: 330, w: 386, h: 300 },
          stand: { x: 935, y: 710 },
          variants: [{ lines: [
            { who: "narration", text: "Mugs, bottles, a damp cloth. Yesterday the people drinking here watched a man take off his own head. Today they're back for their beer." },
          ] }],
        },
        {
          id: "bar-window",
          label: "The window",
          rect: { x: 0, y: 130, w: 115, h: 290 },
          stand: { x: 130, y: 690 },
          variants: [{ lines: [
            { who: "narration", text: "Snow, still falling. Nobody comes to a village like this in the middle of winter. That's what made the stranger stand out." },
          ] }],
        },
      ],
    },

    "inn-room": {
      id: "inn-room",
      name: "The inn, the stranger's room",
      called: "the stranger's room upstairs at the inn",
      bg: "inn-room",
      walk: { x0: 120, x1: 1250, y0: 660, y1: 756 },
      height: { back: 385, front: 430 },
      light: 0xb9c5d9,
      ambience: "room",
      fx: {
        dust: true,
        glows: [
          { x: 958, y: 356, r: 75, color: AMBER, flicker: 0.8, alpha: 0.6 },
          { x: 912, y: 165, r: 170, color: COLD, flicker: 0, alpha: 0.16 },
        ],
      },
      exits: [
        { id: "to-bar", label: "Back down to the bar", to: "inn-bar", rect: { x: 1170, y: 60, w: 165, h: 470 }, stand: { x: 1160, y: 690 }, arrive: { x: 560, y: 610 } },
      ],
      npcs: [],
      hotspots: [
        {
          id: "bed",
          label: "The bed",
          rect: { x: 20, y: 320, w: 500, h: 330 },
          stand: { x: 420, y: 700 },
          variants: [{ lines: [
            { who: "narration", text: "I put my hand under the covers. Stone cold." },
            { who: "wren", text: "So he got up long before Mrs Hall opened that door. He'd been awake for some time." },
          ], effects: [{ flag: "saw-bed" }] }],
        },
        {
          id: "hat",
          label: "The hat on the bedpost",
          rect: { x: 488, y: 188, w: 86, h: 112 },
          stand: { x: 520, y: 690 },
          variants: [
            { when: { heard: ["landlord:room"] }, lines: [
              { who: "narration", text: "The wide hat the landlord saw leap off this bedpost and fly into his wife's face." },
              { who: "wren", text: "Hats don't jump. Something lifted it." },
            ] },
            { lines: [{ who: "narration", text: "A wide hat hangs from the bedpost. One of the things he hid under." }] },
          ],
        },
        {
          id: "chair",
          label: "The armchair",
          rect: { x: 545, y: 300, w: 190, h: 290 },
          stand: { x: 640, y: 690 },
          variants: [
            { when: { heard: ["mrs-hall:haunting"] }, lines: [
              { who: "narration", text: "Mrs Hall's chair. The one that ‘came alive’ and charged at her, legs first." },
              { who: "wren", text: "A chair that charges legs-first is a chair being held by somebody. Somebody we can't see." },
            ] },
            { lines: [{ who: "narration", text: "A sturdy wooden armchair. It doesn't look like it could hurt anyone." }] },
          ],
        },
        {
          id: "clothes",
          label: "Clothes and bandages on the floor",
          rect: { x: 455, y: 525, w: 640, h: 150 },
          stand: { x: 800, y: 700 },
          variants: [{ lines: [
            { who: "narration", text: "His coat, his clothes, the long white bandages he always wore. All of it left lying on the floor." },
            { who: "wren", text: "If he'd left the room, he'd have left in his clothes. Unless he didn't need them to go unseen." },
          ], effects: [{ flag: "saw-clothes" }] }],
        },
        {
          id: "table",
          label: "The table of bottles",
          rect: { x: 750, y: 305, w: 260, h: 130 },
          stand: { x: 880, y: 690 },
          variants: [{ lines: [
            { who: "narration", text: "Glass flasks, bottles, a notebook, a burnt-down candle. He told Mrs Hall he'd come here to be left alone with his work." },
            { who: "wren", text: "A scientist, then. Remember that." },
          ] }],
        },
        {
          id: "lock",
          label: "The lock",
          rect: { x: 1080, y: 250, w: 90, h: 140 },
          stand: { x: 1100, y: 690 },
          variants: [{ lines: [
            { who: "narration", text: "A heavy iron lock. Mrs Hall says he always kept this door shut and locked, and flew into a rage if anyone came in." },
          ] }],
        },
        {
          id: "reenact",
          label: "Where Mrs Hall stood",
          rect: { x: 250, y: 660, w: 220, h: 100 },
          stand: { x: 360, y: 715 },
          showWhen: { heard: ["mrs-hall:haunting", "landlord:room"], notEvidence: ["haunted-room"] },
          variants: [{ lines: [
            { who: "wren", text: "We've heard both of them now. Let's rebuild exactly what happened in here, in order." },
          ], effects: [{ open: "reenact" }] }],
        },
      ],
    },

    study: {
      id: "study",
      name: "The clergyman's study",
      called: "the clergyman's house",
      bg: "study",
      walk: { x0: 110, x1: 1180, y0: 662, y1: 758 },
      height: { back: 400, front: 450 },
      light: 0xc6ccdc,
      ambience: "room",
      fx: {
        dust: true,
        glows: [
          { x: 190, y: 198, r: 80, color: AMBER, flicker: 0.7, alpha: 0.55 },
          { x: 1210, y: 250, r: 210, color: COLD, flicker: 0, alpha: 0.14 },
        ],
      },
      exits: [
        { id: "to-street", label: "Back to the street", to: "village", rect: { x: 0, y: 450, w: 72, h: 318 }, stand: { x: 112, y: 725 }, arrive: { x: 1260, y: 700 } },
      ],
      npcs: [
        { id: "clergyman", at: { x: 420, y: 712 }, facing: "right" },
        { id: "clergy-wife", at: { x: 1120, y: 740 }, facing: "left" },
      ],
      hotspots: [
        {
          id: "desk",
          label: "The desk",
          rect: { x: 475, y: 415, w: 620, h: 150 },
          stand: { x: 900, y: 700 },
          variants: [{ lines: [
            { who: "narration", text: "One drawer pulled right out, and empty. This is where the housekeeping money was kept." },
          ] }],
        },
        {
          id: "curtains",
          label: "The curtains",
          rect: { x: 975, y: 40, w: 140, h: 420 },
          stand: { x: 1060, y: 700 },
          variants: [{ lines: [
            { who: "narration", text: "Heavy velvet curtains. They searched behind them. Nobody." },
          ] }],
        },
        {
          id: "fireplace",
          label: "The fireplace",
          rect: { x: 195, y: 320, w: 270, h: 270 },
          stand: { x: 330, y: 700 },
          variants: [{ lines: [
            { who: "narration", text: "They even looked up the chimney. Nothing up there but soot." },
          ] }],
        },
        {
          id: "poker",
          label: "The poker",
          rect: { x: 140, y: 430, w: 78, h: 190 },
          stand: { x: 200, y: 705 },
          variants: [{ lines: [
            { who: "narration", text: "The iron poker the clergyman grabbed before he flung the door open and shouted ‘Surrender!’ at an empty room." },
          ] }],
        },
        {
          id: "books",
          label: "The bookshelves",
          rect: { x: 480, y: 60, w: 470, h: 330 },
          stand: { x: 700, y: 690 },
          variants: [{ lines: [
            { who: "narration", text: "Sermons, hymn books, a dusty encyclopaedia. Nothing here a thief would want. He came for the money." },
          ] }],
        },
      ],
    },

    jaffers: {
      id: "jaffers",
      name: "Constable Jaffers' cottage",
      called: "Constable Jaffers' cottage",
      bg: "jaffers",
      walk: { x0: 80, x1: 1290, y0: 628, y1: 760 },
      height: { back: 430, front: 490 },
      light: 0xf1dcc4,
      ambience: "fire",
      fx: {
        glows: [
          { x: 330, y: 400, r: 170, color: AMBER, flicker: 1, alpha: 0.55 },
          { x: 1300, y: 250, r: 150, color: COLD, flicker: 0, alpha: 0.12 },
        ],
      },
      exits: [
        { id: "to-street", label: "Back to the street", to: "village", rect: { x: 960, y: 100, w: 200, h: 460 }, stand: { x: 1060, y: 655 }, arrive: { x: 135, y: 700 } },
      ],
      npcs: [{ id: "jaffers", at: { x: 1210, y: 740 }, facing: "left" }],
      hotspots: [
        {
          id: "helmet",
          label: "The helmet",
          rect: { x: 495, y: 318, w: 122, h: 132 },
          stand: { x: 560, y: 680 },
          variants: [{ lines: [
            { who: "narration", text: "Constable Jaffers' helmet, polished and waiting. It didn't help him much yesterday." },
          ] }],
        },
        {
          id: "warrant",
          label: "The warrant",
          rect: { x: 680, y: 392, w: 148, h: 80 },
          stand: { x: 750, y: 680 },
          variants: [
            { when: { evidence: ["warrant"] }, lines: [{ who: "narration", text: "The magistrate's warrant. A warrant meant arrest, head or no head." }] },
            { lines: [
              { who: "narration", text: "A warrant from the magistrate, with a red wax seal. This is why Jaffers went to the inn." },
              { who: "wren", text: "Ask him about it. A constable doesn't arrest a man without a head unless he has to." },
            ] },
          ],
        },
        {
          id: "truncheon",
          label: "The truncheon",
          rect: { x: 550, y: 400, w: 130, h: 85 },
          stand: { x: 620, y: 680 },
          variants: [{ lines: [
            { who: "narration", text: "His wooden truncheon. Not much use against somebody you can't see." },
          ] }],
        },
        {
          id: "bandage",
          label: "The roll of bandage",
          rect: { x: 845, y: 405, w: 62, h: 60 },
          stand: { x: 860, y: 680 },
          variants: [{ lines: [
            { who: "narration", text: "Fresh bandage. In this village, the stranger wore bandages to hide. Now the constable wears them to heal." },
          ] }],
        },
        {
          id: "hearth",
          label: "The armchair by the fire",
          rect: { x: 15, y: 290, w: 255, h: 310 },
          stand: { x: 270, y: 690 },
          variants: [{ lines: [
            { who: "narration", text: "A warm chair by a good fire. Jaffers looks like he'd rather be in it than standing up answering questions." },
          ] }],
        },
      ],
    },
  },

  conversations: {
    "mrs-hall": {
      npc: "mrs-hall",
      greeting: [
        { who: "mrs-hall", text: "Oh! Another visitor. You're not from the newspapers, are you? I've had enough of people staring at my bar." },
        { who: "wren", text: "We're detectives, Mrs Hall. We want to know what really happened." },
        { who: "mrs-hall", text: "Detectives! Well. Ask what you like. I've nothing to hide, unlike some." },
      ],
      again: [{ who: "mrs-hall", text: "Back again? Mind the floor, it's only just been swept." }],
      topics: [
        {
          id: "stranger",
          ask: "Who was the stranger?",
          lines: [
            { who: "mrs-hall", text: "He turned up in the middle of winter, if you please. Nobody comes to Iping in winter." },
            { who: "mrs-hall", text: "Wrapped up from head to toe. Bandages round his forehead, dark glasses, great bushy whiskers, a big hat. The whole village was talking about him by supper." },
            { who: "mrs-hall", text: "I did my best to be friendly. Hardly a word out of him. He said he'd come for peace and quiet to do his work, and that an accident had hurt his face." },
            { who: "wren", text: "Bandages, glasses, whiskers, a hat. That's a lot of hiding for one face." },
          ],
          effects: [{ give: "stranger-in-winter" }],
        },
        {
          id: "patience",
          ask: "Why did you put up with him?",
          when: { heard: ["mrs-hall:stranger"] },
          lines: [
            { who: "mrs-hall", text: "He was a scientist, wasn't he? They're all a bit odd. And he'd paid me in advance, which is more than most do." },
            { who: "mrs-hall", text: "Strange habits and a nasty temper, mind. But money is money." },
          ],
          effects: [{ give: "paid-in-advance" }],
        },
        {
          id: "money",
          ask: "Did he ever run out of money?",
          when: { heard: ["mrs-hall:stranger"] },
          lines: [
            { who: "mrs-hall", text: "That he did. The money he came with didn't last. In the end he had to admit he had no ready cash." },
            { who: "mrs-hall", text: "Said he was expecting a cheque. Any day now, he said. I never saw any cheque." },
            { who: "wren", text: "Pretending a cheque is on its way. Hold on to that." },
          ],
          effects: [{ give: "promised-cheque" }],
        },
        {
          id: "morning",
          ask: "What happened yesterday morning?",
          lines: [
            { who: "mrs-hall", text: "My husband and I were up very early. And his door, the one he always kept shut and locked, was standing wide open." },
            { who: "mrs-hall", text: "We peeped in. Nobody there! But his clothes and those bandages were lying all over the floor." },
            { who: "mrs-hall", text: "And then it started. Oh, I can hardly speak of it." },
          ],
        },
        {
          id: "haunting",
          ask: "What do you mean, ‘it started’?",
          when: { heard: ["mrs-hall:morning"] },
          lines: [
            { who: "mrs-hall", text: "You'll think I'm daft. The bedroom chair came alive! Sprang into the air and charged at us, legs first." },
            { who: "mrs-hall", text: "Pushed us both right out of the room. Then the door slammed and locked behind us, all by itself." },
            { who: "mrs-hall", text: "My poor mother used to sit in that chair. To think it should rise up against me now!" },
            { who: "mrs-hall", text: "Spirits, that's what it is. He's put spirits into my furniture." },
            { who: "wren", text: "And how did it begin, before the chair?" },
            { who: "mrs-hall", text: "Ask my husband. I was too busy screaming." },
          ],
        },
        {
          id: "unmasking",
          ask: "What happened in the bar?",
          lines: [
            { who: "mrs-hall", text: "Later on, he somehow came out of that empty room. So I went to him myself, before the constable came." },
            { who: "mrs-hall", text: "I asked him straight. What have you done to my chair? And how did you get out of an empty, locked room?" },
            { who: "mrs-hall", text: "He went wild. Shouted that we didn't understand who or what he was, and he'd show us." },
            { who: "mrs-hall", text: "Off came the bandages. The whiskers. The spectacles. Even his nose! And underneath... nothing. A man with no head, standing in my bar." },
          ],
          effects: [{ give: "discarded-disguise" }],
        },
        {
          id: "village",
          ask: "What does the village think?",
          lines: [
            { who: "mrs-hall", text: "Witchcraft, the neighbours say. I say spirits. It hardly matters which, when your own furniture throws you out of a room." },
          ],
          effects: [{ give: "witchcraft" }],
        },
      ],
    },

    landlord: {
      npc: "landlord",
      greeting: [
        { who: "landlord", text: "If you've come about the chair, I'm not saying anything about the chair." },
        { who: "wren", text: "Then tell us about everything else." },
        { who: "landlord", text: "...Go on, then." },
      ],
      again: [{ who: "landlord", text: "Still here?" }],
      topics: [
        {
          id: "lodger",
          ask: "What did you make of him?",
          lines: [
            { who: "landlord", text: "Kept his door locked. Shouted if you knocked. Paid up front at first, so I kept my mouth shut." },
            { who: "landlord", text: "Then the money ran out. Then the clergyman gets robbed. And straight after, our lodger, who hasn't a penny, is suddenly paying in ready cash." },
            { who: "landlord", text: "Funny, that." },
          ],
          effects: [{ give: "sudden-cash" }],
        },
        {
          id: "room",
          ask: "What did you see in his room?",
          when: { heard: ["mrs-hall:morning"] },
          lines: [
            { who: "landlord", text: "...Fine. The chair. But only the start, mind." },
            { who: "landlord", text: "We're standing in there, and my wife gasps. Says she heard a sniff, right up close to her ear." },
            { who: "landlord", text: "Next moment the hat leaps off the bedpost and flies straight in her face." },
            { who: "landlord", text: "Then the chair goes for us. You'll have heard the rest from her." },
          ],
        },
        {
          id: "theory",
          ask: "What do you think he is?",
          lines: [
            { who: "landlord", text: "Witchcraft? Not me. He drank some potion and turned himself into a ghost, mark my words. Science, they call it." },
            { who: "wren", text: "A potion and a ghost. Remember that. We'll find out if he's right." },
          ],
          effects: [{ flag: "heard-potion-ghost" }],
        },
      ],
    },

    clergyman: {
      npc: "clergyman",
      greeting: [
        { who: "clergyman", text: "Extraordinary. Quite extraordinary. Oh, you've come about the... yes. Yes, of course. Please." },
      ],
      again: [{ who: "clergyman", text: "Extraordinary affair. Have I said that? I have. Yes." }],
      topics: [
        {
          id: "night",
          ask: "What happened?",
          lines: [
            { who: "clergyman", text: "We were woken very early in the morning. Noises, downstairs, in my study." },
            { who: "clergyman", text: "We crept down, my wife and I, very quietly. And we heard it: the chink of money. Someone was at my desk, taking money out of it." },
            { who: "clergyman", text: "I took up the poker, flung open the door and cried ‘Surrender!’" },
            { who: "clergyman", text: "And there was nobody there. Nobody at all." },
          ],
        },
        {
          id: "search",
          ask: "Did you search the room?",
          when: { heard: ["clergyman:night"] },
          lines: [
            { who: "clergyman", text: "Under the desk. Behind the curtains. Up the chimney, even! Not a sign of anybody." },
            { who: "clergyman", text: "And yet the desk had been opened, and the housekeeping money was gone." },
            { who: "clergyman", text: "An extraordinary affair. I've been saying so all day." },
          ],
          effects: [{ give: "empty-study" }],
        },
        {
          id: "suspect",
          ask: "Who do you suspect?",
          lines: [
            { who: "clergyman", text: "Oh, I couldn't. A man in my position doesn't go about suspecting people." },
            { who: "clergyman", text: "My wife, however... has opinions." },
          ],
        },
      ],
    },

    "clergy-wife": {
      npc: "clergy-wife",
      greeting: [
        { who: "clergy-wife", text: "Good. Someone sensible at last. My husband has said ‘extraordinary’ forty times since breakfast." },
      ],
      again: [{ who: "clergy-wife", text: "Yes? Ask, then." }],
      topics: [
        {
          id: "heard",
          ask: "What did you hear?",
          lines: [
            { who: "clergy-wife", text: "Coins. Quite clearly. Someone at the desk, taking our housekeeping money." },
            { who: "clergy-wife", text: "When the door flew open the room was empty. But that money was being taken while we stood outside the door. I'm certain of it." },
          ],
        },
        {
          id: "suspect",
          ask: "Who do you suspect?",
          lines: [
            { who: "clergy-wife", text: "The stranger at the inn, naturally. Everybody knew he'd run out of money." },
            { who: "clergy-wife", text: "And now, after our burglary, he suddenly has cash to spend. I don't believe in spirits. I believe in arithmetic." },
          ],
          effects: [{ give: "sudden-cash" }],
        },
      ],
    },

    jaffers: {
      npc: "jaffers",
      greeting: [
        { who: "jaffers", text: "Constable Jaffers. And I'll thank you not to stare at the bandage." },
      ],
      again: [{ who: "jaffers", text: "Still on the case? Good. Somebody ought to be." }],
      topics: [
        {
          id: "arrest",
          ask: "Why did you go to the inn?",
          lines: [
            { who: "jaffers", text: "They sent for me quietly, on account of the burglary at the clergyman's." },
            { who: "jaffers", text: "When I got there, there he was in the bar: a man with no head. I'll admit I was surprised." },
            { who: "jaffers", text: "But I had a warrant from the magistrate. And a warrant's a warrant. Head or no head, he was coming with me." },
          ],
          effects: [{ give: "warrant" }],
        },
        {
          id: "struggle",
          ask: "What happened when you grabbed him?",
          when: { heard: ["jaffers:arrest"] },
          lines: [
            { who: "jaffers", text: "The minute I laid hands on him, he started throwing off his clothes. One thing after another." },
            { who: "jaffers", text: "And the more he threw off, the less of him there was to see." },
            { who: "jaffers", text: "Then a shirt flew up into the air, all on its own. After that I was wrestling a man I couldn't see at all." },
            { who: "jaffers", text: "Folk tried to help me. They got hit by blows from nowhere." },
          ],
        },
        {
          id: "escape",
          ask: "How did he get away?",
          when: { heard: ["jaffers:struggle"] },
          lines: [
            { who: "jaffers", text: "I made one last grab for him. Next thing I knew I was flat on the floor, knocked out cold." },
            { who: "jaffers", text: "Everyone shouting ‘Hold him!’ But he'd shaken himself free, and nobody knew where to lay hands on him." },
            { who: "wren", text: "He can disappear, but only once his clothes come off. That's important." },
          ],
          effects: [{ give: "shirt-that-flew" }],
        },
      ],
    },
  },

  evidence: {
    "stranger-in-winter": {
      id: "stranger-in-winter",
      title: "A Stranger in Winter",
      summary: "He arrived at the village inn in winter, wrapped in bandages, dark glasses, whiskers and a big hat. He refused to talk, wanted to be left alone for his work, and blamed an accident for his face.",
      facts: ["F21", "F22", "F23"],
      page: "p. 28",
      art: { bg: "village", x: 180, y: 90, w: 560, h: 520 },
    },
    "paid-in-advance": {
      id: "paid-in-advance",
      title: "Paid in Advance",
      summary: "Mrs Hall thought him an eccentric scientist, and he had paid her in advance. So she excused his strange habits and his irritable temper.",
      facts: ["F24"],
      page: "p. 28",
      art: { bg: "inn-bar", x: 560, y: 60, w: 400, h: 250 },
    },
    "promised-cheque": {
      id: "promised-cheque",
      title: "The Promised Cheque",
      summary: "When his money ran out, he admitted he had no ready cash and pretended a cheque was on its way.",
      facts: ["F25"],
      page: "p. 28",
      art: { bg: "inn-room", x: 740, y: 300, w: 290, h: 150 },
    },
    "discarded-disguise": {
      id: "discarded-disguise",
      title: "The Discarded Disguise",
      summary: "In the bar, in a rage, he tore off his bandages, whiskers, spectacles and even his nose. Underneath: no head that anyone could see.",
      facts: ["F39", "F40", "F41"],
      page: "pp. 29–30",
      art: { bg: "inn-room", x: 440, y: 520, w: 680, h: 190 },
    },
    witchcraft: {
      id: "witchcraft",
      title: "Witchcraft and Spirits",
      summary: "Mrs Hall believes the stranger put spirits into her furniture. The neighbours blame witchcraft.",
      facts: ["F34", "F35"],
      page: "p. 29",
      art: { bg: "village", x: 1110, y: 110, w: 220, h: 380 },
    },
    "sudden-cash": {
      id: "sudden-cash",
      title: "Sudden Cash",
      summary: "He had admitted he had no money. Yet soon after the clergyman was robbed, he suddenly had ready cash.",
      facts: ["F36", "F37"],
      page: "p. 29",
      art: { bg: "inn-bar", x: 980, y: 300, w: 396, h: 300 },
    },
    "empty-study": {
      id: "empty-study",
      title: "The Empty Study",
      summary: "Very early in the morning, the clergyman and his wife heard money being taken from the desk. The room was empty when they burst in, but the housekeeping money was gone.",
      facts: ["F26", "F27", "F28"],
      page: "pp. 28–29",
      art: { bg: "study", x: 470, y: 380, w: 640, h: 300 },
    },
    "haunted-room": {
      id: "haunted-room",
      title: "The Haunted Room",
      summary: "His always-locked door stood open. The bed was cold and his clothes lay on the floor. Then: a sniff, the hat flying, the chair charging, the door slamming. Someone was in the room, unseen.",
      facts: ["F30", "F31", "F32", "F33"],
      page: "p. 29",
      art: { bg: "inn-room", x: 20, y: 170, w: 740, h: 500 },
    },
    warrant: {
      id: "warrant",
      title: "A Warrant Is a Warrant",
      summary: "Jaffers had a magistrate's warrant, so the stranger had to be arrested, head or no head.",
      facts: ["F38", "F42"],
      page: "p. 30",
      art: { bg: "jaffers", x: 660, y: 380, w: 270, h: 110 },
    },
    "shirt-that-flew": {
      id: "shirt-that-flew",
      title: "The Shirt That Flew",
      summary: "As Jaffers held him, he threw off garment after garment and vanished. A shirt flew into the air. Helpers were hit by unseen blows. Jaffers was knocked out and the stranger escaped.",
      facts: ["F43", "F44", "F45", "F46"],
      page: "pp. 30–31",
      art: { bg: "jaffers", x: 810, y: 150, w: 150, h: 290 },
    },
  },

  reenactment: {
    prompt: "Put the four things that happened in the room in the order they happened.",
    moments: [
      { id: "chair", text: "The chair charges at them, legs first" },
      { id: "door", text: "The door slams and locks behind them" },
      { id: "sniff", text: "A sniff, close to Mrs Hall's ear" },
      { id: "hat", text: "The hat leaps off the bedpost into her face" },
    ],
    order: ["sniff", "hat", "chair", "door"],
    wrong: "That's not how they told it. The landlord remembers how it began. Mrs Hall remembers how it ended.",
    solved: [
      { who: "wren", text: "A sniff. The hat. The chair. The door." },
      { who: "wren", text: "Ghosts don't sniff. Someone with no clothes on, in a freezing room in the middle of winter, does." },
      { who: "wren", text: "He was in this room the whole time. They just couldn't see him." },
    ],
    effects: [{ give: "haunted-room" }],
    replay: true,
    title: "What happened in this room?",
  },

  board: {
    id: "vicarage",
    question: "Who took the clergyman's money, and how did nobody see him?",
    intro: [
      { who: "wren", text: "Right. Everything we've found goes on the board. Pin the cards that prove each statement." },
      { who: "wren", text: "Only pin what actually proves it. A good detective doesn't guess." },
    ],
    claims: [
      {
        id: "thief",
        text: "The stranger took the money.",
        valid: ["sudden-cash", "promised-cheque", "empty-study"],
        required: ["sudden-cash"],
        min: 2,
        wrong: {
          witchcraft: "That's what the village believes, not what happened. Spirits don't need housekeeping money.",
          warrant: "The warrant shows Jaffers had to arrest him. It doesn't show what he did.",
          "stranger-in-winter": "It shows he was hiding his face. Hiding isn't stealing.",
          "paid-in-advance": "That's why Mrs Hall let him stay. It was his first money, before the burglary. What happened when it ran out?",
          "discarded-disguise": "It shows what he looks like underneath, not that he took the money.",
          "haunted-room": "That proves he can be in a room unseen. It doesn't link him to the money.",
          "shirt-that-flew": "That proves he can vanish. It doesn't link him to the money.",
        },
        solved: "No money, a pretend cheque, then cash right after a burglary. The stranger is the thief.",
      },
      {
        id: "unseen",
        text: "He was in the study, but nobody could see him.",
        valid: ["empty-study", "haunted-room", "shirt-that-flew"],
        required: ["empty-study"],
        min: 2,
        wrong: {
          witchcraft: "Believing in spirits explains nothing. We need what people actually saw.",
          "sudden-cash": "That shows he had the money afterwards, not how he took it unseen.",
          "promised-cheque": "That shows he needed money, not how he went unseen.",
          warrant: "The warrant has nothing to do with being unseen.",
          "stranger-in-winter": "His disguise made him easy to notice, not hard to see.",
          "paid-in-advance": "That's why Mrs Hall let him stay. It says nothing about going unseen.",
          "discarded-disguise": "Close, but that's about his head. What shows someone was in a room and nobody saw him?",
        },
        solved: "Money taken from a room that looked empty, and a room upstairs where the same thing happened. He was there, unseen.",
      },
      {
        id: "clothes",
        text: "His body can't be seen, but his clothes can.",
        valid: ["shirt-that-flew", "discarded-disguise", "haunted-room"],
        required: [],
        min: 2,
        wrong: {
          witchcraft: "Spirits don't take their clothes off. People do.",
          "sudden-cash": "Money doesn't tell us anything about his clothes.",
          "promised-cheque": "The cheque tells us nothing about his clothes.",
          warrant: "The warrant tells us nothing about his clothes.",
          "stranger-in-winter": "That shows he covered himself up, but not that his body is invisible underneath.",
          "paid-in-advance": "That's about his money and his temper, not his clothes.",
          "empty-study": "Nobody saw any clothes in the study. What showed clothes without a body?",
        },
        solved: "A shirt flying with nobody in it. A coat on the floor of an empty room. A face that's only bandages. To vanish, he has to take his clothes off.",
      },
    ],
    wrongDefault: "That card doesn't prove this statement. Think about what it actually shows.",
    outro: [
      { who: "wren", text: "So: a man who can make his body invisible, but not his clothes. He strips, he steals, he walks out unseen." },
      { who: "wren", text: "Mrs Hall still thinks her chair is haunted. Let's go and tell her the truth." },
    ],
    effects: [{ flag: "board-solved" }],
  },

  confrontation: {
    id: "mrs-hall-truth",
    npc: "mrs-hall",
    title: "Tell Mrs Hall the truth",
    intro: [
      { who: "wren", text: "Mrs Hall, we know what happened in your inn." },
      { who: "mrs-hall", text: "Do you, now? Go on, then. Convince me." },
    ],
    statements: [
      {
        id: "spirits",
        says: "That room is haunted by spirits, I tell you!",
        answer: ["haunted-room"],
        rebut: "What's that got to do with my room? There were spirits in it, I felt them!",
        breaks: [
          { who: "mrs-hall", text: "His clothes on the floor... and the bed cold. So he'd been up for some time, and he was in there with us all along?" },
        ],
      },
      {
        id: "robbery",
        says: "Then it was the spirits who robbed the clergyman, too.",
        answer: ["sudden-cash", "promised-cheque"],
        rebut: "That proves nothing about who took the clergyman's money!",
        breaks: [
          { who: "mrs-hall", text: "No money. Waiting for a cheque that never came. Then paying in ready cash, right after the burglary. Oh, the wretch!" },
        ],
      },
      {
        id: "impossible",
        says: "But nobody can be in a room without being seen. It's impossible!",
        answer: ["shirt-that-flew", "discarded-disguise"],
        rebut: "That doesn't show me a man nobody can see!",
        breaks: [
          { who: "mrs-hall", text: "A shirt flying about with nothing inside it... A head made of bandages..." },
          { who: "mrs-hall", text: "He's not a ghost at all. He's a man. A man you can't see unless he's dressed." },
        ],
      },
    ],
    outro: [
      { who: "mrs-hall", text: "Not spirits. Not witchcraft. Just a wicked man nobody could see. I let him sleep under my roof!" },
      { who: "wren", text: "He steals. He lies. He hits people when he's cornered. And he's clever enough to make himself invisible." },
      { who: "wren", text: "And he has a name: Griffin. Remember it. Griffin, the scientist." },
      { who: "wren", text: "But a man like that doesn't come from nowhere. He came to Iping by train, from London." },
      { who: "wren", text: "That's where we're going next." },
    ],
    effects: [{ flag: "mrs-hall-convinced" }, { flag: "act1-done" }],
  },

  intro: [
    { who: "wren", text: "Iping. Snow on every roof, one constable with a bandaged head, and a whole village whispering ‘witchcraft’ over breakfast." },
    { who: "wren", text: "Here's what we know. Yesterday a stranger staying at the inn caused chaos in the bar. Constable Jaffers tried to arrest him and was knocked out cold by someone nobody could see." },
    { who: "wren", text: "And money has vanished from the clergyman's desk." },
    { who: "wren", text: "Our job: find out who the stranger was, how he did it, and what kind of man he is." },
    { who: "wren", text: "Click the ground to walk. Click people to talk, and things to look at them. If you get stuck, click me." },
  ],

  objectives: [
    {
      id: "meet",
      text: "Find out who the stranger at the inn was.",
      when: { notEvidence: ["stranger-in-winter"] },
      hints: [
        "The stranger stayed at the inn. Someone there must have seen him up close.",
        "The inn is the stone building with the lit windows. Click its door.",
        "Inside the inn, talk to Mrs Hall and ask her who the stranger was.",
      ],
    },
    {
      id: "gather",
      text: "Gather evidence. Talk to everyone, and search the stranger's room.",
      when: { notFlags: ["board-unlocked"] },
      hints: ["", "", ""],
    },
    {
      id: "board",
      text: "Open the deduction board. Who took the money, and how did nobody see him?",
      when: { notFlags: ["board-solved"] },
      hints: [
        "Every statement on the board needs at least two cards that prove it.",
        "Ask yourself what each card actually shows. Money cards prove who stole. Invisible-man cards prove how.",
        "The thief: Sudden Cash and The Empty Study. Unseen: The Empty Study and The Haunted Room. Clothes: The Shirt That Flew and The Discarded Disguise.",
      ],
    },
    {
      id: "confront",
      text: "Go back to the inn and tell Mrs Hall the truth.",
      when: { notFlags: ["mrs-hall-convinced"] },
      hints: [
        "Mrs Hall is in the bar at the inn.",
        "Talk to her and choose ‘I know what really happened’.",
        "Answer each thing she says with the card that proves her wrong.",
      ],
    },
  ],

  learned: [
    { text: "Griffin wore bandages, dark glasses, false whiskers and a big hat to hide that he had no visible head.", page: "p. 28" },
    { text: "He came to Iping in winter, wanted solitude, and claimed an accident had hurt his face.", page: "p. 28" },
    { text: "Mrs Hall put up with him because he was a scientist and paid in advance.", page: "p. 28" },
    { text: "When his money ran out he pretended to be expecting a cheque.", page: "p. 28" },
    { text: "Money was stolen from the clergyman's desk very early one morning. Nobody was seen.", page: "pp. 28–29" },
    { text: "In his room: a sniff, the hat flew, the chair charged, the door slammed and locked. Mrs Hall blamed spirits; the neighbours blamed witchcraft.", page: "p. 29" },
    { text: "He was suspected because he suddenly had cash after admitting he had none.", page: "p. 29" },
    { text: "He tore off his disguise in the bar. Jaffers had a warrant and tried to arrest him.", page: "p. 30" },
    { text: "He threw off his clothes to become invisible, knocked Jaffers out, and escaped. Nobody knew where he went.", page: "pp. 30–31" },
  ],
  doneFlag: "act1-done",
  next: {
    title: "Next: The Trail to London",
    teaser: "Follow him back to where it began: a theatre shop in Drury Lane, a night in a London store, two boys and a line of muddy footprints.",
    act: 2,
  },
  outro: [],
  get boardNeeds() {
    return boardNeeds;
  },
};

/** Evidence the board needs before it opens, with where to find each piece. */
export const boardNeeds: { evidence: string; hint: string }[] = [
  { evidence: "sudden-cash", hint: "Someone at the inn noticed something odd about the stranger's money. Ask the landlord what he made of him." },
  { evidence: "paid-in-advance", hint: "Ask Mrs Hall why she put up with the stranger." },
  { evidence: "promised-cheque", hint: "Ask Mrs Hall whether the stranger ever ran out of money." },
  { evidence: "witchcraft", hint: "Ask Mrs Hall what the village thinks." },
  { evidence: "empty-study", hint: "The clergyman's house is to the right along the street. Ask the clergyman what happened, then whether they searched the room." },
  { evidence: "shirt-that-flew", hint: "Constable Jaffers' cottage is the half-timbered house on the far left of the street. Ask him about the arrest, all the way to the end." },
  { evidence: "discarded-disguise", hint: "Ask Mrs Hall what happened in the bar." },
  { evidence: "haunted-room", hint: "Ask Mrs Hall about yesterday morning and what she means by ‘it started’. Ask the landlord what he saw. Then go upstairs to the stranger's room." },
];
