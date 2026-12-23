"use client";

import { useGame } from "@/game/state/store";

export default function Toast() {
  const toast = useGame((s) => s.toast);
  if (!toast) return null;
  return (
    <div key={toast.id} className="rise pointer-events-none absolute left-1/2 top-[21cqh] z-40 -translate-x-1/2">
      <div className="paper rounded-[0.3cqw] px-[1.4cqw] py-[0.7cqw] text-[max(1.1cqw,10.5px)] shadow-[0_0.5cqw_1.6cqw_rgba(0,0,0,0.5)]">{toast.text}</div>
    </div>
  );
}
