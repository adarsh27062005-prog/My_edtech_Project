"use client";

import { useEffect, useState } from "react";
import { CASE, useGame } from "@/game/state/store";
import { sfx } from "@/game/audio/sound";
import { speakAll, stopVoice } from "@/game/audio/voice";
import type { Line } from "@/game/case/types";
import { Button, Portrait, speakerName } from "./parts";
import { byKey, focusSoon } from "@/components/chapter/MenuKeys";

/**
 * Catch the witness out: answer each statement with the card that breaks it.
 * Cards show titles only, so the player has to remember what each one proves.
 */
export default function Confrontation() {
  const conf = CASE.confrontation;
  const evidence = useGame((s) => s.evidence);
  const wrong = useGame((s) => s.wrong);
  const finish = useGame((s) => s.finishConfrontation);

  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [reply, setReply] = useState<{ kind: "rebut" | "break"; lines: Line[] } | null>(null);
  const [shake, setShake] = useState(false);
  const [introDone, setIntroDone] = useState(false);

  const st = conf.statements[step];
  const npc = CASE.characters[conf.npc];

  // Voice whatever is on screen: the intro, the statement, or the reply to a card.
  useEffect(() => {
    if (!introDone) speakAll(conf.intro);
    else if (reply) speakAll(reply.lines);
    else speakAll([{ who: conf.npc, text: st.says }]);
  }, [introDone, reply, st, conf]);
  useEffect(() => stopVoice, []);

  const present = () => {
    if (!picked) return;
    if (st.answer.includes(picked)) {
      sfx.solved();
      setReply({ kind: "break", lines: st.breaks });
    } else {
      sfx.wrong();
      wrong();
      setShake(true);
      setTimeout(() => setShake(false), 450);
      setReply({ kind: "rebut", lines: [{ who: conf.npc, text: st.rebut }] });
    }
  };

  const next = () => {
    if (reply?.kind === "break") {
      setPicked(null);
      setReply(null);
      if (step + 1 >= conf.statements.length) finish();
      else setStep(step + 1);
    } else {
      setReply(null);
    }
  };

  return (
    <div data-menu className="fade absolute inset-0 isolate z-40 flex" role="dialog" aria-label={conf.title}>
      <div aria-hidden className="bleed -z-10 bg-[linear-gradient(90deg,rgba(10,9,14,0.5)_0%,rgba(10,9,14,0.92)_42%)]" />
      <Portrait who={conf.npc} toward="right" zoom={1.12} className={`absolute bottom-[calc(-1*var(--by))] left-[3cqw] h-[94cqh] w-[34cqw] ${shake ? "shake" : ""}`} />

      <div className="ml-[38cqw] mr-[4cqw] flex flex-1 flex-col justify-center gap-[2cqw]">
        <div className="flex items-center gap-[0.6cqw]" aria-label={`Statement ${step + 1} of ${conf.statements.length}`}>
          {conf.statements.map((s, i) => (
            <span key={s.id} className={`h-[0.7cqw] w-[2.4cqw] rounded-full ${i < step ? "bg-lamp" : i === step ? "bg-lamp/60" : "bg-white/15"}`} />
          ))}
          <span className="ml-[0.6cqw] font-fell text-[max(1.2cqw,10.5px)] italic text-lamp">{conf.title}</span>
        </div>

        {!introDone ? (
          <>
            {conf.intro.map((l, i) => (
              <Said key={i} line={l} />
            ))}
            <div>
              <Button autoFocus onClick={() => setIntroDone(true)}>
                Go on
              </Button>
            </div>
          </>
        ) : reply ? (
          <>
            {reply.lines.map((l, i) => (
              <Said key={i} line={l} big />
            ))}
            <div>
              <Button autoFocus onClick={next}>
                {reply.kind === "break" ? (step + 1 >= conf.statements.length ? "Finish" : "Next") : "Try another card"}
              </Button>
            </div>
          </>
        ) : (
          <>
            <blockquote key={st.id} className="rise">
              <div className="font-fell text-[1.6cqw]" style={{ color: npc.tint }}>
                {npc.name}
              </div>
              <p className="font-fell text-[3cqw] leading-[1.15] text-[#f6eee0]">“{st.says}”</p>
            </blockquote>
            <div>
              <p className="mb-[0.8cqw] text-[max(1.1cqw,10.5px)] text-[#cfc6b6]">Which card proves this wrong? You only see the titles, so think about what each one showed.</p>
              <div className="grid grid-cols-3 gap-[0.7cqw]">
                {evidence.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={(e) => {
                      sfx.select();
                      setPicked(id);
                      if (byKey(e)) focusSoon("[data-finish]");
                    }}
                    aria-pressed={picked === id}
                    className={`lamp-focus rounded-[0.3cqw] px-[1cqw] py-[0.8cqw] text-left font-fell text-[max(1.25cqw,10.5px)] leading-tight transition-all ${
                      picked === id ? "paper -translate-y-[0.2cqw] ring-2 ring-lamp" : "bg-white/6 text-[#efe7da] ring-1 ring-white/12 hover:bg-white/12"
                    }`}
                  >
                    {CASE.evidence[id].title}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Button finish onClick={present} disabled={!picked}>
                Show this card
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Said({ line, big = false }: { line: Line; big?: boolean }) {
  const name = speakerName(line.who);
  const tint = CASE.characters[line.who]?.tint;
  return (
    <div className="rise">
      {name && (
        <div className="font-fell text-[max(1.5cqw,11px)]" style={{ color: tint }}>
          {name}
        </div>
      )}
      <p className={`${big ? "text-[1.7cqw]" : "text-[max(1.45cqw,11px)]"} leading-relaxed text-[#f1ebdf]`}>{line.text}</p>
    </div>
  );
}
