import { assertion } from "./maths";
import type { Option, Point, Question, Topic } from "./types";

/**
 * Exam practice for NCERT Class 10 English, "Footprints without Feet" (supplementary reader, ch. 5).
 * Every fact comes from the NCERT text (docs/case-01-footprints-without-feet.md, F01 to F46), with
 * its page. The model answers are our own sentences.
 */

const full = (words: string): Point => ({ text: `Full sentences, about ${words} words`, marks: 1, find: [], length: true });
const pt = (text: string, ...find: string[]): Point => ({ text, marks: 1, find });
const yes = (text: string, why: string): Option => ({ text, right: true, why });
const no = (text: string, why: string): Option => ({ text, why });

// ---------------------------------------------------------------- short answers

function short(id: string, ref: string, ask: string, plan: Option[], points: [Point, Point], model: string): Question {
  return {
    id, ref, ask,
    steps: [
      { kind: "pick", marks: 0, ask: "Plan first. Which two of these answer the question?", hint: "Read the question again. A fact can be true and still not answer it.", options: plan, ink: [] },
      { kind: "write", marks: 3, words: [40, 50], ask: "Now write the answer in 40 to 50 words.", points: [...points, full("40 to 50")], model, ink: [] },
    ],
  };
}

const SHORTS: Question[] = [
  short(
    "s-mud", "p. 26", "Griffin was invisible. How did two boys in London manage to follow him?",
    [
      yes("He had stepped in some mud with bare feet.", "That's the cause: the mud."),
      yes("The boys saw fresh footprints appear, one after another.", "That's what they followed."),
      no("His landlord had tried to throw him out.", "True, but it explains why he was on the streets, not how he was followed."),
      no("He was wearing an overcoat and a hat.", "He put those on later, in the store."),
    ],
    [pt("He stepped in mud, with bare feet", "mud", "step|bare|feet|foot|naked|shoe"), pt("Fresh footprints appeared one after another, and the boys followed them", "footprint|footmark|prints|impression|foot marks?|imprint", "follow|appear|saw|seen|trail|track")],
    "Griffin had no clothes or shoes on, and he happened to step in some mud. So although his body could not be seen, his bare feet left marks. The two boys saw fresh muddy footprints appearing one after another and followed them down the street until they faded away.",
  ),
  short(
    "s-store", "p. 27–28", "Why did Griffin slip into a big London store, and what went wrong there?",
    [
      yes("It was mid-winter, and he had no clothes.", "That's why he went in."),
      yes("He overslept, and the assistants found him in the morning.", "That's what went wrong."),
      no("He attacked the shopkeeper from behind.", "That was later, in Drury Lane."),
      no("He wanted to rob the clergyman.", "That was in Iping, later in the story."),
    ],
    [pt("It was bitterly cold mid-winter and he had no clothes", "cold|winter|warm|freez", "cloth|naked|bare|warm"), pt("He overslept; the assistants chased him, and he had to throw off the clothes", "slept|sleep|asleep|wake|woke", "assistant|chase|ran|run|caught|escape")],
    "It was mid-winter, and Griffin was wandering about London without any clothes. He went into the store to get warm, and dressed and fed himself there. But he fell asleep and woke late. The assistants saw him and chased him, so he had to take off the clothes to escape.",
  ),
  short(
    "s-hall", "p. 28", "Why was Mrs Hall ready to excuse the strange habits of her guest?",
    [
      yes("She believed he was an eccentric scientist.", "She explained his oddness to herself this way."),
      yes("He had paid her in advance.", "The other reason, and the more practical one."),
      no("He was friendly and talked to her often.", "He did the opposite. He told her he wanted solitude."),
      no("She knew he was invisible.", "Nobody in Iping knew that until he threw off his bandages."),
    ],
    [pt("She thought he was an eccentric scientist", "eccentric|scientist|odd|strange", "scien"), pt("He had paid her in advance", "paid|pay|advance|money|rent")],
    "Mrs Hall believed that her guest was an eccentric scientist, so she was not surprised that he was rude and liked to be left alone. He had also paid her in advance. A lodger who pays early, in winter, is worth keeping, so she put up with his odd habits and bad temper.",
  ),
  short(
    "s-study", "p. 28–29", "What happened in the clergyman's study, and why did it puzzle him all day?",
    [
      yes("He and his wife heard money being taken from the desk.", "That's what happened."),
      yes("They searched the room and found nobody, but the money was gone.", "That's the puzzle."),
      no("Mrs Hall heard a sniff close to her ear.", "That was at the inn, a little later that morning."),
      no("The clergyman fought with a man he couldn't see.", "He never touched anyone. The fight was Jaffers's, later on."),
    ],
    [pt("They heard money being taken from his desk early in the morning", "heard|hear|noise|sound|chink", "money|desk|coin"), pt("They found nobody in the room, yet the money was missing", "nobody|no one|empty|no-one|no body|not see|could not find|couldn't", "missing|gone|stolen|taken|robbed|disappear")],
    "Very early one morning, noises from the study woke the clergyman and his wife. They heard money being taken from his desk. He rushed in with a poker, but the room looked empty. They searched everywhere and found nobody, yet the housekeeping money was gone. He could not explain how a thief had vanished.",
  ),
  short(
    "s-room", "p. 29", "Mr and Mrs Hall peeped into the scientist's room and saw nobody. What happened next?",
    [
      yes("A hat flew into Mrs Hall's face.", "The first attack."),
      yes("A chair charged at them and pushed them out.", "The second, and then the door locked itself."),
      no("They found the clergyman's money under the bed.", "That isn't in the story."),
      no("The scientist threw off his bandages and nose.", "That was later, down in the bar."),
    ],
    [pt("She heard a sniff and the hat flew into her face", "hat", "face|flew|jump|leap|hit|dash|threw|thrown"), pt("The chair charged, pushed them out, and the door was slammed and locked", "chair", "push|charg|out|drove|attack")],
    "First Mrs Hall heard a sniff near her ear. Then the hat on the bedpost jumped up and hit her in the face. The bedroom chair rose into the air, charged at the couple and pushed them out of the room. The door slammed and locked behind them. Mrs Hall thought it was spirits.",
  ),
  short(
    "s-suspect", "p. 28–29", "Why did the people of Iping suspect the stranger of the burglary?",
    [
      yes("He had said he had no money left.", "The first half of the evidence."),
      yes("Soon after the burglary he suddenly had ready cash.", "The second half. Together they point at him."),
      no("The clergyman had seen his face.", "The clergyman saw nobody at all."),
      no("He had set fire to his landlord's house.", "That was in London, and nobody in Iping knew about it."),
    ],
    [pt("He had admitted that he had no money", "no money|no cash|no ready|run out|ran out|not have any|cheque|no more|without money|did not have|didn't have"), pt("Just after the burglary he suddenly produced ready cash", "sudden|produced|after the (burglary|theft|robbery)|now had|soon after|then (he )?(had|paid|showed)", "cash|money|pay|paid")],
    "Not long before, the stranger had admitted that he had no ready money and was waiting for a cheque. Then the clergyman's house was robbed, and suddenly the stranger had cash again. His strange looks and locked room had already set people talking, so when the news spread they suspected him.",
  ),
  short(
    "s-drury", "p. 28", "Why did Griffin go to Drury Lane, and how did he treat the shopkeeper there?",
    [
      yes("He wanted clothes, and something to hide his invisible head.", "That's why he chose a theatre shop."),
      yes("He attacked the shopkeeper from behind and robbed him.", "That's how he treated him."),
      no("He wanted cold meat and coffee.", "He had those in the store the night before."),
      no("He wanted to hide from the village constable.", "Jaffers comes much later, in Iping."),
    ],
    [pt("He needed clothes and a disguise for his empty face", "cloth|disguise|bandage|costume", "head|face|shoulder|hide|cover|disguise"), pt("He attacked the shopkeeper from behind and robbed him", "attack|hit|struck|knock|beat", "rob|stole|money|took")],
    "Griffin was cold and naked again. In Drury Lane, the centre of the theatre world, he hoped to find clothes and something to hide the empty space where his head should be. He took bandages, glasses, a false nose and whiskers. Then he attacked the shopkeeper from behind and robbed him.",
  ),
  short(
    "s-jaffers", "p. 30–31", "Why was it so hard for Jaffers to arrest the scientist?",
    [
      yes("Griffin threw off his clothes and could no longer be seen.", "You can't hold on to what you can't see."),
      yes("He struck out, and knocked Jaffers unconscious.", "That ended the arrest."),
      no("Jaffers had no warrant.", "He did have a magistrate's warrant."),
      no("Jaffers was frightened and ran away.", "He was surprised, but he kept doing his duty."),
    ],
    [pt("Griffin took off his clothes and became completely invisible", "cloth|garment|shirt|dress", "invisible|not see|could not|couldn't|cannot|unseen|disappear"), pt("He hit out at people and knocked Jaffers unconscious", "hit|blow|knock|struck|strike|beat|fought|fight", "unconscious|knock|blow|people|constable|jaffers")],
    "When Jaffers took hold of him, the scientist threw off one piece of clothing after another, and with each one there was less of him to see. At last he was completely invisible. Blows came from nowhere, and Jaffers was knocked unconscious while Griffin got away.",
  ),
];

