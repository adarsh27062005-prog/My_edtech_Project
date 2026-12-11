import type { BookChapter } from "./story";

/**
 * "Footprints without Feet": the story's parts, in the order the game reaches them (Iping in
 * Act 1, then London in Act 2). Fact IDs are from docs/case-01-footprints-without-feet.md.
 * The "next" and "where" lines are ours and tell no more than the game is about to show.
 */
export const footprintsBook: BookChapter = {
  file: "footprints.json",
  finished: "That's the whole chapter. Read it through again any time from here.",
  later: { 2: "Comes later, when the trail leads to London." },
  parts: [
    // Act 1: Iping
    {
      id: "arrival",
      facts: ["F21", "F22", "F23", "F24"],
      next: "Next: who the strange guest at the Iping inn was.",
      act: 1,
      where: "In Iping: ask Mrs Hall who the stranger was.",
    },
    {
      id: "suspicion",
      facts: ["F36", "F37"],
      next: "Next: why the village began to suspect the stranger.",
      act: 1,
      where: "In Iping: ask the landlord what he made of him.",
    },
    {
      id: "unmasking",
      facts: ["F39", "F40", "F41"],
      next: "Next: what happened when Mrs Hall demanded answers.",
      act: 1,
      where: "In Iping: ask Mrs Hall what happened in the bar.",
    },
    {
      id: "burglary",
      facts: ["F26", "F27", "F28", "F29"],
      next: "Next: what woke the clergyman and his wife very early one morning.",
      act: 1,
      where: "In Iping: talk to the clergyman.",
    },
    {
      id: "arrest",
      facts: ["F38", "F42", "F43", "F44", "F45", "F46"],
      next: "Next: what happened when the constable came to arrest him.",
      act: 1,
      where: "In Iping: talk to Mr Jaffers.",
    },
    {
      id: "haunted",
      facts: ["F30", "F31", "F32", "F33"],
      next: "Next: what Mrs Hall found in the stranger's empty room.",
      act: 1,
      where: "In Iping: see what Mrs Hall saw in the stranger's room.",
    },
    {
      id: "cheque",
      facts: ["F25"],
      next: "Next: how the stranger paid his way.",
      act: 1,
      where: "In Iping: ask Mrs Hall if he ever ran out of money.",
    },
    {
      id: "witchcraft",
      facts: ["F34", "F35"],
      next: "Next: what Mrs Hall and the neighbours made of it all.",
      act: 1,
      where: "In Iping: ask Mrs Hall what the village thinks.",
    },
    // Act 2: London
    {
      id: "footprints",
      facts: ["F08", "F09", "F10"],
      next: "Next: what two boys in London saw on the steps of a house.",
      act: 2,
      where: "In London: talk to the two boys.",
    },
    {
      id: "discovery",
      facts: ["F01", "F02", "F03", "F04"],
      next: "Next: who the stranger really was, and how he became invisible.",
      act: 2,
      where: "In London: search the burnt house.",
    },
    {
      id: "fire",
      facts: ["F05", "F06", "F07"],
      next: "Next: why he left his London lodgings, and how he got away unseen.",
      act: 2,
      where: "In London: ask the reporter at the burnt house.",
    },
    {
      id: "store",
      facts: ["F11", "F12", "F13", "F14"],
      next: "Next: where he hid from the winter cold.",
      act: 2,
      where: "In London: work out how he spent the night in the big store.",
    },
    {
      id: "chased",
      facts: ["F15", "F16"],
      next: "Next: what happened the next morning in the store.",
      act: 2,
      where: "In London: work out how he got out of the store.",
    },
    {
      id: "drury-lane",
      facts: ["F17", "F18", "F19", "F20"],
      next: "Next: where he found a face to wear.",
      act: 2,
      where: "In London: visit the shop in Drury Lane.",
    },
  ],
};
