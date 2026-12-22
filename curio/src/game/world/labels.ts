import type { Hotspot } from "../case/types";

// What the player reads over a thing, the same in the 3D world and in the painted view.

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
/** "The inn" becomes "Go to the inn"; "Back to the street" stays as it is. */
export const goLabel = (label: string) => (/^(Back|Upstairs|Downstairs|Into|Out)\b/.test(label) ? label : `Go to ${/^(The|A|An) /.test(label) ? lower(label) : label}`);
export const isSpecial = (h: Hotspot) => h.id === "reenact" || h.id === "reconstruct";
export const lookLabel = (h: Hotspot) => (isSpecial(h) ? h.label : `Look at ${lower(h.label)}`);