// ---------------------------------------------------------------- long answers

function long(id: string, ref: string, ask: string, plan: Option[], points: Point[], model: string): Question {
  return {
    id, ref, ask,
    steps: [
      { kind: "pick", marks: 0, ask: "Plan first. Choose the four pieces of evidence you would use.", hint: "Ask of each one: does it help me answer this question?", options: plan, ink: [] },
      { kind: "write", marks: 6, words: [100, 120], ask: "Now write the answer in 100 to 120 words. Start by answering the question in one sentence.", points: [...points, full("100 to 120")], model, ink: [] },
    ],
  };
}
const OPINION = "show|prove|therefore|so |thus|because|agree|believe|think|used it only|clear";

const LONGS: Question[] = [
  long(
    "l-lawless", "p. 26–31", "“Griffin was a brilliant scientist, but a lawless man.” Support both halves of this statement with events from the story.",
    [
      yes("He discovered how to make the human body transparent.", "Proof of “brilliant”."),
      yes("He set fire to his landlord's house in revenge.", "Arson. Proof of “lawless”."),
      yes("He attacked and robbed the shopkeeper in Drury Lane.", "Robbery with violence."),
      yes("He stole the clergyman's housekeeping money.", "Theft again, in Iping."),
      no("It was mid-winter when he wandered about London.", "True, but the weather says nothing about his character."),
      no("Mrs Hall thought her furniture was haunted.", "That tells you about Mrs Hall."),
    ],
    [
      pt("Brilliant: after many experiments he made the human body invisible", "invisible|transparent", "discover|experiment|drug|brilliant|scientist"),
      pt("He set fire to his landlord's house", "fire|burn", "landlord|house|revenge"),
      pt("He stole: from the store, the theatre shop or the clergyman", "stole|steal|theft|rob|took", "shop|store|clergyman|money|study"),
      pt("He hurt people: the shopkeeper, or Jaffers", "attack|hit|knock|hurt|struck|violen", "shopkeeper|jaffers|constable|people"),
      pt("A line that ties it to the question", OPINION),
    ],
    "Griffin was certainly brilliant. After many experiments he swallowed rare drugs and made his own body as transparent as glass. But he used this gift against other people. When his landlord tried to turn him out, he set fire to the house in revenge. In a London store he helped himself to food and clothes. In Drury Lane he attacked a shopkeeper from behind and robbed him, and in Iping he stole the clergyman's housekeeping money. When the constable came to arrest him, he knocked him unconscious. None of this was an accident. These events show that he had a fine mind and no respect for the law.",
  ),
  long(
    "l-misuse", "p. 26–31", "Did Griffin use his discovery well, or did he misuse it? Give your opinion with reasons from the story.",
    [
      yes("He used invisibility to take food and clothes in the store.", "He helped himself, and nobody else."),
      yes("He used it to rob the clergyman without being seen.", "A clear misuse: a crime with no witness."),
      yes("He used it to hit people and escape arrest.", "The discovery became a weapon."),
      yes("He never shared the discovery or helped anyone with it.", "What he didn't do counts too."),
      no("Two boys followed his footprints.", "That shows his luck running out, not how he used the discovery."),
      no("Jaffers had a magistrate's warrant.", "That's about Jaffers's job."),
    ],
    [
      pt("Your opinion, stated clearly", "misuse|badly|wrong|not use|selfish|did not|didn't|used it (well|only)"),
      pt("He took things in the store or from the theatre shop", "store|shop", "took|stole|food|cloth|rob|steal"),
      pt("He robbed the clergyman because nobody could see him", "clergyman|study|desk", "rob|stole|money|steal|took|theft"),
      pt("He used it to hurt people or to escape the law", "attack|hit|knock|hurt|escape|blow|struck", "jaffers|constable|shopkeeper|people|police|arrest|villager"),
      pt("What a better use might have been, or that he helped nobody", "help|good of|science|doctor|medicine|share|benefit|mankind|human|others"),
    ],
    "In my opinion Griffin misused his discovery badly. A scientist who can make the body transparent could have shared it with others and helped medicine or science. Griffin thought only of himself. Being invisible, he slipped into a London store and took food and clothes. In Iping he crept into the clergyman's study and stole his money, and the poor man saw nobody. When people tried to stop him he became dangerous: he attacked a shopkeeper from behind, and he knocked Jaffers unconscious and got away. Invisibility gave him the chance to do wrong without being seen, and he took that chance every time. So the discovery was great, but the man who used it was selfish.",
  ),
  long(
    "l-iping", "p. 28–31", "Describe the strange events in Iping from the theft in the study to the scientist's escape.",
    [
      yes("The clergyman's money vanished from his desk, with nobody in the room.", "The first strange event of that morning."),
      yes("The hat and the chair in the scientist's room attacked the Halls.", "The second, a little later."),
      yes("In the bar he threw off his bandages and nose, and had no head.", "The secret comes out."),
      yes("He threw off his clothes, knocked Jaffers out and got away.", "The escape."),
      no("He slept on a pile of quilts in a store.", "That was in London, before Iping."),
      no("He swallowed certain rare drugs.", "That's how it all began, long before."),
    ],
    [
      pt("Money was stolen from the clergyman's study and nobody was seen", "clergyman|study|desk", "money|stole|theft|missing|rob"),
      pt("The hat and the chair attacked the Halls", "chair|hat|furniture", "hall|push|charg|flew|attack|out"),
      pt("He threw off his bandages and showed that he had no head", "bandage|nose|whisker|spectacles|glasses|disguise", "headless|no head|without a head|head"),
      pt("Jaffers tried to arrest him and was knocked out", "jaffers|constable|police", "unconscious|knock|arrest|fight|struggl"),
      pt("The events are in the right order, joined with words like “then” and “later”", "then|later|after|next|finally|at last|soon|first"),
    ],
    "The trouble began very early one morning, when the clergyman and his wife heard someone taking money from his desk. They rushed into the study and found it empty, but the money was gone. A little later the Halls looked into the scientist's room. A hat flew at Mrs Hall, and then a chair charged at them and pushed them out. When Mrs Hall asked him to explain, he lost his temper. He tore off his bandages, whiskers and nose, and the people in the bar saw a headless man. Then Jaffers came to arrest him. The scientist threw off his clothes until nobody could see him. Finally he knocked the constable unconscious and escaped.",
  ),
  long(
    "l-trouble", "p. 26–31", "Invisibility brought Griffin more trouble than freedom. Do you agree? Give examples.",
    [
      yes("He had to go naked in mid-winter to stay unseen.", "Clothes can be seen, so he had to choose between warmth and safety."),
      yes("Muddy footprints gave him away.", "Even invisible, he could be followed."),
      yes("He had to throw off his new clothes to escape from the store.", "Back to being cold and naked."),
      yes("To live among people he had to hide behind bandages and a false nose.", "His odd looks set everybody talking."),
      no("The clergyman searched behind the curtains.", "That was trouble for the clergyman."),
      no("The village constable was sent for secretly.", "It doesn't show a problem with being invisible."),
    ],
    [
      pt("He had to go without clothes in the cold", "cold|winter|freez|shiver|chill", "cloth|naked|bare"),
      pt("His footprints gave him away", "footprint|footmark|mud|prints"),
      pt("In the store he was chased and lost his clothes again", "store|assistant", "chase|took off|take off|threw|escape|slept|remove"),
      pt("He needed a strange disguise, and people talked about him or suspected him", "bandage|disguise|false nose|whisker|mask", "talk|star|suspect|strange|notice|attention|curious|tongue"),
      pt("A line that answers the question: do you agree?", "agree|yes|trouble|freedom|prison"),
    ],
    "Yes, I agree. Griffin could not be seen, but he was hardly free. To stay invisible he had to go naked, and it was the middle of winter, so he was always cold. Even then his muddy footprints gave him away, and two boys followed him. He got warm clothes in a London store, but when the assistants chased him he had to take them all off to escape. To live among people he had to hide his empty face behind bandages, dark glasses and a false nose, and this strange look made the whole village talk about him. In the end they suspected him and sent for the constable. Invisibility brought him trouble at every step.",
  ),
];

