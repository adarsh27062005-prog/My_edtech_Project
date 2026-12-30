"use client";

import { allGaps, ends, glow, type Board, type Gap, type Part, type Size, type Solved } from "@/workshop/circuit";
import { show } from "@/workshop/check";

/** One gap, post to post, in drawing units. */
const S = 130;
const PAD_X = 50;
const PAD_Y = 62;

const at = (post: string): [number, number] => {
  const [c, r] = post.split(",").map(Number);
  return [PAD_X + c * S, PAD_Y + r * S];
};
const isDown = (gap: Gap) => gap[0] === "v";

/** Needles swing from -55 to 55 degrees, and bang against the stop past the end of the scale. */
const FULL = { ammeter: 1.5, voltmeter: 7.5 };
const needle = (p: Part, value: number) => -55 + 110 * Math.min(1.06, Math.abs(value) / (p.max ?? FULL[p.kind as keyof typeof FULL]));

const METAL = { nichrome: "#a9b0b5", iron: "#7d7f86", copper: "#d0803f" };
/** Red heat in a coil: nothing below 6 W, full glow at 20 W. */
const heat = (p: Part, amps: number) => (p.look?.coil ? Math.max(0, Math.min(1, (amps * amps * (p.ohms ?? 0) - 6) / 14)) : 0);

const COPPER = "#c9793f";
const BRASS = "#d9a441";

function Leads({ a, b }: { a: number; b: number }) {
  return (
    <g stroke="#b98b3a" strokeWidth="6" strokeLinecap="round">
      <line x1="6" y1="0" x2={a} y2="0" />
      <line x1={b} y1="0" x2={S - 6} y2="0" />
    </g>
  );
}

