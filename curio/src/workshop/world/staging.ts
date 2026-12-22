import type { V3 } from "@/world/place";
import type { Speaker } from "../types";

// Where each beat of the mela happens. The lessons, the circuits and the marking live in the job files;
// this only says which corner of the fairground the player walks to for them.

/**
 * Somewhere to walk to before a beat opens. `spot` is a spot or a standing place in art-source/3d/places/mela.py.
 * `stay`: Bua and Pinky keep their places instead of coming along to look.
 */
export type Station = { spot: string; task: string; label: string; kind?: "look" | "talk" | "use"; stay?: boolean };
export type Who = Exclude<Speaker, "narration">;
type Shot = { from: V3; at: V3; fov?: number };

export type Stall3D = {
  /** Beat number to station. A beat without one opens where the player already is. */
  at: Record<number, Station>;
  /** Who waits where when the player arrives. */
  cast: Partial<Record<Who, string>>;
  /** The view of the stall as its lights come on. */
  wake: Shot;
};

export const SETS: Record<string, Stall3D> = {
  torch: {
    at: {
      1: { spot: "board", kind: "use", task: "Sit down at the practice board", label: "Practice board", stay: true },
      11: { spot: "wires", kind: "use", task: "Take copper strips and cells from the shelf", label: "Take the parts", stay: true },
      18: { spot: "sw-torch", kind: "use", task: "Go to the workshop's switch", label: "Workshop switch" },
    },
    cast: { bua: "bua", pinky: "pinky", babu: "babu-p" },
    wake: { from: [-7.4, 1.9, 8.9], at: [-14, 1.45, 9.6], fov: 52 },
  },
  puppets: {
    at: {
      0: { spot: "bua-p", kind: "talk", task: "Follow Bua to the puppet booth", label: "Talk to Bua" },
      1: { spot: "dimmer", kind: "use", task: "Look at the dimmer on the side table", label: "Dimmer wire", stay: true },
      15: { spot: "sw-puppets", kind: "use", task: "Go to the booth's switch, on the other side", label: "Booth switch" },
    },
    cast: { bua: "bua-p", pinky: "pinky-p", babu: "babu-p" },
    wake: { from: [-8.4, 1.9, -0.4], at: [-15.6, 2.1, -0.6], fov: 52 },
  },
  bangles: {
    at: {
      0: { spot: "chachi", kind: "talk", task: "Ask Chachi about her dim lamp", label: "Talk to Chachi" },
      1: { spot: "thin-wire", kind: "look", task: "Follow Chachi's wire round the back of the stall", label: "Chachi's thin wire" },
      5: { spot: "drums", kind: "use", task: "Choose a better wire from Bua's drums", label: "Drums of wire" },
      7: { spot: "chachi", kind: "talk", task: "Go back to Chachi", label: "Talk to Chachi" },
      12: { spot: "sw-bangles", kind: "use", task: "Go to the bangle stall's switch", label: "Bangle stall switch" },
    },
    cast: { bua: "bua-b", pinky: "pinky-b", babu: "babu-b" },
    wake: { from: [-7.4, 1.9, -7.6], at: [-12.8, 1.6, -11.4], fov: 52 },
  },
  gate: {
    at: {
      0: { spot: "bua-g", kind: "talk", task: "Meet Bua under the big gate", label: "Talk to Bua" },
      1: { spot: "gate-board", kind: "use", task: "Go to the board beside the gate", label: "Gate board" },
      7: { spot: "gate-lamps", kind: "use", task: "Take the voltmeter to the lamps on the gate", label: "Six lamps in a row" },
      9: { spot: "sw-gate", kind: "use", task: "Go to the gate's switch", label: "Gate switch" },
    },
    cast: { bua: "bua-g", pinky: "pinky-g", babu: "babu-g" },
    wake: { from: [0, 2.1, 4.8], at: [0, 4.2, 14.6], fov: 62 },
  },
  food: {
    at: {
      0: { spot: "halwai-f", kind: "talk", task: "Ask Halwai what goes wrong every night", label: "Talk to Halwai" },
      1: { spot: "junction", kind: "use", task: "Go behind the counters and find where the wires join", label: "The junction board" },
      7: { spot: "halwai-f", kind: "talk", task: "Tell Halwai his lane is ready", label: "Talk to Halwai" },
      8: { spot: "lassi", kind: "look", task: "Look at the lassi machine", label: "Lassi machine" },
      13: { spot: "sw-food", kind: "use", task: "Go back to the switch behind the counters", label: "Food lane switch" },
    },
    cast: { bua: "bua-f", pinky: "pinky-f", babu: "babu-f", halwai: "halwai-f" },
    wake: { from: [6.4, 2.1, 1.9], at: [14.6, 1.5, 1.9], fov: 62 },
  },
  jalebi: {
    at: {
      0: { spot: "halwai", kind: "talk", task: "Follow Halwai to his jalebi stall", label: "Talk to Halwai" },
      1: { spot: "stove", kind: "look", task: "Look at the cold stove", label: "Broken coil" },
      5: { spot: "halwai", kind: "talk", task: "Halwai has found something", label: "Talk to Halwai" },
      8: { spot: "stove", kind: "use", task: "Go back to the stove and plan its new coil", label: "The stove" },
      12: { spot: "sw-jalebi", kind: "use", task: "Go to the stove's main switch", label: "Main switch" },
    },
    cast: { bua: "bua-h", pinky: "pinky-h", halwai: "halwai" },
    wake: { from: [8.2, 1.9, -6.6], at: [12.9, 1.25, -10.4], fov: 52 },
  },
  mainbox: {
    at: {
      0: { spot: "fuse", kind: "look", task: "Something snapped behind the tents. Take your torch and find the main box", label: "The main box" },
      10: { spot: "sw-mainbox", kind: "use", task: "Go to the main switch", label: "Main switch" },
    },
    cast: { bua: "bua-m", pinky: "pinky-m", babu: "babu-m" },
    wake: { from: [11.5, 7.5, -15], at: [-3, 1, 3], fov: 66 },
  },
  wheel: {
    at: {
      0: { spot: "bua-w", kind: "talk", task: "Everybody is waiting under the giant wheel", label: "Talk to Bua" },
      3: { spot: "panel", kind: "use", task: "Go to the wheel's safety panel", label: "Safety panel" },
      4: { spot: "sw-wheel", kind: "use", task: "Take hold of the switch", label: "The last switch" },
      5: { spot: "bua-w", kind: "talk", task: "Go to Bua", label: "Talk to Bua" },
      6: { spot: "car", kind: "use", task: "Pinky is holding a seat for you. Get in", label: "Get into the wheel" },
    },
    cast: { bua: "bua-w", pinky: "pinky-w", babu: "babu-w", chachi: "chachi-w", halwai: "halwai-w" },
    wake: { from: [2.6, 1.7, -8.6], at: [-1, 7.4, -25.6], fov: 66 },
  },
};

