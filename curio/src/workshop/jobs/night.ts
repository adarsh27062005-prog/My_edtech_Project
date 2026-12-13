/**
 * What ties the stalls into one night: the bet with Generator Babu and its clock, the readings the
 * player keeps from each stall, the switch that lights it, and the showdown where the readings
 * answer Babu. The teaching beats stay in the stall files; `withNight` slots these in between them.
 */
import type { Beat, Job, Proof, SayBeat, ShowdownBeat, Stall, SwitchBeat } from "../types";

type Card = Proof & { after: string; say: string };

interface Night {
  /** Story time, in minutes after seven, when the stall begins and ends. Slips come on top. */
  time: [number, number];
  cards: Card[];
  light: Omit<SwitchBeat, "kind" | "id"> & { after: string };
}

export const NIGHT: Record<string, Night> = {
  torch: {
    time: [0, 26],
    cards: [
      {
        after: "torch-fix",
        id: "gap",
        title: "Bua's torch",
        reading: ["one strip missing", "no light at all"],
        say: "Keep that. One gap anywhere, and nothing flows. Tonight we write down what we see, because somebody is sure to argue with it.",
      },
    ],
    light: { after: "work", prompt: "Her workshop has its own lamp. Pull the switch.", sound: "lamp" },
  },
  puppets: {
    time: [30, 55],
    cards: [
      {
        after: "ohm",
        id: "ohm",
        title: "The dimmer wire",
        reading: ["1.5 V, 0.3 A", "3.0 V, 0.6 A", "4.5 V, 0.9 A"],
        say: "Three readings, and they all say 5 ohms. Keep that one too. A wire doesn't change its mind.",
      },
    ],
    light: { after: "meter-diagram", prompt: "The lamp has its half ampere. Light the stage.", sound: "stage" },
  },
  bangles: {
    time: [60, 76],
    cards: [
      {
        after: "line",
        id: "line",
        title: "Chachi's wire",
        reading: ["half as long, twice the area", "8 Ω became 2 Ω"],
        say: "8 ohms before, 2 ohms after. Keep the numbers. Anybody can tell a story, but nobody can argue with a reading.",
      },
    ],
    light: { after: "metals", prompt: "The new wire is up, straight across the tents. Light the bangles.", sound: "glass" },
  },
  gate: {
    time: [79, 94],
    cards: [
      {
        after: "gate-line",
        id: "series",
        title: "Lamps in one line",
        reading: ["before 1 A", "between 1 A", "after 1 A"],
        say: "1 ampere before the lamps, between them, and after them. Keep that one safe. You won't believe how many people will tell you something else.",
      },
    ],
    light: { after: "why-not-series", prompt: "The dead lamp is changed. Three hundred lamps are waiting.", sound: "crowd" },
  },
  food: {
    time: [97, 108],
    cards: [
      {
        after: "rp",
        id: "parallel",
        title: "The food lane",
        reading: ["3 A + 2 A + 1 A = 6 A", "4, 6 and 12 Ω together: 2 Ω"],
        say: "More roads, more current, less resistance. Write it down now, before it starts to sound strange again.",
      },
    ],
    light: { after: "why-parallel", prompt: "Every stall has its own road now. Open the lane.", sound: "crowd" },
  },
  jalebi: {
    time: [140, 185],
    cards: [
      {
        after: "double-current",
        id: "heat",
        title: "The same coil",
        reading: ["2 times the current", "2 × 2 = 4 times the heat"],
        say: "Twice the current, four times the heat. Remember that one, whenever a plug feels warm.",
      },
    ],
    light: { after: "gas", prompt: "Bua has fitted the new coil and checked it twice. Stand clear, and pull the main switch.", sound: "sizzle" },
  },
  mainbox: {
    time: [190, 225],
    cards: [
      {
        after: "which-fuse",
        id: "fuse",
        title: "The main line",
        reading: ["7 A needed", "5 A fuse melts, 10 A fuse holds"],
        say: "7 amperes, so a 10 ampere fuse. That little card can save a whole street.",
      },
      {
        after: "electrons",
        id: "bill",
        title: "Tonight's bill",
        reading: ["7.7 kW h, ₹77", "electrons used up: none"],
        say: "That's the last one. Eight cards, and every one is something you found out yourself. Nobody can say you guessed.",
      },
    ],
    light: { after: "electrons", prompt: "Bua has put in the 10 A fuse and shut the rusty door. Pull the main switch.", sound: "crowd" },
  },
  wheel: {
    time: [260, 284],
    cards: [],
    light: { after: "wheel-panel", prompt: "The panel is ready. Everybody has stopped talking.", sound: "wheel" },
  },
};

