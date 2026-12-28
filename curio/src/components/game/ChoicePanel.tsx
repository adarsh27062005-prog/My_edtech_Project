"use client";

import { useEffect, useState } from "react";
import { CASE, useGame } from "@/game/state/store";
import { sfx } from "@/game/audio/sound";
import { speakAll, stopVoice } from "@/game/audio/voice";
import type { Line } from "@/game/case/types";
import { Button, Portrait, speakerName } from "./parts";
import { MenuHint } from "@/components/chapter/MenuKeys";

/**
 * A decision while reconstructing the past. A wrong answer "rewinds" the scene:
 * the reconstruction flickers, Wren explains why it can't have happened that way,
 * and the player picks again.
 */
export default function ChoicePanel() {
  const id = useGame((s) => s.choice);
  const c = id ? CASE.choices?.[id] : undefined;
  return c ? <Choice key={c.id} id={c.id} /> : null;
}

function Choice({ id }: { id: string }) {
  const c = CASE.choices![id];
  const wrong = useGame((s) => s.wrong);
  const resolve = useGame((s) => s.resolveChoice);
  const [reply, setReply] = useState<{ ok: boolean; lines: Line[] } | null>(null);
  const [tried, setTried] = useState<number[]>([]);
  const [rewind, setRewind] = useState(false);

  useEffect(() => {
    speakAll(reply ? reply.lines : [{ who: c.who, text: c.prompt }]);
  }, [reply, c]);
  useEffect(() => stopVoice, []);

  const pick = (i: number) => {
    const o = c.options[i];
    if (o.correct) {
      sfx.solved();
      useGame.setState({ picked: id });
      setReply({ ok: true, lines: o.reply });
      return;
    }
    sfx.wrong();
    wrong();
    setTried((t) => [...t, i]);
    setRewind(true);
    setTimeout(() => setRewind(false), 700);
    setReply({ ok: false, lines: o.reply });
  };

  const asker = c.who === "narration" ? null : c.who;

  return (
    <div data-menu="list" className="fade absolute inset-x-0 bottom-[calc(-1*var(--by))] top-0 z-40 flex items-end" role="dialog" aria-label={c.prompt}>
      {rewind && <div className="rewind bleed pointer-events-none" aria-hidden />}
      <div className="ink-fade-tall relative flex w-full items-end gap-[2cqw] px-[6cqw] pb-[4cqh] pt-[16cqh]">
        {asker && <Portrait who={asker} toward="right" className="rise h-[30cqh] w-[16cqw] shrink-0" />}
        <div className="flex max-w-[64cqw] flex-1 flex-col gap-[1.2cqw]">
          <p className="font-fell text-[max(1.2cqw,10.5px)] italic text-[#e4c48e]">Working out what happened</p>
          {!reply ? (
            <>
              <h2 className="font-fell text-[2.6cqw] leading-[1.15] text-[#f6eee0]">{c.prompt}</h2>
              <ol className="flex flex-col gap-[0.6cqw]">
                {c.options.map((o, i) => (
                  <li key={o.text}>
                    <button
                      type="button"
                      data-num={i + 1}
                      disabled={tried.includes(i)}
                      onClick={() => pick(i)}
                      className="lamp-focus w-full rounded-[0.3cqw] bg-white/6 px-[1.2cqw] py-[0.8cqw] text-left text-[max(1.3cqw,10.5px)] leading-snug text-[#efe7da] ring-1 ring-white/12 transition-colors hover:bg-white/14 disabled:line-through disabled:opacity-35"
                    >
                      <span className="mr-[0.8cqw] font-fell text-lamp">{i + 1}</span>
                      {o.text}
                    </button>
                  </li>
                ))}
              </ol>
              <MenuHint />
            </>
          ) : (
            <>
              {reply.lines.map((l, i) => (
                <Said key={i} line={l} />
              ))}
              <div>
                {reply.ok ? (
                  <Button autoFocus onClick={resolve}>
                    Go on
                  </Button>
                ) : (
                  <Button autoFocus tone="quiet" onClick={() => setReply(null)}>
                    Think again
                  </Button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Said({ line }: { line: Line }) {
  const name = speakerName(line.who);
  return (
    <div className="rise">
      {name && (
        <div className="font-fell text-[max(1.5cqw,11px)]" style={{ color: CASE.characters[line.who]?.tint }}>
          {name}
        </div>
      )}
      <p className={`text-[1.6cqw] leading-relaxed ${line.who === "narration" ? "italic text-[#e3d9c6]" : "text-[#f1ebdf]"}`}>{line.text}</p>
    </div>
  );
}
