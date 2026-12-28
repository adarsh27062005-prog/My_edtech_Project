"use client";
import { Fireworks } from "./fx";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { Stage } from "./stage";
import { PRINT } from "./fx";
import { POSES } from "./person";

/** /lab?place=village&who=detective : walk about in any place as anyone. */
export default function Lab() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!box.current) return; const q = new URLSearchParams(location.search), s = new Stage(box.current); let gone = false;
    (async () => {
      const w = window as unknown as { __stage?: Stage; __ready?: boolean; __THREE?: typeof THREE; __POSES?: typeof POSES; __Fireworks?: typeof Fireworks }; w.__Fireworks = Fireworks; w.__stage = s; w.__THREE = THREE; w.__POSES = POSES; w.__ready = false;
      await s.open(q.get("place") ?? "village"); if (gone) return; const p = await s.cast(q.get("who") ?? "detective"); const st = s.place!.file.info.starts, a = st[q.get("at") ?? "start"] ?? Object.values(st)[0] ?? [0, 0, 0]; p.place(a[0], a[1], (a[2] * Math.PI) / 180); s.eye.behind(p.yaw); s.eye.snap();
      s.onStep = (e) => { if (e.who === p && !s.place!.file.info.indoor) s.prints.add(e.x, e.z, p.yaw, 1, PRINT.boot, 60); }; w.__ready = true;
    })();
    return () => { gone = true; s.dispose(); };
  }, []);
  return <div ref={box} style={{ position: "fixed", inset: 0, background: "#000" }} />;
}