/** Pictures for particular lines, as "stall:beat:line". Any other line looks at whoever speaks. */
export const SHOTS: Record<string, Shot> = {
  "torch:0:0": { from: [6.4, 5.6, 13.2], at: [-2.2, 4.6, -14], fov: 60 },
  "torch:19:0": { from: [-9.2, 1.7, 10.6], at: [-1.6, 3.2, -14], fov: 50 },
  "puppets:0:0": { from: [-10.8, 2.3, -1.9], at: [-15.6, 1.5, -0.4], fov: 52 },
  "puppets:16:0": { from: [-11.4, 1.8, -1.1], at: [-15.7, 1.75, -0.6], fov: 44 },
  "bangles:0:0": { from: [-9.4, 1.9, -8.6], at: [-13, 1.6, -11.6], fov: 48 },
  "bangles:13:0": { from: [-10.2, 1.75, -9.4], at: [-13, 1.5, -11.6], fov: 44 },
  "gate:0:0": { from: [0.6, 1.5, 7.4], at: [0, 4.1, 14.6], fov: 64 },
  "gate:10:0": { from: [-1.6, 1.3, 9.4], at: [0.4, 4.3, 14.6], fov: 72 },
  "food:0:0": { from: [7.6, 2.0, 5.4], at: [14.6, 1.4, 1.4], fov: 58 },
  "food:14:0": { from: [9.2, 1.7, 4.6], at: [14.4, 1.3, 1.6], fov: 54 },
  "jalebi:13:0": { from: [10.9, 1.75, -7.9], at: [13.2, 1.0, -10], fov: 42 },
  "jalebi:13:3": { from: [6.4, 6.6, 12.4], at: [-2.2, 3.4, -10], fov: 62 },
  "mainbox:11:3": { from: [8.6, 1.7, -14.4], at: [-1, 8.4, -25.6], fov: 58 },
  "wheel:0:0": { from: [3.4, 1.7, -12.4], at: [-1, 6.6, -25.6], fov: 62 },
  "wheel:5:0": { from: [2.6, 1.6, -11.2], at: [-1, 7.8, -25.6], fov: 66 },
};

/** Short exam advice for players who look around. Facts: docs/bench-01-electricity.md. */
export type Tip = { id: string; spot: string; label: string; who: Who; text: string };
export const TIPS: Tip[] = [
  { id: "tools", spot: "tools", label: "Tools on the wall", who: "bua", text: "Why do pliers have rubber grips? In the exam, write this. Rubber is an insulator. Its resistivity is very high, so almost no current passes through it." },
  { id: "dolls", spot: "dolls", label: "Puppets in a row", who: "pinky", text: "The ammeter stands in the line, like a puppet. The voltmeter goes across. And mark plus and minus on both, or you lose the mark." },
  { id: "rack", spot: "rack", label: "Rack of bangles", who: "chachi", text: "Thick bangle, thin bangle. Read the sum twice. If the diameter doubles, the area is four times as much, and the resistance is only a quarter." },
  { id: "balloons", spot: "balloons", label: "Bunch of balloons", who: "pinky", text: "How many electrons make one coulomb? About six, with eighteen zeros after it. Divide the charge by the charge on one electron." },
  { id: "strings", spot: "strings", label: "Strings of lamps", who: "pinky", text: "In series, the current is the same in every lamp. In parallel, the voltage is the same. Write that line first, and the rest of the sum gets easier." },
  { id: "chai", spot: "chai", label: "Kettle on the stall", who: "bua", text: "Heat is I squared R t, and t is in seconds. If the question gives you minutes, multiply by sixty before you do anything else." },
  { id: "sweets", spot: "sweets", label: "Tray of jalebis", who: "halwai", text: "Three sweets, one shop. V times I, I squared R, V squared by R. All three are power. Pick the one that uses the two numbers you've been given." },
  { id: "bulbs", spot: "van", label: "Babu's van", who: "babu", text: "This bulb says 220 volts, 100 watts. Give it only 110. Half the power? Wrong! A quarter. The resistance stays the same, so work that out first." },
  { id: "pole", spot: "pole", label: "Electric pole", who: "bua", text: "Lines on poles are copper or aluminium. Why? Low resistivity, so little energy is lost as heat. That is a two mark answer, and you need both halves." },
  { id: "motor", spot: "motor", label: "The wheel's motor", who: "bua", text: "The electric bill counts units. One unit is one kilowatt for one hour. In joules, that is thirty-six lakh. Turn watts into kilowatts first." },
];