/** A part as it looks on the bench, lying from (0, 0) to (S, 0). `turn` is how far it has been rotated. */
function PartArt({ p, turn, amps, volts }: { p: Part; turn: number; amps: number; volts: number }) {
  const mid = S / 2;
  const upright = turn ? `rotate(${-turn} ${mid} 0)` : undefined;
  switch (p.kind) {
    case "wire":
      if (p.look)
        return (
          <g strokeLinecap="round" fill="none">
            <line x1="6" y1="0" x2={S - 6} y2="0" stroke="#5f3417" strokeWidth="24" />
            <line x1="6" y1="0" x2={S - 6} y2="0" stroke={METAL[p.look.metal ?? "copper"]} strokeWidth="20" />
            <line x1="10" y1="-5" x2={S - 10} y2="-5" stroke="#fff" strokeOpacity="0.35" strokeWidth="3" />
          </g>
        );
      return (
        <g strokeLinecap="round" fill="none">
          <line x1="6" y1="0" x2={S - 6} y2="0" stroke="#5f3417" strokeWidth={p.fixed ? 10 : 15} />
          <line x1="6" y1="0" x2={S - 6} y2="0" stroke={p.fixed ? COPPER : BRASS} strokeWidth={p.fixed ? 7 : 11} />
          <line x1="10" y1="-2" x2={S - 10} y2="-2" stroke="#fff" strokeOpacity="0.28" strokeWidth="2" />
        </g>
      );
    case "insulator":
      return (
        <g strokeLinecap="round">
          <line x1="6" y1="0" x2={S - 6} y2="0" stroke="#4d1830" strokeWidth="18" />
          <line x1="6" y1="0" x2={S - 6} y2="0" stroke="#b3476d" strokeWidth="14" />
          {[30, 48, 66, 84, 102].map((x) => (
            <line key={x} x1={x} y1="-4" x2={x - 5} y2="4" stroke="#7c2c4a" strokeWidth="2.5" />
          ))}
        </g>
      );
    case "cell": {
      const big = (p.volts ?? 1.5) > 2;
      const h = big ? 33 : 24;
      return (
        <g>
          <Leads a={18} b={S - 18} />
          <g transform={p.flip ? `translate(${S} 0) scale(-1 1)` : undefined}>
            <rect x="16" y={-h} width={S - 38} height={h * 2} rx="7" fill="#2b2236" stroke="#120c1a" strokeWidth="2" />
            <rect x={S - 56} y={-h} width="34" height={h * 2} rx="6" fill="#d8362f" />
            <rect x="16" y={-h + 4} width={S - 38} height="7" rx="3" fill="#fff" opacity="0.18" />
            <rect x={S - 23} y="-9" width="8" height="18" rx="2" fill="#e8c878" />
            {/* + and −, drawn as strokes so they read the same when the cell is turned round. */}
            <path d={`M${S - 46} 0 h14 M${S - 39} -7 v14`} stroke="#fff" strokeWidth="4" strokeLinecap="round" />
            <path d="M24 0 h9" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
          </g>
          <text x={p.flip ? mid + 10 : mid - 10} y="6" textAnchor="middle" fontSize="16" fontWeight="600" fill="#f7ead0">
            {p.volts ?? 1.5} V
          </text>
        </g>
      );
    }
    case "bulb": {
      const g = glow(p, amps);
      // Burnt out inside, with nothing to see from outside.
      const gone = p.dead && !p.secret;
      return (
        <g>
          <Leads a={38} b={S - 38} />
          <circle cx={mid} cy="0" r="31" fill={gone ? "#2a2527" : "#efe9dd"} fillOpacity={gone ? 0.95 : 0.2} stroke="#d8cfbf" strokeWidth="2.5" />
          <circle cx={mid} cy="0" r="31" fill="#ffc34d" opacity={Math.min(1, g * 0.85)} />
          <path
            d={gone ? `M${mid - 22} 0 q6 -12 10 -3 M${mid + 22} 0 q-6 -12 -9 1` : `M${mid - 31} 0 h9 q4 -15 9 0 q4 15 8 0 q4 -15 9 0 q4 15 9 0 h9`}
            fill="none"
            stroke={g > 0.05 ? "#fffbe6" : gone ? "#6d6468" : "#8b7d68"}
            strokeWidth={g > 0.05 ? 4 : 3}
            strokeLinecap="round"
          />
          <path d={`M${mid - 18} -17 q8 -9 18 -9`} stroke="#fff" strokeOpacity="0.55" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      );
    }
    case "resistor": {
      const { look } = p;
      if (look?.coil) {
        const hot = heat(p, amps);
        const loops = `M24 0 ${Array.from({ length: 8 }, () => "c-3 -24 15 -24 13 0 c-1 14 -9 14 -7 0").join(" ")} h${S - 24 - 24 - 48}`;
        return (
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <Leads a={26} b={S - 26} />
            {hot > 0 && <path d={loops} stroke="#ff6a1f" strokeOpacity={0.35 * hot} strokeWidth="18" className="glow" />}
            <path d={loops} stroke="#2a1c16" strokeWidth="7" />
            <path d={loops} stroke="#9aa1a6" strokeWidth="4.5" />
            {hot > 0 && <path d={loops} stroke="#ff7a2c" strokeOpacity={hot} strokeWidth="4.5" className="glow" />}
          </g>
        );
      }
      if (look) {
        // A bare wire: twice as long hangs in twice the bends, twice the area is drawn thicker.
        const bends = Math.max(1, Math.round((look.long ?? 1) * 2));
        const step = (S - 44) / bends;
        const high = 9 + 9 * Math.min(3, look.long ?? 1);
        const d = `M22 0 ${Array.from({ length: bends }, (_, i) => `q${step / 2} ${i % 2 ? high : -high} ${step} 0`).join(" ")}`;
        const w = 4 * Math.sqrt(look.thick ?? 1) * 1.25;
        return (
          <g fill="none" strokeLinecap="round">
            <Leads a={20} b={S - 20} />
            <path d={d} stroke="#2a1c16" strokeWidth={w + 3} />
            <path d={d} stroke={METAL[look.metal ?? "nichrome"]} strokeWidth={w} />
            <circle cx="20" cy="0" r="7" fill={BRASS} stroke="#6b4510" strokeWidth="1.5" />
            <circle cx={S - 20} cy="0" r="7" fill={BRASS} stroke="#6b4510" strokeWidth="1.5" />
          </g>
        );
      }
      return (
        <g>
          <Leads a={26} b={S - 26} />
          <rect x="22" y="-13" width={S - 44} height="26" rx="6" fill="#e6dcc6" stroke="#8d7d5e" strokeWidth="1.5" />
          {Array.from({ length: 11 }, (_, i) => (
            <line key={i} x1={29 + i * 7} y1="-15" x2={32 + i * 7} y2="15" stroke="#a5542b" strokeWidth="3" />
          ))}
        </g>
      );
    }
    case "rheostat": {
      const x = 30 + (S - 60) * ((p.ohms ?? 0) / (p.max ?? 20));
      return (
        <g>
          <Leads a={22} b={S - 22} />
          <rect x="18" y="-12" width={S - 36} height="26" rx="5" fill="#3d4a52" stroke="#1b2328" strokeWidth="2" />
          {Array.from({ length: 13 }, (_, i) => (
            <line key={i} x1={25 + i * 6.6} y1="-12" x2={25 + i * 6.6} y2="14" stroke="#9fb0b8" strokeWidth="2" strokeOpacity="0.6" />
          ))}
          <rect x="18" y="-27" width={S - 36} height="5" rx="2.5" fill={BRASS} />
          <rect x={x - 9} y="-34" width="18" height="26" rx="4" fill="#f2a73b" stroke="#6b4510" strokeWidth="2" />
        </g>
      );
    }
    case "key":
      return (
        <g>
          <Leads a={28} b={S - 28} />
          <rect x="24" y="-16" width="34" height="32" rx="5" fill={BRASS} stroke="#6b4510" strokeWidth="2" />
          <rect x={S - 58} y="-16" width="34" height="32" rx="5" fill={BRASS} stroke="#6b4510" strokeWidth="2" />
          <g className="key-plug" transform={p.closed ? `translate(${mid} 0)` : `translate(${mid} -33)`}>
            <circle r="13" fill="#2b2236" stroke="#e8c878" strokeWidth="3" />
            <circle r="5" fill={p.closed ? "#f2a73b" : "#6d6468"} />
          </g>
        </g>
      );
    case "fuse":
      return (
        <g>
          <Leads a={26} b={S - 26} />
          <rect x="24" y="-12" width={S - 48} height="24" rx="10" fill="#cfe4ea" fillOpacity="0.35" stroke="#cfe4ea" strokeWidth="2" />
          <path d={p.dead ? `M30 0 h20 q4 1 5 6 M${S - 30} 0 h-20 q-4 1 -5 6` : `M30 0 h${S - 60}`} fill="none" stroke="#f3e7c4" strokeWidth="3" strokeLinecap="round" />
          {p.dead && <ellipse cx={mid} cy="0" rx="20" ry="9" fill="#1c1410" opacity="0.55" />}
          <rect x="22" y="-13" width="14" height="26" rx="3" fill={BRASS} stroke="#6b4510" strokeWidth="1.5" />
          <rect x={S - 36} y="-13" width="14" height="26" rx="3" fill={BRASS} stroke="#6b4510" strokeWidth="1.5" />
        </g>
      );
    case "ammeter":
    case "voltmeter": {
      const value = p.kind === "ammeter" ? amps : volts;
      const a = needle(p, value);
      return (
        <g>
          <Leads a={28} b={S - 28} />
          <g transform={upright}>
            <circle cx={mid} cy="0" r="43" fill={p.kind === "ammeter" ? "#7a2437" : "#1f5560"} stroke="#e8c878" strokeWidth="3" />
            <path d={`M${mid - 36} 6 A 36 36 0 0 1 ${mid + 36} 6 Z`} fill="#f8f1df" />
            {[-55, -27.5, 0, 27.5, 55].map((t) => (
              <line key={t} x1={mid} y1="-26" x2={mid} y2="-20" stroke="#4a4036" strokeWidth="1.6" transform={`rotate(${t} ${mid} 6)`} />
            ))}
            <g className="needle" style={{ transform: `rotate(${a}deg)`, transformOrigin: `${mid}px 6px` }}>
              <line x1={mid} y1="6" x2={mid} y2="-24" stroke="#b3261e" strokeWidth="2.6" strokeLinecap="round" />
            </g>
            <circle cx={mid} cy="6" r="4" fill="#2b2236" />
            <text x={mid} y="27" textAnchor="middle" fontSize="17" fontWeight="600" fill="#fff">
              {Math.abs(value) > 99 ? "!!" : show(value)} {p.kind === "ammeter" ? "A" : "V"}
            </text>
          </g>
        </g>
      );
    }
  }
}

