"""
Records a chapter with Chatterbox (Resemble AI, MIT licence): an open-source voice model that
runs on this laptop's graphics card and acts its lines, rather than reading them flat.

    npx jiti scripts/vo-lines.ts
    ../tools/venvs/chatterbox/Scripts/python voice-source/generate_natural.py [chapter] [--redo]

Each character keeps the voice they have now: their Kokoro recordings are joined into a short
sample, and Chatterbox speaks every line in that voice with its own rhythm and feeling.

Writes public/game/vo-natural/<key>.mp3 and src/game/audio/vo-natural-manifest.json: the only
voices the game plays. Each character's sample is built from their Kokoro takes in
../tools/kokoro-takes/ (run generate.py first for a new chapter).

Every take is checked: a speech recogniser transcribes it, and a take whose
words don't match the script (a skipped or repeated phrase) is recorded again.
"""
import difflib
import json
import re
import sys
import zlib
from pathlib import Path

import paths  # noqa: F401  (models, caches and temp files on D:, before any AI library)
import numpy as np
import soundfile as sf
import torch

from textnorm import speakable

ROOT = Path(__file__).resolve().parent.parent
LINES = ROOT / "voice-source" / "lines.json"
OLD = ROOT.parent / "tools" / "kokoro-takes"  # plain Kokoro takes, the source of each character's voice sample
OUT = ROOT / "public" / "game" / "vo-natural"
REF = ROOT / "voice-source" / "ref"
MANIFEST = ROOT / "src" / "game" / "audio" / "vo-natural-manifest.json"

# How much feeling each speaker puts in (0.25 calm .. 1.0 dramatic). Narration stays a steady
# storyteller; the villagers are excitable; Jaffers is a policeman holding it together.
FEELING = {
    "narration": 0.4,
    "wren": 0.55,
    "mrs-hall": 0.7,
    "landlord": 0.6,
    "clergyman": 0.55,
    "clergy-wife": 0.65,
    "jaffers": 0.55,
    "boys": 0.8,
    "shopkeeper": 0.6,
    "assistant": 0.65,
    "reporter": 0.6,
    "detective": 0.5,
    "griffin": 0.6,
    # The Two-Line Job: a sharp, warm grandmother; an eager teenager; a pompous businessman.
    "nani": 0.6,
    "bunty": 0.75,
    "seth": 0.65,
}


# Lines that blurred a word at their usual feeling, spoken steadier instead (key: exaggeration).
STEADY = {"a6174b0d": 0.3, "98684bea": 0.3, "ef03e9c8": 0.35}


def direction(who: str, text: str, key: str = "") -> tuple[float, float]:
    """(exaggeration, cfg) for one line. Lower cfg slows delivery and lets the feeling through."""
    if key in STEADY:
        return STEADY[key], 0.55
    ex = FEELING.get(who, 0.55)
    if "!" in text:
        ex += 0.15
    if re.search(r"\b(whisper|quiet|hush|shh)\b", text, re.I):
        ex -= 0.1
    ex = min(0.95, max(0.25, ex))
    cfg = 0.5 if ex < 0.6 else 0.4 if ex < 0.75 else 0.32
    return ex, cfg


def sentences(text: str, limit=220) -> list[str]:
    """Long lines are spoken a sentence or two at a time; the model drifts on long inputs."""
    if len(text) <= limit:
        return [text]
    parts, cur = [], ""
    for s in re.split(r"(?<=[.!?])\s+", text):
        if cur and len(cur) + len(s) > limit:
            parts.append(cur)
            cur = s
        else:
            cur = f"{cur} {s}".strip()
    return parts + ([cur] if cur else [])


def reference(who: str, lines: list[dict], sr: int, chapter: str = "footprints") -> Path:
    """A ~10 second sample of this character's current voice, from their Kokoro recordings in this chapter."""
    REF.mkdir(exist_ok=True)
    path = REF / (f"{who}.wav" if chapter == "footprints" else f"{chapter}-{who}.wav")
    if path.exists():
        return path
    here = [l for l in lines if l.get("chapter") == chapter and (OLD / f"{l['key']}.mp3").exists()]
    mine = sorted((l for l in here if l["who"] == who), key=lambda l: -len(l["text"]))
    if not mine:
        mine = [l for l in here if l["who"] == "narration"]
    clips, total = [], 0.0
    for l in mine:
        a, r = sf.read(OLD / f"{l['key']}.mp3", dtype="float32")
        if a.ndim > 1:
            a = a.mean(axis=1)
        clips += [a, np.zeros(int(0.35 * r), dtype=np.float32)]
        total += len(a) / r
        if total > 9:
            break
    sf.write(path, np.concatenate(clips), r)
    return path


ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()


