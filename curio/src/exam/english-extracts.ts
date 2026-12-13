import type { Extract, Lesson, Option, Point, Question, Step } from "./types";

/**
 * Extract questions, in the shape of question 6 of the CBSE sample paper (2026-27): a passage,
 * then four parts worth 1, 1, 1 and 2 marks. The passage itself is NCERT's, so it is not in
 * the repository. A question only says which paragraphs to show (public/story-text/) and where
 * to find them in the book. The questions and answers are our own.
 */

const yes = (text: string, why: string): Option => ({ text, right: true, why });
const no = (text: string, why: string): Option => ({ text, why });
const pt = (text: string, ...find: string[]): Point => ({ text, marks: 1, find });

const passage = (from: number, to: number, page: string, start: string, end: string): Extract => ({ file: "footprints.json", from, to, page, start, end });

const PARTS = ["I", "II", "III", "IV"];
type Part = (part: string) => Step;
const choose = (ask: string, ...options: Option[]): Part => (part) => ({ kind: "choice", marks: 1, part, ask: `${part}. ${ask}`, options, ink: [options.find((o) => o.right)!.text] });
const complete = (ask: string, point: Point, model: string): Part => (part) => ({ kind: "write", marks: 1, part, words: [4, 14], ask: `${part}. Complete the sentence. ${ask}`, points: [point], model, ink: [] });
const word = (ask: string, point: Point, model: string): Part => (part) => ({ kind: "write", marks: 1, part, words: [1, 2], ask: `${part}. Fill in the blank with one word. ${ask}`, points: [point], model, ink: [] });
const explain = (ask: string, points: [Point, Point], model: string): Part => (part) => ({ kind: "write", marks: 2, part, words: [25, 40], ask: `${part}. ${ask}`, points, model, ink: [] });

const extract = (id: string, from: Extract, ...parts: [Part, Part, Part, Part]): Question => ({
  id, ref: from.page, extract: from, ask: "Read the extract and answer the questions that follow.",
  steps: parts.map((p, i) => p(PARTS[i])),
});

