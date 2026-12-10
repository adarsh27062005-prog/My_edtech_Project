import type { Question } from "./types";

/**
 * Cold-case questions for "Footprints without Feet". Every right answer is a fact from the
 * NCERT text (fact IDs from docs/case-01-footprints-without-feet.md in the comments), and
 * every wrong option says why it's wrong, so a miss still teaches.
 */
const W = "Wren";

export const FOOTPRINTS_QUESTIONS: Question[] = [
  {
    kind: "choice", id: "fp-drugs", asker: W, ref: "p. 26", // F02–F03
    ask: "A new reporter says Griffin “drank a magic potion”. How did he really become invisible?",
    options: [
      { text: "He proved his idea by experiments, then swallowed certain rare drugs", right: true, why: "Right. Rare drugs, swallowed after experiments. Science, not magic." },
      { text: "A witch cast a spell on him", why: "The neighbours talked of witchcraft, but it was rare drugs he swallowed." },
      { text: "He wore a special cloak", why: "No cloak. His clothes could always be seen, which is why he had to take them off." },
    ],
  },
  {
    kind: "choice", id: "fp-glass", asker: W, ref: "p. 26", // F03, F08–F09
    ask: "If he was invisible, how could two boys see his footprints?",
    options: [
      { text: "His body was as transparent as glass, but still as solid as glass", right: true, why: "Right. Transparent, but solid. Solid feet in mud leave prints." },
      { text: "He was a ghost who left marks on purpose", why: "He wasn't a ghost. He was solid, and he had stepped in mud." },
      { text: "The boys imagined them", why: "The prints were real: fresh muddy prints of bare feet on the steps." },
    ],
  },
  {
    kind: "choice", id: "fp-fire", asker: W, ref: "p. 26", // F05–F06
    ask: "Why did Griffin set fire to his landlord's house?",
    options: [
      { text: "In revenge: the landlord disliked him and tried to throw him out", right: true, why: "Right. The landlord tried to eject him, and he burned the house in revenge." },
      { text: "It was an accident during an experiment", why: "The book says he set it on purpose, in revenge." },
      { text: "To keep warm in the winter", why: "The fire was revenge. The cold comes later, in London." },
    ],
  },
  {
    kind: "choice", id: "fp-strip", asker: W, ref: "p. 26", // F07
    ask: "After the fire, how did he get away without being seen?",
    options: [
      { text: "He took off his clothes", right: true, why: "Right. Only his clothes could be seen, so he had to take them off." },
      { text: "He hid in the smoke", why: "He got away by taking off his clothes. That left him with no clothes and no money." },
      { text: "He ran away at night", why: "Darkness wasn't it. He took off his clothes so nothing of him could be seen." },
    ],
  },
  {
    kind: "choice", id: "fp-store", asker: W, ref: "p. 27", // F11
    ask: "Why did he slip into a big London store?",
    options: [
      { text: "It was mid-winter and bitterly cold, and he had no clothes", right: true, why: "Right. Mid-winter, bitterly cold, and no clothes: he needed warmth." },
      { text: "He wanted to rob the cash box", why: "He went in for warmth. It was mid-winter and he had no clothes." },
      { text: "He was meeting a friend there", why: "He had no friends to meet. He needed warmth in the bitter cold." },
    ],
  },
  {
    kind: "choice", id: "fp-store-night", asker: W, ref: "p. 27", // F12–F14
    ask: "What did he do during his night in the store?",
    options: [
      { text: "Took shoes, an overcoat and a hat, ate cold meat and coffee, and slept on quilts", right: true, why: "Right. Clothes, a meal from the restaurant kitchen, sweets and wine, and a bed of quilts." },
      { text: "Hid in a cupboard all night without moving", why: "He made himself at home: clothes, food, and a pile of quilts to sleep on." },
      { text: "Read books in the store's library", why: "No library. He took clothes, ate, and slept on quilts." },
    ],
  },
  {
    kind: "choice", id: "fp-chased", asker: W, ref: "pp. 27–28", // F15–F16
    ask: "What went wrong the next morning?",
    options: [
      { text: "He overslept, assistants chased him, and he had to strip to escape", right: true, why: "Right. He overslept, panicked and ran, and escaped only by taking off his new clothes." },
      { text: "The police arrested him", why: "Nobody caught him. He escaped by taking off the clothes, in the chill January air." },
      { text: "He fell ill from the cold", why: "The problem was oversleeping. Assistants chased him, and he stripped to escape." },
    ],
  },
  {
    kind: "choice", id: "fp-drury", asker: W, ref: "p. 28", // F17–F19
    ask: "What was he looking for in Drury Lane?",
    options: [
      { text: "Clothes, and something to hide the empty space above his shoulders", right: true, why: "Right. A theatre shop: bandages, dark glasses, a false nose, whiskers and a large hat." },
      { text: "A doctor to make him visible again", why: "He wanted a disguise. Drury Lane was the centre of the theatre world." },
      { text: "A job as an actor", why: "He wanted a disguise from a theatre shop, not a job." },
    ],
  },
  {
    kind: "choice", id: "fp-shopkeeper", asker: W, ref: "p. 28", // F20
    ask: "How did he treat the shopkeeper in Drury Lane?",
    options: [
      { text: "He attacked him from behind and robbed him of all the money he could find", right: true, why: "Right. The book calls it callous: an attack from behind, then robbery." },
      { text: "He paid him well for the costume", why: "He paid nothing. He attacked the shopkeeper from behind and robbed him." },
      { text: "He thanked him and left quietly", why: "He attacked him from behind and took all the money he could find." },
    ],
  },
  {
    kind: "choice", id: "fp-iping", asker: W, ref: "p. 28", // F21–F24
    ask: "Why did Mrs Hall put up with the stranger's strange habits and temper?",
    options: [
      { text: "He was an eccentric scientist, and he had paid in advance", right: true, why: "Right. An eccentric scientist who paid in advance: she excused a lot." },
      { text: "He was her cousin", why: "He was a stranger. She excused him because he was a scientist who'd paid in advance." },
      { text: "She was afraid of him", why: "Not fear. He was an eccentric scientist and he had paid in advance." },
    ],
  },
  {
    kind: "choice", id: "fp-cheque", asker: W, ref: "p. 28", // F25
    ask: "What did he do when the stolen money ran out?",
    options: [
      { text: "Said he had no ready cash and pretended he was expecting a cheque", right: true, why: "Right. He pretended a cheque was coming. A lie." },
      { text: "Got a job in the village", why: "No job. He pretended he was expecting a cheque." },
      { text: "Left the inn without paying", why: "He stayed, and pretended he was expecting a cheque." },
    ],
  },
  {
    kind: "choice", id: "fp-study", asker: W, ref: "pp. 28–29", // F26–F28
    ask: "What did the clergyman and his wife find when they flung open the study door?",
    options: [
      { text: "The room seemed empty, but the desk was open and the housekeeping money was gone", right: true, why: "Right. Nobody under the desk, behind the curtains or up the chimney. But the money was gone." },
      { text: "The stranger in his bandages, holding the money", why: "They saw nobody at all. The room seemed empty, yet the money was missing." },
      { text: "A broken window", why: "Nothing like that. The room seemed empty, the desk was open, the money gone." },
    ],
  },
  {
    kind: "choice", id: "fp-haunted", asker: W, ref: "p. 29", // F32–F34
    ask: "After the hat and chair attacked her, what did Mrs Hall believe?",
    options: [
      { text: "The room was haunted, and the stranger had made spirits enter her furniture", right: true, why: "Right. She thought it was spirits. The neighbours said witchcraft." },
      { text: "Her husband was playing a trick", why: "She blamed spirits, put into her furniture by the stranger." },
      { text: "It was the wind", why: "She believed in spirits. In fact, it was the invisible scientist." },
    ],
  },
  {
    kind: "choice", id: "fp-cash", asker: W, ref: "p. 29", // F36–F37
    ask: "Why did the village suspect the stranger of the burglary?",
    options: [
      { text: "He suddenly had ready cash, though he'd just admitted he had none", right: true, why: "Right. No money one day, ready cash the next." },
      { text: "Someone saw him in the clergyman's house", why: "Nobody saw him. It was the sudden cash that gave him away." },
      { text: "He confessed", why: "He never confessed. His sudden ready cash made them suspicious." },
    ],
  },
  {
    kind: "choice", id: "fp-headless", asker: W, ref: "p. 30", // F40–F41
    ask: "What did the people in the bar see when he lost his temper?",
    options: [
      { text: "A headless man, once he threw off his bandages, whiskers, glasses and nose", right: true, why: "Right. In about a minute, a headless man stood in the bar." },
      { text: "A ghost floating up the stairs", why: "They saw a headless man: clothes with nothing above the shoulders." },
      { text: "Nothing at all", why: "His clothes were still on. They saw a man with no head." },
    ],
  },
  {
    kind: "choice", id: "fp-warrant", asker: W, ref: "p. 30", // F42
    ask: "Mr Jaffers was surprised to find a man with no head. Why did he still arrest him?",
    options: [
      { text: "He had a magistrate's warrant: the man had to be arrested, head or no head", right: true, why: "Right. A warrant is a warrant." },
      { text: "Mrs Hall begged him to", why: "It was the magistrate's warrant. Head or no head, he had to arrest him." },
      { text: "He wanted a reward", why: "No reward. He had a magistrate's warrant." },
    ],
  },
  {
    kind: "choice", id: "fp-escape", asker: W, ref: "pp. 30–31", // F43–F46
    ask: "How did the struggle in the bar end?",
    options: [
      { text: "Jaffers was knocked unconscious, Griffin shook himself free, and nobody knew where to find him", right: true, why: "Right. Blows from nowhere, Jaffers knocked out, and Griffin gone." },
      { text: "Griffin was locked in the cellar", why: "They never held him. He shook himself free and vanished." },
      { text: "Griffin gave himself up", why: "He fought. Jaffers was knocked unconscious and Griffin escaped." },
    ],
  },
  {
    kind: "choice", id: "fp-order", asker: W, ref: "pp. 26–28",
    ask: "The chapter opens with the two boys. Which of these happened before the footprints?",
    options: [
      { text: "He set fire to his landlord's house", right: true, why: "Right. Drugs, landlord, fire, clothes off: then the boys saw his footprints." },
      { text: "He spent a night in the big store", why: "The store came after the boys. The fire came before." },
      { text: "He stole a disguise in Drury Lane", why: "Drury Lane was later. Before the footprints came the drugs and the fire." },
    ],
  },
  {
    kind: "choice", id: "fp-lawless", asker: W, ref: "p. 26", // F04
    ask: "The book uses one phrase for what kind of man Griffin was. Which?",
    options: [
      { text: "Brilliant, but rather a lawless person", right: true, why: "Right. A brilliant scientist, and rather a lawless person." },
      { text: "A kind man in a difficult situation", why: "The book says brilliant but lawless. He burned, stole and hurt people." },
      { text: "A madman who didn't know what he was doing", why: "He knew exactly what he was doing. The book calls him rather a lawless person." },
    ],
  },
  {
    kind: "choice", id: "fp-theme", asker: W, ref: "pp. 26–31",
    ask: "What does Griffin's whole story show?",
    options: [
      { text: "Brilliance with no sense of right and wrong: he used it only for himself", right: true, why: "Right. Every crime was his own choice." },
      { text: "Science should never be studied", why: "His discovery wasn't the crime. What he chose to do with it was." },
      { text: "Invisibility turns anyone into a criminal", why: "The chapter never says that. Griffin chose to steal, burn and hurt." },
    ],
  },
];