/** "5 Ω", written beside a part. */
export const tagOf = (p: Part) => p.label ?? (p.kind === "resistor" || p.kind === "rheostat" || p.showOhms ? `${p.ohms} Ω` : p.kind === "fuse" ? `${p.amps} A` : "");

/** Small picture of a part, for the tin. */
export function PartIcon({ p, className = "h-[3.6cqw] w-[4.9cqw]" }: { p: Part | "joint" | "cross"; className?: string }) {
  if (typeof p === "string")
    return (
      <svg viewBox={`0 -48 ${S} 96`} className={className} fill="none" strokeLinecap="round" aria-hidden>
        <path d={`M8 0 H${S - 8}`} stroke={COPPER} strokeWidth="8" />
        {p === "cross" && <path d={`M${S / 2} -40 V40`} stroke="#573019" strokeWidth="16" />}
        <path d={`M${S / 2} -40 V40`} stroke={p === "cross" ? "#b3476d" : COPPER} strokeWidth="8" />
        {p === "joint" && <circle cx={S / 2} cy="0" r="11" fill={BRASS} stroke="#6b4510" strokeWidth="2" />}
      </svg>
    );
  return (
    <svg viewBox={`0 -48 ${S} 96`} className={className} aria-hidden>
      <PartArt p={p} turn={0} amps={0} volts={0} />
    </svg>
  );
}