/** The bet, made at the puppet booth as soon as Babu has been introduced. */
export const bet: SayBeat["lines"] = [
  { who: "babu", text: "Laugh, Bijli, laugh. But I have spoken to the mela committee. If that wheel isn't turning by midnight, next year the whole fair runs on my generator." },
  { who: "bua", text: "And if it is turning?" },
  { who: "babu", text: "Ha! Then I'll carry your toolbox home for you. In front of everybody!" },
  { who: "bua", text: "Apprentice, you heard him. Midnight. Every slip costs us a minute, so think first, and touch second." },
];

/** Babu looks in when the slips add up. Never a punishment: whoever is with him has a kind word. */
export const taunts: SayBeat[] = [
  {
    kind: "say",
    lines: [
      { who: "babu", text: "Tick, tock, apprentice! My generator is already warm." },
      { who: "bua", text: "Don't look at him. Look at the board. A mistake you understand is worth the minute it costs." },
    ],
  },
  {
    kind: "say",
    lines: [
      { who: "babu", text: "Still here? Please, take your time. I charge by the hour." },
      { who: "pinky", text: "We can't hear you, Babu! We're busy learning!" },
    ],
  },
  {
    kind: "say",
    lines: [
      { who: "babu", text: "The committee is asking me for my price. I have told them, very high." },
      { who: "bua", text: "Let him talk. Slow and right beats fast and burnt. Read the question once more, and take one step." },
    ],
  },
];

/** Babu's last stand: five things people often believe, each answered by a reading from tonight. */
export const showdown: ShowdownBeat = {
  kind: "showdown",
  id: "showdown",
  title: "Answer Babu",
  rounds: [
    {
      says: "Lamps in a line, it's very simple! The first lamp eats most of the current, and the last one gets only crumbs.",
      answer: ["series"],
      rebut: "Very nice card. But I was talking about lamps in one line! Who gets more current, the first or the last?",
      hint: "He's talking about series. Where did you put an ammeter before, between and after the lamps?",
      breaks: { who: "pinky", text: "That's what I used to say, and I was wrong! 1 ampere before the lamps, 1 between them, 1 after. Nobody eats it, and nobody gets crumbs!" },
    },
    {
      says: "And every stall you join on is one more load! Side by side, the resistance goes up and up, until no current comes at all.",
      answer: ["parallel"],
      rebut: "That is something else. I said stalls side by side, each on its own branch! Show me that.",
      hint: "Side by side means parallel. Where did three branches share one battery?",
      breaks: { who: "bua", text: "Side by side, every stall is one more road. 4, 6 and 12 ohms together made only 2. And the battery gave more current, not less: 6 amperes." },
    },
    {
      says: "Wire is wire! Long, short, thick, thin, what does it matter? Copper is copper, iron is iron!",
      answer: ["line"],
      rebut: "I asked about the wire itself. What happens when it's shorter, or thicker? You have nothing on that, I think!",
      hint: "Whose stall was dim because of a long, thin wire?",
      breaks: { who: "chachi", text: "Wire is wire? My line was 8 ohms, Babu! They made it half as long, with twice the area, and now it's 2. Come and look at my bangles!" },
    },
    {
      says: "So the stove is slow? Send it twice the current! Twice the current, twice the heat. A child can work that out!",
      answer: ["heat"],
      rebut: "And where is the heat on that card? I said twice the current. How much heat? Tell me that!",
      hint: "You need Joule's law, H = I²Rt. Which card has the heat of a coil on it?",
      breaks: { who: "halwai", text: "Not twice, four times! The current counts two times over. With your twice, Babu, I would be frying the tent!" },
    },
    {
      says: "Last thing! Somebody has to pay for all the electrons this mela has eaten tonight. That's a very big number!",
      answer: ["bill", "series"],
      rebut: "That says nothing about who ate the electrons, or who pays!",
      hint: "What did the mela really pay for tonight? Look for the price.",
      breaks: { who: "bua", text: "Nobody ate any. Every electron came home again. What we pay for is the energy, 7.7 units of it. 77 rupees for a whole night of light." },
    },
  ],
};

/** Slots the cards and the switch into a stall's beats, each right after the beat it follows. */
export function withNight(stall: Stall): Stall {
  const n = NIGHT[stall.id];
  const beats = stall.beats.flatMap((b): Beat[] => {
    const id = "id" in b ? b.id : "";
    const { after, ...light } = n.light;
    return [
      b,
      ...n.cards.filter((c) => c.after === id).map((c): Beat => ({ kind: "proof", id: `card-${c.id}`, card: c.id, say: c.say })),
      ...(after === id ? [{ kind: "switch", id: `light-${stall.id}`, ...light } as SwitchBeat] : []),
    ];
  });
  return { ...stall, time: n.time, beats };
}

/** Every card of the night, in the order they're found, with the stall they come from. */
export const proofsOf = (stalls: Stall[]): Job["proofs"] =>
  stalls.flatMap((s) => NIGHT[s.id].cards.map(({ id, title, reading }) => ({ id, title, reading })));
