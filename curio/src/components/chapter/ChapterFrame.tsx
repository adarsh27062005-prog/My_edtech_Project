import { FullScreenKey } from "./FullScreenKey";
import { QuietOnLeave } from "./QuietOnLeave";

/**
 * The page around a chapter's stage. The 3D world reaches the edges of the window; where it can't (a very
 * wide screen, the painted view) every chapter shows the same near-black, whatever its own palette.
 */
export const FRAME_COLOUR = "#0d0c11";

export default function ChapterFrame({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex h-dvh w-full items-center justify-center overflow-hidden" style={{ background: FRAME_COLOUR }}>
      <QuietOnLeave />
      <FullScreenKey />
      {children}
    </main>
  );
}
