import type { Chapter } from "@/review/schedule";

/** How the review and the exam practice look in each chapter. */
export const LOOK = {
  footprints: {
    wrap: "bg-[#0d0c11] text-[#ece4d6]",
    backdrop: "/game/stills/footprints.webp",
    card: "paper",
    head: "font-fell",
    accent: "text-[#9b2c24]",
    muted: "text-[#2b2420]/65",
    option: "bg-white/40 ring-1 ring-[#2b2420]/15 hover:bg-white/70",
    btn: "bg-[#e3a048] text-[#21170c] hover:bg-[#f3c98a]",
    eq: "bg-white/50",
    title: "The case is reopened",
    blurb: "A few days on, Wren has questions about the invisible man. Six of them. Answer from memory.",
    play: { href: "/footprints", text: "Back to the case" },
  },
  heist: {
    wrap: "heist blueprint",
    backdrop: "/game/stills/heist.webp",
    card: "bg-[#0a1b2e]/92 ring-1 ring-[#9fb6ca]/25 text-[#e8eef3]",
    head: "font-rozha",
    accent: "text-[#d3a446]",
    muted: "text-[#9fb6ca]",
    option: "bg-white/5 ring-1 ring-[#9fb6ca]/25 hover:bg-white/12",
    btn: "bg-[#d3a446] text-[#1b1305] hover:bg-[#e6bd66]",
    eq: "bg-black/25",
    title: "Nani's refresher",
    blurb: "Before the next job, Nani wants to know you still have it. Six quick ones, with fresh numbers.",
    play: { href: "/heist", text: "Back to the job" },
  },
  mela: {
    wrap: "bg-[#1a1228] text-[#f8ecd4]",
    backdrop: "/game/stills/mela.webp",
    card: "bg-[#24173a]/94 ring-1 ring-[#f2a73b]/30 text-[#f8ecd4]",
    head: "font-rozha",
    accent: "text-[#f2a73b]",
    muted: "text-[#c9b8ab]",
    option: "bg-white/5 ring-1 ring-[#f8ecd4]/25 hover:bg-white/12",
    btn: "bg-[#f2a73b] text-[#2b1605] hover:bg-[#ffc868]",
    eq: "bg-black/25",
    title: "Bua's bench test",
    blurb: "Bua doesn't let anyone near a board until she knows they still remember. Six quick ones, with fresh numbers.",
    play: { href: "/mela", text: "Back to the mela" },
  },
} as const;

export type Look = (typeof LOOK)[Chapter];
