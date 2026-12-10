"""
Records every line in voice-source/lines.json with Kokoro (open-source, runs locally, free).

    npx jiti scripts/vo-lines.ts                      # list the lines
    ../tools/venvs/kokoro/Scripts/python voice-source/generate.py

Writes public/game/vo/<key>.mp3 for lines not yet recorded, deletes recordings of lines that
no longer exist, and updates src/game/audio/vo-manifest.json, which tells the game what it can play.
"""
import json
import re
import sys
from pathlib import Path

import paths  # noqa: F401  (models, caches and temp files on D:, before any AI library)
import numpy as np
import soundfile as sf
from kokoro import KPipeline

ROOT = Path(__file__).resolve().parent.parent
LINES = ROOT / "voice-source" / "lines.json"
OUT = ROOT / "public" / "game" / "vo"
MANIFEST = ROOT / "src" / "game" / "audio" / "vo-manifest.json"
RATE = 24000

# Who sounds like whom. British voices (the story is set in England); a comma blends voices.
VOICES = {
    "narration": ("bm_fable", 1.0),
    "wren": ("bf_emma", 1.04),
    "mrs-hall": ("bf_isabella", 1.0),
    "landlord": ("bm_lewis", 0.95),
    "clergyman": ("bm_daniel", 0.96),
    "clergy-wife": ("bf_alice", 1.0),
    "jaffers": ("bm_george", 0.98),
    "boys": ("bf_lily,af_sky", 1.12),
    "shopkeeper": ("bm_george,am_onyx", 0.97),
    "assistant": ("bf_lily", 1.03),
    "reporter": ("bm_fable,am_puck", 1.08),
    "detective": ("bm_lewis,bm_daniel", 1.0),
    # Griffin, unseen: cool, precise, a little too pleased with himself.
    "griffin": ("bm_daniel,bm_george", 0.93),
}

# Chapters set somewhere else get their own cast and reading rules. The Two-Line Job is Bombay,
# 1975: Kokoro's Hindi voices reading English give Indian-English speakers. They read with the
# American English rules ("a"), which pronounce "Beta" and the maths words correctly.
CHAPTERS = {
    "heist": ("a", {
        "narration": ("hm_omega", 0.97),
        "nani": ("hf_beta,hf_alpha", 0.9),
        "bunty": ("hm_psi", 1.1),
        "seth": ("hm_omega,hm_psi", 0.86),
    }),
}

from textnorm import speakable  # noqa: E402  (shared reading rules)


def trim(audio: np.ndarray, floor=0.01, pad=0.08) -> np.ndarray:
    loud = np.where(np.abs(audio) > floor)[0]
    if not len(loud):
        return audio
    p = int(pad * RATE)
    return audio[max(0, loud[0] - p) : loud[-1] + p]


def main():
    lines = json.loads(LINES.read_text(encoding="utf-8"))
    OUT.mkdir(parents=True, exist_ok=True)
    keep = {l["key"] for l in lines}
    for f in OUT.glob("*.mp3"):
        if f.stem not in keep:
            f.unlink()

    todo = [l for l in lines if not (OUT / f"{l['key']}.mp3").exists()]
    print(f"{len(lines)} lines, {len(todo)} to record", flush=True)
    pipes = {}

    def pipe_for(lang: str):
        if lang not in pipes:
            pipes[lang] = KPipeline(lang_code=lang, repo_id="hexgrad/Kokoro-82M")
        return pipes[lang]

    for n, l in enumerate(todo, 1):
        lang, cast = CHAPTERS.get(l.get("chapter", ""), ("b", VOICES))
        voice, speed = cast.get(l["who"], cast["narration"])
        pipe = pipe_for(lang)
        parts = [chunk.audio.numpy() for chunk in pipe(speakable(l["text"]), voice=voice, speed=speed) if chunk.audio is not None]
        if not parts:
            print(f"  skipped {l['key']}: no audio", flush=True)
            continue
        gap = np.zeros(int(0.12 * RATE), dtype=np.float32)
        audio = trim(np.concatenate([p for part in parts for p in (part, gap)][:-1]))
        audio = audio / max(1e-6, np.abs(audio).max()) * 0.89  # even loudness
        sf.write(OUT / f"{l['key']}.mp3", audio, RATE, format="MP3")
        if n % 20 == 0 or n == len(todo):
            print(f"  {n}/{len(todo)}", flush=True)

    have = sorted(f.stem for f in OUT.glob("*.mp3") if f.stem in keep)
    MANIFEST.write_text(json.dumps(have), encoding="utf-8")
    print(f"manifest: {len(have)} recorded lines", flush=True)


if __name__ == "__main__":
    sys.exit(main())
