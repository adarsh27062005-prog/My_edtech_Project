import { ViewTransition } from "react";

/**
 * Wrap each page's content in this so moving between pages animates.
 * The animation is picked by the link's transitionTypes (see globals.css):
 *   nav-forward / nav-back  along the site (landing ⇄ chapters)
 *   step-in / step-out      into a chapter, and back out to the library
 * Links without a type crossfade. Browser Back/Forward does not animate (React's choice).
 */
const kinds = {
  "nav-forward": "nav-forward",
  "nav-back": "nav-back",
  "step-in": "step-in",
  "step-out": "step-out",
  default: "page-fade",
};

export default function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter={kinds} exit={kinds} default="none">
      {children}
    </ViewTransition>
  );
}
