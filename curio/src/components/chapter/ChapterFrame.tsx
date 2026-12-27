import { FullScreenKey } from "./FullScreenKey";
import { QuietOnLeave } from "./QuietOnLeave";

/**
 * The page around a chapter's stage. Every chapter sits on the same near-black, so the bars
 * beside (or above) the picture look the same in every chapter, whatever its own palette.
 */
export const FRAME_COLOUR = "#0d0c11";

export default function ChapterFrame({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex h-dvh w-full items-center justify-center" style={{ background: FRAME_COLOUR }}>
      <QuietOnLeave />
      <FullScreenKey />
      {children}
    </main>
  );
}