// ---------------------------------------------------------------- a word and its proof

interface Trait {
  id: string;
  who: string;
  moment: string;
  right: string;
  why: string;
  wrong: [string, string][];
  proof: string;
  wrongProof: [string, string][];
  ref: string;
}
const TRAITS: Trait[] = [
  {
    id: "t-callous", who: "Griffin", moment: "in the theatre shop", right: "Callous", ref: "p. 28",
    why: "Callous means cruel, with no feeling for the person you hurt.",
    wrong: [["Cowardly", "He was afraid of being seen. But the word has to describe what he did to the shopkeeper."], ["Generous", "He gave nobody anything."], ["Absent-minded", "He knew exactly what he was doing."]],
    proof: "He attacked the shopkeeper from behind and robbed him.",
    wrongProof: [["He was shivering with cold.", "That explains why he went there. It isn't cruel."], ["He came out wearing dark glasses.", "That's his disguise."], ["He went to Drury Lane.", "Going there hurt nobody."]],
  },
  {
    id: "t-duty", who: "Mr Jaffers", moment: "when he meets a headless man", right: "Dutiful", ref: "p. 30",
    why: "Dutiful means doing your duty, even when it is hard.",
    wrong: [["Superstitious", "That fits Mrs Hall. Jaffers never speaks of spirits."], ["Careless", "He tried his hardest to hold on."], ["Greedy", "He wanted nothing for himself."]],
    proof: "He tried to arrest him all the same, head or no head.",
    wrongProof: [["He was quite surprised.", "Anyone would be. It doesn't show duty."], ["He was knocked unconscious.", "That happened to him. What did he choose to do?"], ["The village people sent for him secretly before the fight began.", "Other people did that."]],
  },
  {
    id: "t-spirits", who: "Mrs Hall", moment: "after the chair attacks her", right: "Superstitious", ref: "p. 29",
    why: "Superstitious means believing in spirits and magic without proof.",
    wrong: [["Scientific", "A scientific person would look for a cause she could test."], ["Heartless", "She was upset about her mother's old chair."], ["Calm", "She almost fell down the stairs in hysterics."]],
    proof: "She was sure that spirits were in her furniture.",
    wrongProof: [["She got up very early.", "That shows habit, not belief."], ["She heard a sniff.", "Hearing something isn't a belief."], ["She noticed that the bedclothes were cold when she touched the bed.", "That was a good observation."]],
  },
  {
    id: "t-temper", who: "The scientist", moment: "when Mrs Hall asks about the chair", right: "Quick-tempered", ref: "p. 29–30",
    why: "Quick-tempered means that you get angry easily.",
    wrong: [["Patient", "He lost his temper at her first question."], ["Timid", "He shouted at a whole room of people."], ["Sorry", "He never said sorry for anything."]],
    proof: "He shouted at them and tore off his bandages.",
    wrongProof: [["He had two rooms at the inn.", "That says nothing about his temper."], ["He had taken a train to Iping.", "That's how he travelled."], ["He suddenly had some ready cash, although he had said he had none.", "That made people suspect him. It isn't anger."]],
  },
  {
    id: "t-clever", who: "Griffin", moment: "planning what to wear after the store", right: "Resourceful", ref: "p. 28",
    why: "Resourceful means good at finding a way out of a problem.",
    wrong: [["Helpless", "He had a plan, and it worked."], ["Honest", "He paid for nothing."], ["Cheerful", "He was cold and in a hurry."]],
    proof: "He thought of a theatre shop to find a false face.",
    wrongProof: [["He overslept on a pile of quilts.", "That was his mistake, not his good idea."], ["He was chased through the store by a couple of the assistants.", "That was the problem he had to solve."], ["It was January.", "The month isn't a quality."]],
  },
  {
    id: "t-vengeful", who: "Griffin", moment: "when his landlord tries to throw him out", right: "Vengeful", ref: "p. 26",
    why: "Vengeful means wanting to hurt somebody who has hurt you.",
    wrong: [["Forgiving", "He did the opposite of forgiving."], ["Confused", "He knew why he was doing it."], ["Obedient", "He didn't simply leave when he was told to."]],
    proof: "He set fire to the landlord's house in revenge.",
    wrongProof: [["His landlord disliked him.", "That's the landlord's feeling."], ["He took off all his clothes to get away from the house unseen.", "That's how he escaped, after the fire."], ["He carried out many experiments.", "That shows hard work."]],
  },
];
const traitQ = (t: Trait): Question => ({
  id: t.id, ref: t.ref,
  ask: `Choose a word for ${t.who} ${t.moment}, and prove it from the story.`,
  steps: [
    { kind: "choice", marks: 1, ask: "Which word fits best?", hint: "Picture what this person does at that moment.", options: [yes(t.right, t.why), ...t.wrong.map(([a, b]) => no(a, b))], ink: [`${t.who} is ${t.right.toLowerCase()} here.`] },
    { kind: "choice", marks: 1, ask: "Which fact proves it?", hint: "Proof is something the person does or says.", options: [yes(t.proof, `That proves it: ${t.right.toLowerCase()}.`), ...t.wrongProof.map(([a, b]) => no(a, b))], ink: [`Proof: ${t.proof[0].toLowerCase()}${t.proof.slice(1)}`] },
  ],
});

