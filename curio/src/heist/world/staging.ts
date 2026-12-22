// Where each beat of the heist happens. The puzzles, the words and the marking live in the job file;
// this only says which corner of which room the player walks to for them.

/** Somewhere to walk to before a beat opens. `spot` is a spot, an exit or a person of the place. */
export type Station = { spot: string; task: string; label: string; kind?: "look" | "talk" | "use" };

export type Set3D = {
  place: string;
  /** Beat number to station. A beat without one opens where the player already is. */
  at: Record<number, Station>;
  /** Which start to use when coming back at or after this beat. */
  from?: [beat: number, start: string][];
};

export const SETS: Record<string, Set3D> = {
  hideout: { place: "rooftop", at: { 0: { spot: "nani", kind: "talk", task: "Talk to Nani at the tea stall", label: "Talk to Nani" } } },
  gate: {
    place: "gate",
    at: {
      0: { spot: "bunty", kind: "talk", task: "Ask Bunty what he heard", label: "Talk to Bunty" },
      1: { spot: "lock", kind: "use", task: "Read the panel beside the gate", label: "Gate panel" },
      11: { spot: "side-door", kind: "use", task: "Cross the garden to the side window. Stay out of the guard's light", label: "Climb in here" },
    },
    from: [[11, "inside"]],
  },
  hall: {
    place: "hall",
    at: {
      1: { spot: "door-a", kind: "look", task: "Look at the beams on the first door", label: "Two laser beams" },
      3: { spot: "floor", kind: "use", task: "Stand on the point where Door C's beams meet, and cut", label: "The point on the floor" },
    },
  },
  fuses: { place: "fuses", at: { 1: { spot: "fuses", kind: "use", task: "Open the fuse boxes", label: "Fuse boxes" } } },
  study: {
    place: "den",
    at: {
      1: { spot: "lock", kind: "use", task: "Read the lock on the study door", label: "Door lock" },
      2: { spot: "portrait", kind: "look", task: "Go in and look at the portrait", label: "Seth's portrait" },
      12: { spot: "drawer", kind: "use", task: "Try the desk drawer", label: "Desk drawer" },
      15: { spot: "diary", kind: "look", task: "Look at what lies on the desk", label: "Seth's diary" },
    },
    from: [[3, "inside"]],
  },
  vault: {
    place: "vault",
    at: {
      1: { spot: "ledger", kind: "look", task: "Read the ledger on the desk", label: "Delivery ledger" },
      5: { spot: "dials", kind: "use", task: "Go to the vault door", label: "Two steel dials" },
      9: { spot: "cage", kind: "use", task: "Go in, up to the inner gate", label: "Inner gate" },
    },
    from: [[9, "inside"]],
  },
  box: { place: "vault", at: { 0: { spot: "box", kind: "use", task: "Go to the small box at the back", label: "The deed box" } }, from: [[0, "inside"]] },
  getaway: {
    place: "getaway",
    at: {
      1: { spot: "fares", kind: "look", task: "Read the fare board by the tea kiosk", label: "Fare board" },
      8: { spot: "taxi", kind: "use", task: "Get into the taxi", label: "The taxi" },
    },
  },
};

/** Short exam advice, one or two to a room, for players who look around. */
export type Tip = { id: string; room: string; spot: string; label: string; who: "nani" | "bunty"; text: string };
export const TIPS: Tip[] = [
  { id: "radio", room: "hideout", spot: "radio", label: "Radio", who: "nani", text: "Weather, then cricket. Before a sum, do what the newsreader does. Say what each thing is: let x be this, let y be that. Examiners give a mark for it." },
  { id: "board", room: "hideout", spot: "board", label: "Plan of the mansion", who: "nani", text: "Eight rooms, and two clues for each lock. Count your unknowns. Two unknowns need two different equations." },
  { id: "hut", room: "gate", spot: "hut", label: "Guard's hut", who: "bunty", text: "His tea's still warm. To draw a line you only need two points. Find a third one anyway. If it's off the line, you've slipped." },
  { id: "cupboard", room: "hall", spot: "cupboard", label: "Governor's cupboard", who: "nani", text: "In the paper they may only ask how many solutions there are. Don't solve it. Compare the ratios. It takes one line." },
  { id: "cameras", room: "fuses", spot: "cameras", label: "Camera screens", who: "bunty", text: "Get everything on one side before you compare ratios. If one equation says equals five and the other says minus five equals zero, the signs will fool you." },
  { id: "gauge", room: "fuses", spot: "gauge", label: "Pressure gauge", who: "nani", text: "If they ask for the value of k that gives no solution, use the first two ratios to find k. Then check that the third ratio is different." },
  { id: "books", room: "study", spot: "books", label: "Bookcase", who: "nani", text: "In a sum about ages, change everybody's age. Four years ago means take four from both of them." },
  { id: "ledger", room: "vault", spot: "ledger", label: "Delivery ledger", who: "bunty", text: "Pick the letter that needs the smaller multiplying. And when you subtract, subtract every term. The last one is where people slip." },
  { id: "lid", room: "box", spot: "lid", label: "Lid of the box", who: "nani", text: "The digits are not the number. Seven and three make seventy-three only when you write ten times seven, plus three." },
  { id: "bicycle", room: "getaway", spot: "bicycle", label: "Milkman's bicycle", who: "bunty", text: "Fixed charge plus so much for each kilometre. Any time you see that, it's x plus some number of y." },
  { id: "kiosk", room: "getaway", spot: "kiosk", label: "Tea kiosk", who: "nani", text: "Put your answer back into both of the first equations. Half a minute, and you know you're right before the examiner does." },
];
