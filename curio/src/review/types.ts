/** A cold-case question. `id` is what the review schedule remembers (a question, or a kind of question). */
export type Question =
  | {
      kind: "choice";
      id: string;
      /** Who asks, in the chapter's world (shown above the question). */
      asker: string;
      ask: string;
      /** Equations or a short scene shown under the question. */
      show?: string[];
      options: { text: string; right?: boolean; why: string }[];
      /** NCERT reference shown with the answer. */
      ref: string;
    }
  | {
      kind: "solve";
      id: string;
      asker: string;
      ask: string;
      show: string[];
      letters: string[];
      answer: number[];
      /** Written after each box. */
      units?: string[];
      /** Shown after answering: the working, and the check. */
      why: string;
      ref: string;
    };
