import type { CaseFile } from "./types";
import { case01 } from "./case01";
import { case01act2 } from "./case01-act2";

/**
 * Act 3: The Voice in the Bar. `[frame, beyond the text]`
 *
 * Back in Iping at dusk, an invisible voice tells the detective its own version of events.
 * Every statement is a lie, and the player breaks each one with a card from Acts 1 and 2,
 * seeing titles only (recall, not recognition). Then the player says what the whole story
 * shows. The scene adds no story facts: every correction points at a fact already proven
 * (fact IDs in docs/case-01-footprints-without-feet.md), and the ending keeps to F46:
 * nobody knew where to find him.
 */
const bar = case01.locations["inn-bar"];

export const case01act3: CaseFile = {
  id: "case-01-act-3",
  title: case01.title,
  act: "Act 3: The Voice in the Bar",
  source: case01.source,
  start: { location: "dusk-bar", at: { x: 150, y: 705 } },

  characters: {
    detective: case01.characters.detective,
    wren: case01.characters.wren,
    // Unseen: no painting, only a voice.
    griffin: { id: "griffin", name: "A voice from nowhere", role: "Griffin, the scientist. You can't see him.", art: "", faces: "left", tint: "#9fd0c4" },
  },

  locations: {
    "dusk-bar": {
      ...bar,
      id: "dusk-bar",
      name: "The inn, the empty bar at dusk",
      called: "the bar",
      light: 0xd9c3ab,
      exits: [],
      npcs: [],
      hotspots: [
        {
          id: "glass",
          label: "A glass on the counter",
          rect: { x: 990, y: 330, w: 386, h: 300 },
          stand: { x: 935, y: 710 },
          variants: [
            {
              when: { notFlags: ["voice-heard"] },
              lines: [
                { who: "narration", text: "A glass slides along the counter, all by itself. It stops right in front of you." },
                { who: "griffin", text: "Good evening, detective. You've been following my footprints." },
                { who: "wren", text: "It's him. Don't look for a face. Listen to what he says, and check it against what we know." },
              ],
              effects: [{ flag: "voice-heard" }, { open: "confront" }],
            },
            { lines: [{ who: "narration", text: "The glass is still. Whoever moved it has gone." }] },
          ],
        },
        {
          id: "fireplace",
          label: "The fireplace",
          rect: { x: 130, y: 400, w: 200, h: 240 },
          stand: { x: 330, y: 690 },
          variants: [{ lines: [{ who: "narration", text: "The fire has burned low. Nobody has come in to drink tonight." }] }],
        },
      ],
    },
  },

  conversations: {},

  // Every card from the first two acts, so each one can be shown by its title.
  evidence: { ...case01.evidence, ...case01act2.evidence },

  confrontation: {
    id: "voice-in-the-bar",
    npc: "griffin",
    title: "Catch his lies",
    intro: [
      { who: "griffin", text: "Let me tell you what really happened. Then you can stop bothering me." },
      { who: "wren", text: "He'll lie. Answer each lie with the card that proves it wrong. You'll only see the titles." },
    ],
    statements: [
      {
        id: "not-a-thief",
        says: "I'm a man of science, not a thief.",
        answer: ["empty-study", "sudden-cash", "night-in-store", "stolen-disguise", "attack-from-behind"],
        rebut: "That proves nothing about me taking anything.",
        breaks: [{ who: "wren", text: "The clergyman's desk was opened and the money was gone. Then you, with no money, suddenly had ready cash. You stole." }],
      },
      {
        id: "a-gift",
        says: "The theatre fellow in Drury Lane gave me those things. A kind man.",
        answer: ["attack-from-behind"],
        rebut: "So I visited a shop. What of it?",
        breaks: [{ who: "wren", text: "He gave you nothing. You attacked him from behind and robbed him of all the money you could find." }],
      },
      {
        id: "bad-luck",
        says: "My landlord's house caught fire. Bad luck. Nothing to do with me.",
        answer: ["landlords-fire"],
        rebut: "That has nothing to do with any fire.",
        breaks: [{ who: "wren", text: "Your landlord tried to throw you out. In revenge, you set fire to his house." }],
      },
      {
        id: "a-ghost",
        says: "I am a ghost. Your village was right all along.",
        answer: ["rare-drugs", "footprints"],
        rebut: "That doesn't stop me being a spirit.",
        breaks: [{ who: "wren", text: "You swallowed rare drugs. You became as transparent as glass, but as solid as glass. Ghosts don't leave muddy footprints." }],
      },
      {
        id: "never-hurt",
        says: "And I never hurt a soul.",
        answer: ["shirt-that-flew", "attack-from-behind"],
        rebut: "Nobody was hurt there.",
        breaks: [{ who: "wren", text: "You hit the shopkeeper from behind. In this very bar, people were hit by blows from nowhere, and Mr Jaffers was knocked out." }],
      },
    ],
    outro: [
      { who: "griffin", text: "Clever. You've done your homework." },
      { who: "griffin", text: "But knowing what I did is one thing. Catching me is another." },
    ],
    effects: [{ flag: "lies-done" }, { open: "choice:theme" }],
  },

  choices: {
    theme: {
      id: "theme",
      who: "wren",
      prompt: "Before we write the report: what does his whole story show?",
      options: [
        {
          text: "Science itself is dangerous, and he should never have studied it.",
          correct: false,
          reply: [{ who: "wren", text: "His discovery wasn't the crime. What did he choose to do with it?" }],
        },
        {
          text: "He was a brilliant man, but he used his brilliance only for himself, with no sense of right and wrong.",
          correct: true,
          reply: [
            { who: "wren", text: "That's it. The book calls him a brilliant scientist, but rather a lawless person." },
            { who: "wren", text: "Fire, theft, robbery, people hurt. Every one of those was his own choice." },
          ],
        },
        {
          text: "He was a lonely man, and everyone treated him badly.",
          correct: false,
          reply: [{ who: "wren", text: "His landlord did try to throw him out. Did that make burning the house right? Who did he treat badly?" }],
        },
        {
          text: "Being invisible would turn anyone into a criminal.",
          correct: false,
          reply: [{ who: "wren", text: "The chapter never says that. Nobody made Griffin steal. He chose to." }],
        },
      ],
      effects: [{ flag: "act3-done" }, { end: true }],
    },
  },

  resume: [
    { when: { flags: ["voice-heard"], notFlags: ["lies-done"] }, open: "confront" },
    { when: { flags: ["lies-done"], notFlags: ["act3-done"] }, open: "choice:theme" },
  ],

  intro: [
    { who: "narration", text: "Iping again. Dusk. The bar of the inn is empty tonight." },
    { who: "wren", text: "Everyone's at home behind locked doors. Since the fight in here, nobody wants to drink alone." },
    { who: "wren", text: "Keep your eyes open. Something in here just moved." },
  ],

  objectives: [
    {
      id: "glass",
      text: "Something moved in the empty bar. Find it.",
      when: { notFlags: ["voice-heard"] },
      hints: ["Something on the bar counter moved.", "Look at the bar counter on the right.", "Click the glass on the counter."],
    },
    {
      id: "lies",
      text: "Catch every lie the voice tells.",
      when: { notFlags: ["lies-done"] },
      hints: [
        "For each lie, think: which card shows what really happened?",
        "Theft: the study and the cash. The shop: the attack. The fire: the landlord. The ghost: the drugs.",
        "The Empty Study, The Attack from Behind, The Landlord's Fire, The Rare Drugs, The Shirt That Flew.",
      ],
    },
    {
      id: "theme",
      text: "Say what his whole story shows.",
      when: { notFlags: ["act3-done"] },
      hints: [
        "Was his discovery the problem, or what he did with it?",
        "The book uses one word for him: lawless.",
        "Pick the answer about brilliance with no sense of right and wrong.",
      ],
    },
  ],

  boardNeeds: [],

  learned: [
    { text: "Griffin was brilliant, but rather a lawless person: he used his discovery only for himself.", page: "p. 26" },
    { text: "He chose every crime: the fire in revenge, the robbery in Drury Lane, the clergyman's money.", page: "pp. 26–29" },
    { text: "In the bar he hit people from nowhere, knocked Jaffers unconscious, shook himself free, and nobody knew where to find him.", page: "p. 31" },
  ],
  doneFlag: "act3-done",
  outro: [
    { who: "narration", text: "The voice laughs. The door to the street swings open, lets in a gust of snow, and bangs shut." },
    { who: "wren", text: "Gone. Nobody knew where to find him then, and nobody does now." },
    { who: "wren", text: "He's out there somewhere. We'll be ready." },
  ],
};
