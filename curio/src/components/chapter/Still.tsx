/** A picture of a chapter's world, taken with the game's own camera. It stands in for the world until that is there. */
export default function Still({ of }: { of: "footprints" | "heist" | "mela" }) {
  return (
    <div aria-hidden data-still className="bleed pointer-events-none">
      {/* A window taller than the stage shows more above and below, a wide one more at the sides: one picture for each. */}
      <picture className="contents">
        <source media="(max-aspect-ratio: 43/24)" srcSet={`/game/stills/${of}-t.webp`} />
        <img
          src={`/game/stills/${of}.webp`}
          srcSet={`/game/stills/${of}-s.webp 1080w, /game/stills/${of}.webp 2160w`}
          sizes="134vh"
          alt=""
          fetchPriority="high"
          className="h-full w-full object-cover"
        />
      </picture>
    </div>
  );
}

/** The dark side of an opening screen, where the words stand. */
export const Shade = () => <div className="bleed bg-[linear-gradient(90deg,rgba(10,9,14,0.92)_0%,rgba(10,9,14,0.7)_38%,rgba(10,9,14,0)_70%)]" />;