export const EXTRACTS: Question[] = [
  extract(
    "x-boys", passage(0, 2, "p. 26", "The two boys", "disappeared altogether"),
    complete("The boys were surprised because the footprints seemed to ______.", pt("The footprints appeared with no person to make them", "nobody|no ?one|no-one|themselves|itself|nowhere|invisible|without|no (person|man|body)"), "appear by themselves, with nobody there to make them"),
    choose(
      "Why does the writer put two questions at the start of the story?",
      yes("To make the reader wonder about the footprints too", "The questions are the boys' own thoughts, and now they are yours as well."),
      no("To show that the two boys are foolish", "Nothing in the lines makes fun of them. Anyone would wonder."),
      no("To tell the reader who made the footprints", "The questions hold that back. The answer comes later."),
      no("To complain about barefooted people in London", "Nobody is being blamed here."),
    ),
    word("The word “fascinated” tells us that the boys were very ______.", pt("Interested, or curious", "interest|curious|absorbed|attracted|intrigued|excited|amazed"), "interested"),
    explain(
      "How does the writer create a feeling of mystery in this extract?",
      [pt("We see the footprints appear, but nobody who is making them", "footprint|footmark|prints|imprint|marks", "nobody|no ?one|no-one|no (man|person|body)|unseen|invisible|not see|cannot|without"), pt("The writer asks questions, or keeps the explanation back, so we know only what the boys know", "asks|questions|explain|explanation|holds? back|held back|keep|kept|not tell|curious|puzzl")],
      "The writer shows us fresh footprints appearing one after another, but nobody who is making them. He asks questions and does not answer them. We know only what the boys know, so we are as puzzled as they are.",
    ),
  ),
  extract(
    "x-landlord", passage(5, 5, "p. 26", "Brilliant scientist", "as he walked"),
    choose(
      "What do the words “Brilliant scientist though he was” prepare the reader for?",
      yes("A fault in his character", "“Though” turns the sentence round. After the praise comes “lawless”."),
      no("More praise for his experiments", "“Though” tells you that something opposite is coming."),
      no("The names of the rare drugs", "The chapter never names them."),
      no("An apology to the landlord", "He never apologised. He took revenge."),
    ),
    complete("Griffin set fire to the house because ______.", pt("He wanted revenge on the landlord, who had tried to turn him out", "revenge|landlord|eject|evict|(turn|throw|thrown|kick)\\w* (him )?out"), "he wanted revenge on the landlord, who had tried to turn him out"),
    word("A “lawless” person has no ______ for rules.", pt("Respect, or regard", "respect|regard|care|concern"), "respect"),
    explain(
      "How far was Griffin himself to blame for becoming a homeless wanderer?",
      [pt("He set fire to the house in revenge, so the trouble was his own doing", "fire|burn", "own|himself|revenge|blame|fault|chose"), pt("Because of it he had to escape without clothes, home or money", "escape|run|flee|get away|leave|left", "cloth|naked|home|money")],
      "He was mostly to blame. The landlord did try to turn him out, but Griffin answered by burning the house down in revenge. To escape unseen he had to leave his clothes behind, so he lost his home and everything else.",
    ),
  ),
  extract(
    "x-store", passage(8, 8, "p. 27", "If only", "January air"),
    complete("The words “If only” tell us that the night went wrong because Griffin ______.", pt("He overslept", "slept|sleep|asleep|wake|woke|late"), "overslept and was still there when the assistants arrived"),
    choose(
      "Griffin's body was invisible. Why did he still have to run from the assistants?",
      yes("He was wearing clothes, and clothes can be seen", "The drugs changed his body and nothing else."),
      no("The drugs had stopped working by the morning", "His body stays invisible all through the story."),
      no("He had left muddy footprints all over the store", "The mud was in the street, earlier on."),
      no("They had heard him breathing in the dark", "The extract says they were coming in for work, and he saw them first."),
    ),
    word("The word “panicked” tells us that Griffin felt sudden ______.", pt("Fear, or alarm", "fear|fright|alarm|terror|scared|afraid|panic"), "fear"),
    explain(
      "What does this episode show about the weak side of being invisible?",
      [pt("Clothes keep him warm, but they make him visible", "cloth|dress", "visible|seen|see"), pt("To be safe he has to be naked and cold", "cold|naked|chill|winter|bare|freez|warm", "safe|escape|unseen|invisible|hide|free|caught")],
      "Griffin can be safe or warm, but not both. Clothes protect him from the cold, but then everybody can see him. To escape he has to throw them off, and he is naked in the January cold again.",
    ),
  ),
  extract(
    "x-inn", passage(12, 12, "p. 28", "The arrival", "affected my face"),
    choose(
      "What does “set all tongues wagging” mean here?",
      yes("Made everybody talk about him", "A stranger in winter, with a face like that, was news."),
      no("Made everybody laugh at him", "Nobody laughs at him in these lines."),
      no("Made the people of Iping quarrel with one another", "They were curious, not angry."),
      no("Made everybody hungry", "Tongues “wag” when people talk."),
    ),
    complete("Mrs Hall tried to be friendly, but the stranger ______.", pt("He did not want to talk, and wished to be left alone", "talk|speak|alone|solitude|disturb|conversation|privacy|cold(ly)? "), "did not want to talk and asked to be left alone"),
    word("A person who wants “solitude” wants to be ______.", pt("Alone", "alone|undisturbed|solitary|private"), "alone"),
    explain(
      "The stranger speaks of his work and of an accident. What is he really hiding, and how do these two stories help him?",
      [pt("He is hiding that he is invisible, with nothing to see under the bandages", "invisible|no (face|head)|cannot be seen|can't be seen|nothing under|empty"), pt("The accident explains the bandages, or the work keeps people out of his room", "accident|bandage|work", "explain|keep|away|disturb|reason|excuse|stop|question")],
      "He is hiding the fact that he is invisible and has no face to show. The accident explains the bandages, and the work is a good excuse to keep people out of his room. Together the stories stop questions.",
    ),
  ),
  extract(
    "x-chair", passage(21, 23, "p. 29", "All of a sudden", "against me now"),
    choose(
      "Why does the writer say that the chair “became alive”?",
      yes("To show the scene as it looked to Mrs Hall", "She can't see who is holding the chair, so it seems to move by itself."),
      no("To prove that the inn was haunted", "Mrs Hall believes that. The reader knows better."),
      no("To tell us that the chair was very old", "It was her mother's, but that isn't the point of these words."),
      no("To show that Mrs Hall was dreaming", "She was wide awake, and her husband was there too."),
    ),
    complete("Mrs Hall thought that the furniture moved because ______.", pt("She believed that spirits were in it", "spirit|ghost|haunt"), "spirits had got into it, and the stranger had sent them"),
    word("The word “hysterics” tells us that Mrs Hall was very ______.", pt("Frightened, or upset", "fright|scared|upset|afraid|terrif|shock|panic|disturbed"), "frightened"),
    explain(
      "The reader knows something that Mrs Hall doesn't. How does this make the scene funny?",
      [pt("The reader knows that invisible Griffin is throwing the hat and the chair", "griffin|scientist|stranger|guest", "invisible|unseen|throw|push|mov|lift|hold|pick"), pt("She blames spirits, or worries about her mother's old chair", "spirit|ghost|haunt|mother|witch")],
      "We know that the scientist is in the room, invisible, and is moving the chair himself. Poor Mrs Hall thinks of spirits, and is hurt that her mother's own chair has turned against her. Her serious worry makes us smile.",
    ),
  ),
  extract(
    "x-headless", passage(27, 28, "p. 30", "The scientist was", "a headless man"),
    complete("The scientist lost his temper because Mrs Hall had ______.", pt("She had asked him about the chair and the locked room", "asked|questioned|demand|chair|room"), "demanded to know about the chair and the locked room"),
    choose(
      "What is the scientist's tone when he says that he will show them?",
      yes("Angry and proud", "He is shouting, and he thinks they are too stupid to understand who he is."),
      no("Gentle and patient", "He is shouting."),
      no("Sorry and ashamed", "He never says sorry for anything."),
      no("Frightened and unsure", "He is the one who frightens them."),
    ),
    word("The word “horrified” tells us that the people in the bar felt great ______.", pt("Fear, or shock", "fear|shock|horror|terror|fright|alarm|disgust"), "fear"),
    explain(
      "Why is this moment a turning point in the story?",
      [pt("His secret is out: everybody sees that he has no head to see", "secret|know|discover|reveal|find out|found out|truth|see|saw", "head|invisible|him|who|what"), pt("He can't go on living quietly at the inn: now people will try to catch him", "arrest|catch|caught|jaffers|constable|police|chase|hunt|fight|escape|run")],
      "Until now the bandages have hidden his secret. Here he throws it away in a moment of anger, and everybody sees that he has no head. He can't live quietly at the inn any more. The constable comes, and he must fight and run.",
    ),
  ),
];