/** Charge on the move: dots running from + round to −, faster for more current. */
function Flow({ amps }: { amps: number }) {
  const I = Math.abs(amps);
  if (I < 1e-3) return null;
  const T = Math.min(3, Math.max(0.16, 0.36 / I));
  return (
    <line
      x1="8"
      y1="0"
      x2={S - 8}
      y2="0"
      className="flow"
      stroke="#fff3c4"
      strokeWidth="6"
      strokeLinecap="round"
      strokeDasharray="0.1 19"
      style={{ animationDuration: `${T}s`, animationTimingFunction: `steps(${Math.round(T * 30)})`, animationDirection: amps > 0 ? "normal" : "reverse" }}
    />
  );
}

function describe(gap: Gap, p: Part | undefined) {
  const [d, c, r] = gap.split(":");
  const where = d === "h" ? `Row ${Number(r) + 1}, gap ${Number(c) + 1} across` : `Column ${Number(c) + 1}, gap ${Number(r) + 1} down`;
  if (!p) return `${where}: empty`;
  const plus = p.flip ? (d === "h" ? "left" : "top") : d === "h" ? "right" : "bottom";
  const more = p.kind === "cell" ? `, + end at the ${plus}` : p.kind === "key" ? (p.closed ? ", in" : ", out") : p.dead && !p.secret ? (p.kind === "fuse" ? ", melted" : ", burnt out") : p.kind === "rheostat" ? `, ${p.ohms} ohms` : "";
  return `${where}: ${p.name}${more}`;
}

