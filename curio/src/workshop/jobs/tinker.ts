/** Bua's own bench: no job, no score. Every part in the chapter, to try anything on. */
import type { BuildBeat } from "../types";
import { ammeter, cell, coil, fuse, key, lamp, strip, voltmeter } from "./parts";

export const tinkerBench: BuildBeat = {
  kind: "build",
  id: "tinker",
  prompt: "Build anything you like. Burn anything you like. Nothing here counts.",
  size: { cols: 5, rows: 3 },
  board: { "h:1:2": key() },
  tray: [
    { part: cell(), n: 6 },
    { part: strip(), n: 12 },
    { part: lamp(5, 0.6, "lamp", undefined, false), n: 4 },
    { part: { ...coil(5), fixed: false }, n: 3 },
    { part: { kind: "rheostat", name: "rheostat", ohms: 10, max: 20 }, n: 1 },
    { part: ammeter(false, 3), n: 2 },
    { part: voltmeter(false, 9), n: 2 },
    { part: fuse(1), n: 2 },
  ],
  goal: { kind: "free", of: "" },
  hints: ["", ""],
  show: [],
  done: "",
  answer: {},
};
