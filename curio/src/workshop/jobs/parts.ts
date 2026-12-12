/** The parts in Bua's tin, as the stalls use them. */
import type { Part } from "../circuit";

export const wire = (fixed = true): Part => ({ kind: "wire", name: fixed ? "wire" : "brass strip", fixed });
export const strip = (): Part => wire(false);
export const cell = (flip = false, fixed = false): Part => ({ kind: "cell", name: "cell", volts: 1.5, flip, fixed });
export const battery = (volts: number): Part => ({ kind: "cell", name: `${volts} V battery`, volts, fixed: true });
export const key = (closed = false): Part => ({ kind: "key", name: "key", fixed: true, closed });
export const ammeter = (fixed = false, max?: number): Part => ({ kind: "ammeter", name: "ammeter", fixed, max });
export const voltmeter = (fixed = false, max?: number): Part => ({ kind: "voltmeter", name: "voltmeter", fixed, max });
export const coil = (ohms: number, name = `${ohms} Ω coil`, tag?: string, fixed = true): Part => ({ kind: "resistor", name, ohms, tag, fixed, look: { coil: true } });
export const lamp = (ohms: number, amps: number, name = "lamp", tag?: string, fixed = true): Part => ({ kind: "bulb", name, tag, ohms, amps, fixed, showOhms: true });
export const fuse = (amps: number, fixed = false): Part => ({ kind: "fuse", name: `${amps} A fuse`, amps, fixed });
/** A lamp for one cell, used in the first lessons. */
export const smallLamp = (): Part => ({ kind: "bulb", name: "lamp", tag: "lamp", ohms: 5, amps: 0.3, fixed: true });
