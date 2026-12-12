"""
Fresh takes of chosen lines, when a recording blurs a word (from curio/):

    ../tools/venvs/chatterbox/Scripts/python voice-source/retake.py <key,key,...> [--tries=8] [--fresh]

Tries new takes and keeps the one the speech recogniser hears best, if it beats the one already there.
It listens more carefully than generate_natural.py (a wider search) and tries different seeds.
"""
import json
import sys
import zlib

import numpy as np
import soundfile as sf
import torch

import generate_natural as g
from textnorm import speakable


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    keys = sys.argv[1].split(",")
    tries = int(next((a.split("=")[1] for a in sys.argv if a.startswith("--tries=")), 8))
    lines = json.loads(g.LINES.read_text(encoding="utf-8"))
    by = {l["key"]: l for l in lines}

    from chatterbox.tts import ChatterboxTTS
    from faster_whisper import WhisperModel

    model = ChatterboxTTS.from_pretrained(device="cuda" if torch.cuda.is_available() else "cpu")
    ear = WhisperModel("base.en", device="cpu", compute_type="int8")
    sr = model.sr

    def hear(audio):
        segs, _ = ear.transcribe(g.resample(audio, sr), language="en", beam_size=5)
        return " ".join(s.text for s in segs).strip()

    for key in keys:
        l = by[key]
        text = speakable(l["text"], l["chapter"] == "mela")
        ex0, cfg = g.direction(l["who"], l["text"], key)
        ref = str(g.reference(l["who"], lines, sr, l["chapter"]))
        out = g.OUT / f"{key}.mp3"
        old, r = sf.read(out, dtype="float32")
        heard = hear(old if r == sr else np.interp(np.arange(0, len(old), r / sr), np.arange(len(old)), old).astype(np.float32))
        best = (g.match(heard, text), None, heard)
        first = best[0]
        if "--fresh" in sys.argv:  # the old take says a word wrongly, whatever the recogniser thinks
            best = (0.0, None, "")
        for n in range(tries):
            if best[0] >= 0.985:
                break
            torch.manual_seed(zlib.crc32(f"{key}:again:{n}".encode()))
            parts = []
            for chunk in g.sentences(text):
                w = model.generate(chunk, audio_prompt_path=ref, exaggeration=max(0.3, ex0 - 0.05 * n), cfg_weight=cfg)
                parts += [w.squeeze(0).cpu().numpy(), np.zeros(int(0.18 * sr), dtype=np.float32)]
            audio = g.trim(np.concatenate(parts[:-1]), sr)
            heard = hear(audio)
            score = g.match(heard, text)
            if score > best[0] + 0.005:
                best = (score, audio, heard)
        if best[1] is not None:
            sf.write(out, best[1] / max(1e-6, np.abs(best[1]).max()) * 0.89, sr, format="MP3")
        print(f"{key} {l['who']:<10} {first:.2f} -> {best[0]:.2f}  {best[2][:110]}", flush=True)


if __name__ == "__main__":
    main()