// ---------------------------------------------------------------- one mark

const mc = (id: string, ref: string, ask: string, right: [string, string], ...wrong: [string, string][]): Question => ({
  id, ref, ask,
  steps: [{ kind: "choice", marks: 1, ask: "Choose one.", options: [yes(...right), ...wrong.map((w) => no(...w))], ink: [right[0]] }],
});
const ONES: Question[] = [
  mc("m-drugs", "p. 26", "How did Griffin become invisible?", ["He swallowed certain rare drugs", "After experiment upon experiment, he swallowed rare drugs."], ["He used a magic spell", "The neighbours talked of witchcraft. It was science."], ["He wore a special cloak", "Clothes made him easier to see."], ["He covered himself with glass", "His body became as clear as glass. No glass was used."]),
  assertion("Griffin had to take off his clothes to escape from his landlord's house.", "His body was invisible, but his clothes were not.", 0, "Both are true, and R is why he needed to undress. The drugs changed his body and nothing else.", "p. 26", "a-clothes"),
  mc("m-iping", "p. 28", "Why did Griffin leave London for Iping?", ["To get away from the crowds", "He was eager to get away from crowded London."], ["To meet Mrs Hall", "He had never heard of her."], ["To rob the clergyman of his housekeeping money", "He stole from him later, when his money ran out."], ["To see a doctor about his face", "The accident to his face was a lie."]),
  assertion("The people of Iping suspected the scientist of the burglary.", "The clergyman had seen him in the study.", 2, "A is true. R is false: the clergyman and his wife found the study empty.", "p. 29", "a-suspect"),
  mc("m-cheque", "p. 28", "What did Griffin tell Mrs Hall when his money ran out?", ["That a cheque would come at any moment", "He pretended to be expecting one."], ["That he would pay her with the results of his experiments", "He never offered that."], ["That he had been robbed", "He was the robber."], ["That he would leave the next day", "He stayed on."]),
  assertion("Two boys followed a line of footprints in London.", "Griffin set fire to his landlord's house.", 1, "Both are true. But the boys followed the prints because of the mud on his feet, so R doesn't explain A.", "p. 26", "a-boys"),
  mc("m-first", "p. 26–28", "Which of these happened first?", ["The fire at the landlord's house", "The fire comes first. It is why he was on the streets at all."], ["The night in the London store", "He went there to get warm, after the footprints."], ["The attack in Drury Lane", "That was the day after the store."], ["The footprints on the steps", "The chapter opens with them, but the fire came before."]),
  assertion("Griffin stayed invisible all through his night in the store.", "He put on shoes, an overcoat and a wide-brimmed hat there.", 3, "A is false. Once he was dressed, people could see him, and R tells you what he put on.", "p. 27", "a-visible"),
  mc("m-warrant", "p. 30", "Why did Jaffers try to arrest a man with no head?", ["He had a magistrate's warrant", "With or without a head, the person named had to be arrested."], ["He wanted to be famous in the village", "The story says nothing of the kind."], ["Griffin asked him to", "Griffin fought him."], ["Mrs Hall paid him to", "She didn't. He was doing his duty."]),
  mc("m-end", "p. 31", "How does the chapter end?", ["Griffin shakes himself free and gets away", "People shout to hold him, but nobody knows where to grab."], ["Jaffers takes Griffin to prison", "Jaffers was lying unconscious."], ["Griffin gives the clergyman his money back", "He never does."], ["Griffin becomes visible again", "He gets away unseen."]),
];