export default function BoardView({
  size,
  board,
  solved,
  look = [],
  burst,
  selected,
  placing,
  point = [],
  press,
  onGap,
  className = "",
}: {
  size: Size;
  board: Board;
  solved: Solved;
  /** Posts to ring. */
  look?: string[];
  /** Where something just burnt. `n` changes each time, so the spark plays again. */
  burst?: { gap: Gap; n: number } | null;
  selected?: Gap | null;
  /** A part is in hand: empty gaps invite it. */
  placing?: boolean;
  /** Gaps to point at: a pulsing frame, with an arrow. */
  point?: Gap[];
  /** The gap Enter presses when nothing is highlighted. */
  press?: Gap;
  onGap?: (gap: Gap) => void;
  className?: string;
}) {
  const W = (size.cols - 1) * S + PAD_X * 2;
  const H = (size.rows - 1) * S + PAD_Y * 2;
  const posts = Array.from({ length: size.cols * size.rows }, (_, i) => `${i % size.cols},${Math.floor(i / size.cols)}`);
  const parts = Object.entries(board);
  const place = (gap: Gap) => {
    const [x, y] = at(ends(gap)[0]);
    return `translate(${x} ${y})${isDown(gap) ? " rotate(90)" : ""}`;
  };
  const centre = (gap: Gap): [number, number] => {
    const [x, y] = at(ends(gap)[0]);
    return isDown(gap) ? [x, y + S / 2] : [x + S / 2, y];
  };
  const plain = (p: Part) => p.kind === "wire" || p.kind === "insulator";

  return (
    <div className={`relative ${className}`} style={{ aspectRatio: `${W} / ${H}` }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full overflow-visible" role="img" aria-label="The bench">
        <defs>
          <radialGradient id="lamp-glow">
            <stop offset="0" stopColor="#ffe9a8" stopOpacity="0.95" />
            <stop offset="0.3" stopColor="#ffc24d" stopOpacity="0.5" />
            <stop offset="1" stopColor="#ff9d2e" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="teak" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#7c4a28" />
            <stop offset="0.5" stopColor="#6a3d20" />
            <stop offset="1" stopColor="#573019" />
          </linearGradient>
          <radialGradient id="post" cx="0.35" cy="0.3">
            <stop offset="0" stopColor="#fbe3a2" />
            <stop offset="0.6" stopColor="#d9a441" />
            <stop offset="1" stopColor="#8a6420" />
          </radialGradient>
        </defs>
        <rect x="3" y="3" width={W - 6} height={H - 6} rx="14" fill="url(#teak)" stroke="#34190a" strokeWidth="4" />
        {Array.from({ length: Math.floor(H / 26) }, (_, i) => (
          <path key={i} d={`M8 ${20 + i * 26} q${W / 4} ${i % 2 ? 7 : -6} ${W / 2} 0 t${W / 2 - 16} 0`} fill="none" stroke="#2f1708" strokeOpacity="0.2" strokeWidth="1.5" />
        ))}
        {/* Lamplight falls on the board, under everything. */}
        {parts.map(([g, p]) => {
          const b = p.kind === "bulb" ? glow(p, solved.amps[g] ?? 0) : 0;
          const [x, y] = centre(g);
          return b > 0 ? <circle key={g} cx={x} cy={y} r={90 + 80 * b} fill="url(#lamp-glow)" opacity={Math.min(1, 0.25 + b * 0.75)} className="glow" /> : null;
        })}
        {/* Empty gaps: a faint groove, brighter when a part is in hand. */}
        {onGap &&
          allGaps(size)
            .filter((g) => !board[g])
            .map((g) => (
              <line key={g} transform={place(g)} x1="22" y1="0" x2={S - 22} y2="0" stroke={placing ? "#ffd98a" : "#2f1708"} strokeOpacity={placing ? 0.75 : 0.4} strokeWidth="5" strokeDasharray="2 11" strokeLinecap="round" />
            ))}
        {parts.filter(([, p]) => plain(p)).map(([g, p]) => (
          <g key={g} transform={place(g)}>
            <PartArt p={p} turn={isDown(g) ? 90 : 0} amps={0} volts={0} />
          </g>
        ))}
        {parts.map(([g]) => (
          <g key={g} transform={place(g)}>
            <Flow amps={solved.amps[g] ?? 0} />
          </g>
        ))}
        {parts.filter(([, p]) => !plain(p)).map(([g, p]) => (
          <g key={g} transform={place(g)}>
            <PartArt p={p} turn={isDown(g) ? 90 : 0} amps={solved.amps[g] ?? 0} volts={solved.volts[g] ?? 0} />
          </g>
        ))}
        {parts.map(([g, p]) => {
          const [x, y] = centre(g);
          const text = tagOf(p);
          // In the last column there is no room beside a part: its label moves down beside the lead, so it stays on the board. A rheostat's slider is there, so it goes left.
          const edge = isDown(g) && p.kind !== "bulb" && x > W - PAD_X - 1, left = p.kind === "rheostat";
          return text ? (
            <text key={g} x={edge ? (left ? x - 22 : W - 8) : isDown(g) ? x + (p.kind !== "bulb" ? 43 : x > W - PAD_X - 1 ? -64 : 64) : x} y={edge ? y + 45 : isDown(g) ? y + 6 : y + (p.kind === "bulb" ? 50 : 36)} textAnchor={edge ? "end" : "middle"} fontSize={edge ? 16 : 18} fontWeight="600" fill="#ffe9bd" stroke="#3a1d0c" strokeWidth="4" paintOrder="stroke">
              {text}
            </text>
          ) : null;
        })}
        {posts.map((p) => {
          const [x, y] = at(p);
          return (
            <g key={p}>
              <circle cx={x} cy={y + 2} r="11" fill="#1f0f05" opacity="0.5" />
              <circle cx={x} cy={y} r="10" fill="url(#post)" stroke="#5c3f10" strokeWidth="1.5" />
              <path d={`M${x - 5} ${y - 3} L${x + 5} ${y + 3}`} stroke="#6b4a14" strokeWidth="2" />
              {look.includes(p) && <circle cx={x} cy={y} r="20" fill="none" stroke="#ff7ba6" strokeWidth="4" className="ring-post" />}
            </g>
          );
        })}
        {point.map((g) => {
          const [x, y] = centre(g);
          const [w, h] = isDown(g) ? [80, 100] : [108, 92];
          return (
            <g key={g} pointerEvents="none">
              <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx="14" fill="#ffd98a" fillOpacity="0.14" stroke="#ffd35c" strokeWidth="5" className="ring-post" />
              <path d={`M${x} ${y - h / 2 - 6} l-13 -20 h8 v-18 h10 v18 h8 z`} fill="#ffd35c" stroke="#3a1d0c" strokeWidth="3" strokeLinejoin="round" className="point-arrow" />
            </g>
          );
        })}
        {burst && (
          <g key={burst.n} className="spark" style={{ transformOrigin: `${centre(burst.gap)[0]}px ${centre(burst.gap)[1]}px` }}>
            {Array.from({ length: 10 }, (_, i) => {
              const [x, y] = centre(burst.gap);
              const t = (i * Math.PI) / 5;
              return <line key={i} x1={x + 24 * Math.cos(t)} y1={y + 24 * Math.sin(t)} x2={x + (i % 2 ? 78 : 56) * Math.cos(t)} y2={y + (i % 2 ? 78 : 56) * Math.sin(t)} stroke={i % 2 ? "#ffe28a" : "#ff8b3d"} strokeWidth="6" strokeLinecap="round" />;
            })}
          </g>
        )}
      </svg>
      {onGap &&
        allGaps(size).map((g) => {
          const [x, y] = centre(g);
          const [w, h] = isDown(g) ? [74, 82] : [82, 74];
          return (
            <button
              key={g}
              type="button"
              data-gap={g}
              data-primary={press === g || undefined}
              aria-label={describe(g, board[g])}
              aria-pressed={selected === g}
              onClick={() => onGap(g)}
              className={`mela-gap absolute ${selected === g ? "mela-gap-on" : ""}`}
              style={{ left: `${((x - w / 2) / W) * 100}%`, top: `${((y - h / 2) / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%` }}
            />
          );
        })}
    </div>
  );
}

/** The same board as a circuit diagram, in the symbols of NCERT Table 11.1. */
export function Diagram({ board, names = false }: { board: Board; names?: boolean }) {
  const L = 100;
  const spots = Object.keys(board).flatMap(ends).map((p) => p.split(",").map(Number));
  const W = Math.max(...spots.map((s) => s[0])) * L + 60;
  const H = Math.max(...spots.map((s) => s[1])) * L + 60;
  const meet = new Map<string, number>();
  for (const g of Object.keys(board)) for (const p of ends(g)) meet.set(p, (meet.get(p) ?? 0) + 1);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden>
      {Object.entries(board).map(([g, p]) => {
        const [x, y] = ends(g)[0].split(",").map((v) => Number(v) * L + 30);
        return (
          <g key={g} transform={`translate(${x} ${y})${isDown(g) ? " rotate(90)" : ""}`}>
            <Symbol p={p} L={L} turn={isDown(g) ? 90 : 0} />
            {names && p.kind === "resistor" && (
              <text x={L / 2} y="30" textAnchor="middle" fontSize="19" fill="currentColor" stroke="none">
                {p.name}
              </text>
            )}
          </g>
        );
      })}
      {[...meet].filter(([, n]) => n > 2).map(([p]) => {
        const [x, y] = p.split(",").map((v) => Number(v) * L + 30);
        return <circle key={p} cx={x} cy={y} r="5" fill="currentColor" />;
      })}
    </svg>
  );
}