export const EXTRACT_LESSON: Lesson = {
  extract: passage(15, 18, "p. 28–29", "Without making", "of the day"),
  ask: "Read the extract and answer the questions that follow.",
  show: [
    "I. The clergyman carried a poker because ______. (1)",
    "II. Choose: his search of the chimney shows that he was (A) thorough (B) lazy. (1)",
    "III. One word: “amazement” means great ______. (1)",
    "IV. What makes this burglary “extraordinary” to the clergyman? (2)",
  ],
  steps: [
    { say: "Read the extract twice, and the questions once in between. All the help you need is in the lines or just around them, so find the moment in the story first. Here the clergyman has heard somebody taking his money." },
    { say: "When you complete a sentence, read it aloud with your ending. It must make one correct sentence. Don't write the first half again.", ink: ["I.  he expected to meet a thief and wanted to defend himself"], marks: 1 },
    { say: "For a choice, find the line that proves it. He looks under the desk, behind the curtains and up the chimney. A lazy man would have stopped at the desk.", ink: ["II.  (A) thorough"], marks: 1 },
    { say: "One word means one word. Put it into the sentence and check that it fits. “Amazed” would be wrong here, because “great” needs a noun after it.", ink: ["III.  surprise"], marks: 1 },
    { say: "Two marks mean two points. Say what happened, then say why it puzzled him.", ink: ["IV.  He heard the money being taken, and it was gone when he came in. But nobody was in the room, although he had come in straight away. A thief who can't be seen makes no sense to him."], marks: 2 },
  ],
  keep: "Find the moment in the story, prove every answer from a line, and give one point for each mark.",
};
