import { onWorld } from "./onWorld";

/**
 * A sign at a point of the world's picture: above it, or beside it on one side. It lies on a layer of its own, so the browser only
 * moves it when the camera moves. Before, it painted the page again for every picture, and that took longer than drawing the world.
 * The box itself has no size and the sign hangs out of it: moving a sign by half its width would put its letters between two pixels.
 */
export default function WorldSign({ x, y, side = "above", children }: { x: number; y: number; side?: "above" | "left" | "right"; children: React.ReactNode }) {
  return (
    <div className="pointer-events-none absolute z-20 flex h-0 w-0 items-end" style={{ ...onWorld(x, y), willChange: "transform", justifyContent: side === "above" ? "center" : side === "left" ? "flex-end" : "flex-start" }}>
      {children}
    </div>
  );
}