export const ENGLISH: Topic[] = [
  {
    id: "short", marks: 3, title: "Short answers", count: SHORTS.length,
    about: "40 to 50 words. Two points and good sentences.",
    make: (_r, k) => SHORTS[k % SHORTS.length],
    lesson: {
      ask: "Why did Griffin become a homeless wanderer? (40 to 50 words)",
      steps: [
        { say: "Read the question word. “Why” wants causes, so collect causes. Here there are two: the trouble with the landlord, and how he had to escape." },
        { say: "Open with the first cause. Use names, and don't waste words on “In this story…” or on copying out the question.", ink: ["Griffin's landlord disliked him and tried to turn him out, so Griffin set fire to the house in revenge."], marks: 1 },
        { say: "Add the second cause, and join it to the first with a word like “so” or “because”. That word is what makes it a reason.", ink: ["To get away unseen he had to take off his clothes, because only his body was invisible."], marks: 1 },
        { say: "Finish by coming back to the question. Then count: this answer has 49 words.", ink: ["That left him on the streets in winter, without a home, clothes or money."], marks: 1 },
      ],
      keep: "Point, proof, because. Two facts from the story that answer the question are worth more than five that don't.",
    },
  },
  {
    id: "long", marks: 6, title: "Long answers", count: LONGS.length,
    about: "100 to 120 words, with an opinion and proof from all over the chapter.",
    make: (_r, k) => LONGS[k % LONGS.length],
    lesson: {
      ask: "What sort of person is Mrs Hall? (100 to 120 words)",
      steps: [
        { say: "Make a plan of four points in the margin. It takes two minutes and saves you from telling the whole story.", ink: ["friendly – practical about money – superstitious – brave enough to ask"] },
        { say: "Answer the question in your first sentence.", ink: ["Mrs Hall, the landlord's wife at Iping, is a friendly woman with a good sense of business."], marks: 1 },
        { say: "Now a quality and its proof. Then the next quality and its proof. The proof is always something she does or says.", ink: ["She tries hard to make her strange guest feel welcome, although he does not want to talk. She excuses his odd habits and bad temper, partly because he is a scientist and partly because he has paid in advance."], marks: 2 },
        { say: "Show the other side of her. Examiners like an answer that sees two sides.", ink: ["She is also superstitious. When the hat and the chair attack her, she is sure that spirits have got into her furniture."], marks: 1 },
        { say: "Keep your strongest point for the end, and close with a line that answers the question again.", ink: ["Yet she is no coward. She does not wait for the constable. She goes straight to the scientist and asks what he has done to her chair. Mrs Hall may believe in ghosts, but she stands up for herself."], marks: 2 },
      ],
      keep: "Answer first, then quality and proof, quality and proof, then a closing line. Don't retell the story: choose from it.",
    },
  },
  {
    id: "trait", marks: 2, title: "A word and its proof", count: TRAITS.length,
    about: "Describe a character in one word, and back it up. You need this for every character question.",
    make: (_r, k) => traitQ(TRAITS[k % TRAITS.length]),
    lesson: {
      ask: "Choose a word for the clergyman when he hears a thief in his study, and prove it.",
      steps: [
        { say: "Picture the moment. He hears somebody in his study early in the morning, takes a poker, flings the door open and orders the thief to surrender." },
        { say: "Find one exact word. “Good” fits half the people in the world. “Brave” fits this moment.", ink: ["The clergyman is brave here."], marks: 1 },
        { say: "Prove it with something he does. “He heard noises” isn't proof, because hearing takes no courage. Walking in does.", ink: ["Proof: he flung open the study door with only a poker in his hand and ordered the thief to surrender."], marks: 1 },
      ],
      keep: "A quality without proof earns half the marks. Ask yourself: what did this person do that makes me say so?",
    },
  },
  {
    id: "one", marks: 1, title: "One-mark questions", count: ONES.length,
    about: "Multiple choice, and assertion and reason.",
    make: (_r, k) => ONES[k % ONES.length],
    lesson: {
      ask: "Assertion and reason. Which option is right?",
      show: ["A: Mrs Hall almost fell down the stairs.", "R: A chair had chased her out of the scientist's room."],
      steps: [
        { say: "Cover R and judge A by itself. She did almost fall down the stairs, in hysterics.", ink: ["A is true."] },
        { say: "Now cover A and judge R. The chair charged at the Halls and pushed them out.", ink: ["R is true."] },
        { say: "Last, put “because” between them: she almost fell because a chair had chased her out. That makes sense, so R explains A.", ink: ["(a) Both A and R are true, and R is the correct explanation of A."], marks: 1 },
      ],
      keep: "Judge A, judge R, then try “because”. Two true sentences with no link between them are option (b).",
    },
  },
];