def spell(n: int) -> str:
    """0-9999 as words, so "64" and "sixty-four" compare equal."""
    if n < 20:
        return ONES[n]
    if n < 100:
        return TENS[n // 10] + ("" if n % 10 == 0 else " " + ONES[n % 10])
    if n < 1000:
        return ONES[n // 100] + " hundred" + ("" if n % 100 == 0 else " " + spell(n % 100))
    return spell(n // 1000) + " thousand" + ("" if n % 1000 == 0 else " " + spell(n % 1000))


def words(s: str) -> list[str]:
    """Words to compare, ignoring quote marks, hyphens, how numbers are written, and the recogniser's spelling of "Mrs"."""
    s = s.lower().replace("’", "'").replace("‘", "'").replace("-", " ")
    s = re.sub(r"\d+", lambda m: f" {spell(int(m.group()))} " if len(m.group()) <= 4 else m.group(), s)
    w = re.findall(r"[a-z0-9']+", s)
    w = [x.strip("'") for x in w]
    return ["missus" if x == "mrs" else x for x in w if x]


def match(said: str, script: str) -> float:
    return difflib.SequenceMatcher(None, words(said), words(script)).ratio()


def trim(audio: np.ndarray, sr: int, floor=0.01, pad=0.08) -> np.ndarray:
    loud = np.where(np.abs(audio) > floor)[0]
    if not len(loud):
        return audio
    p = int(pad * sr)
    return audio[max(0, loud[0] - p) : loud[-1] + p]


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    chapter = args[0] if args else "footprints"
    redo = "--redo" in sys.argv
    only = next((a.split("=", 1)[1].split(",") for a in sys.argv if a.startswith("--only=")), None)

    lines = json.loads(LINES.read_text(encoding="utf-8"))
    mine = [l for l in lines if l.get("chapter") == chapter]
    OUT.mkdir(parents=True, exist_ok=True)
    keep = {l["key"] for l in lines}
    for f in OUT.glob("*.mp3"):
        if f.stem not in keep:
            f.unlink()

    todo = [l for l in mine if redo or not (OUT / f"{l['key']}.mp3").exists()]
    if only:
        todo = [l for l in todo if l["key"] in only]
    print(f"{chapter}: {len(mine)} lines, {len(todo)} to record", flush=True)

    from chatterbox.tts import ChatterboxTTS
    from faster_whisper import WhisperModel

    device = "cuda" if torch.cuda.is_available() else "cpu"
    model = ChatterboxTTS.from_pretrained(device=device)
    ear = WhisperModel("base.en", device="cpu", compute_type="int8")
    sr = model.sr
    report = []

    for n, l in enumerate(todo, 1):
        text = speakable(l["text"])
        ex, cfg = direction(l["who"], l["text"], l["key"])
        ref = str(reference(l["who"], lines, sr, chapter))
        best = None
        for attempt in range(5):
            torch.manual_seed(zlib.crc32(f"{l['key']}:{attempt}".encode()))
            parts = []
            for chunk in sentences(text):
                w = model.generate(chunk, audio_prompt_path=ref, exaggeration=ex, cfg_weight=cfg)
                parts += [w.squeeze(0).cpu().numpy(), np.zeros(int(0.18 * sr), dtype=np.float32)]
            audio = trim(np.concatenate(parts[:-1]), sr)
            segs, _ = ear.transcribe(audio.astype(np.float32) if sr == 16000 else resample(audio, sr), language="en", beam_size=1)
            heard = " ".join(s.text for s in segs).strip()
            score = match(heard, text)
            if not best or score > best[0]:
                best = (score, audio, heard)
            if score >= 0.85:
                break
            ex = max(0.3, ex - 0.1)  # calmer takes are steadier
        score, audio, heard = best
        audio = audio / max(1e-6, np.abs(audio).max()) * 0.89
        sf.write(OUT / f"{l['key']}.mp3", audio, sr, format="MP3")
        report.append({"key": l["key"], "who": l["who"], "score": round(score, 2), "text": l["text"][:70], "heard": heard[:90]})
        if n % 10 == 0 or n == len(todo):
            print(f"  {n}/{len(todo)}", flush=True)

    have = sorted(f.stem for f in OUT.glob("*.mp3") if f.stem in keep)
    MANIFEST.write_text(json.dumps(have), encoding="utf-8")
    weak = [r for r in report if r["score"] < 0.85]
    (ROOT / "voice-source" / "natural-report.json").write_text(json.dumps(report, indent=1), encoding="utf-8")
    print(f"manifest: {len(have)} lines. {len(weak)} takes below a 0.85 word match:", flush=True)
    for r in weak:
        print(f"  {r['key']} {r['who']:<11} {r['score']}  {r['text']}", flush=True)


def resample(audio: np.ndarray, sr: int) -> np.ndarray:
    """To 16 kHz for the recogniser."""
    n = int(len(audio) * 16000 / sr)
    return np.interp(np.linspace(0, len(audio) - 1, n), np.arange(len(audio)), audio).astype(np.float32)


if __name__ == "__main__":
    sys.exit(main())