/** One part's symbol, on its own. */
export function SymbolIcon({ p, className = "" }: { p: Part | "joint" | "cross"; className?: string }) {
  return (
    <svg viewBox="0 -26 100 52" className={className} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden>
      {p === "joint" ? (
        <>
          <path d="M0 0 H100 M50 -24 V24" />
          <circle cx="50" cy="0" r="5.5" fill="currentColor" />
        </>
      ) : p === "cross" ? (
        <path d="M0 0 H38 A12 12 0 0 1 62 0 H100 M50 -24 V24" />
      ) : (
        <Symbol p={p} L={100} />
      )}
    </svg>
  );
}

export function Symbol({ p, L, turn = 0 }: { p: Part; L: number; turn?: number }) {
  const m = L / 2;
  const gap = (d: number) => (
    <>
      <line x1="0" y1="0" x2={m - d} y2="0" />
      <line x1={m + d} y1="0" x2={L} y2="0" />
    </>
  );
  switch (p.kind) {
    case "cell": {
      const s = p.flip ? -1 : 1;
      // A battery: the cell's two lines, again and again.
      if ((p.volts ?? 1.5) > 2)
        return (
          <>
            {gap(20)}
            <path d={`M${m - 6} 0 h12`} strokeDasharray="2 5" />
            {[-13, 13].map((d) => (
              <g key={d}>
                <line x1={m + d + 7 * s} y1="-20" x2={m + d + 7 * s} y2="20" />
                <line x1={m + d - 7 * s} y1="-9" x2={m + d - 7 * s} y2="9" strokeWidth="6" />
              </g>
            ))}
          </>
        );
      return (
        <>
          {gap(6)}
          <line x1={m + 6 * s} y1="-20" x2={m + 6 * s} y2="20" />
          <line x1={m - 6 * s} y1="-9" x2={m - 6 * s} y2="9" strokeWidth="6" />
        </>
      );
    }
    case "bulb":
      return (
        <>
          {gap(17)}
          <circle cx={m} cy="0" r="17" />
          <path d={`M${m - 17} 0 h9 a8 8 0 0 1 16 0 h9`} />
        </>
      );
    case "key":
      return (
        <>
          {gap(14)}
          <path d={`M${m - 8} -11 q-9 11 0 22 M${m + 8} -11 q9 11 0 22`} />
          {p.closed && <circle cx={m} cy="0" r="3.5" fill="currentColor" />}
        </>
      );
    case "resistor":
    case "rheostat":
      return (
        <>
          {gap(28)}
          <path d={`M${m - 28} 0 l5 -10 l9 20 l9 -20 l9 20 l9 -20 l9 20 l6 -10`} />
          {p.kind === "rheostat" && <path d={`M${m - 20} 21 L${m + 20} -21 m-11 2 l11 -2 l-1 11`} />}
        </>
      );
    case "ammeter":
    case "voltmeter":
      return (
        <>
          {gap(17)}
          <circle cx={m} cy="0" r="17" />
          <text x={m} y="7" textAnchor="middle" fontSize="20" fontWeight="600" fill="currentColor" stroke="none" transform={turn ? `rotate(${-turn} ${m} 0)` : undefined}>
            {p.kind === "ammeter" ? "A" : "V"}
          </text>
        </>
      );
    case "fuse":
      return (
        <>
          <line x1="0" y1="0" x2={L} y2="0" />
          <rect x={m - 22} y="-10" width="44" height="20" />
        </>
      );
    default:
      return <line x1="0" y1="0" x2={L} y2="0" />;
  }
}
