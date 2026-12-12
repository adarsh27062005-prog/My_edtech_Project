"""
Indian-English voices for The Two-Line Job and Light Up the Mela, made with Indic Parler-TTS (AI4Bharat, Apache 2.0).

    ../tools/venvs/parler/Scripts/python voice-source/make_refs.py [--redo] [--only=heist-nani,mela-bua]

For each character it records a ~10 second sample in a few Indian speakers' voices, checks
each take with a speech recogniser, and keeps the clearest as voice-source/ref/<chapter>-<who>.wav.
generate_natural.py then has Chatterbox act every line in that voice. All the takes are
kept in tools/scratch/voice-samples/ so a person can listen and swap one in by hand.

The model is gated on Hugging Face: accept its terms once at
https://huggingface.co/ai4bharat/indic-parler-tts and log in with voice-source/hf_login.py.
"""
import difflib
import json
import re
import shutil
import sys
from pathlib import Path

import paths  # noqa: F401  (models, caches and temp files on D:, before any AI library)
import numpy as np
import soundfile as sf
import torch
from faster_whisper import WhisperModel
from parler_tts import ParlerTTSForConditionalGeneration
from transformers import AutoTokenizer, set_seed

from textnorm import speakable

ROOT = Path(__file__).resolve().parent.parent
LINES = ROOT / "voice-source" / "lines.json"
REF = ROOT / "voice-source" / "ref"
SAMPLES = paths.SCRATCH / "voice-samples"
QUALITY = "The recording is of very high quality, with the speaker's voice sounding clear and very close up."

# Who sounds like whom: two of the model's Indian-English speakers each, and how they talk.
CAST = {
    "heist-nani": (["Mary", "Meera"], "{n}'s voice is low-pitched, warm and slightly expressive. She speaks at a slightly slow pace."),
    "heist-bunty": (["Aakash", "Kabir"], "{n} speaks quickly with a high-pitched, excited and very expressive voice."),
    "heist-narration": (["Thoma", "Raghav"], "{n} speaks at a moderate pace with a deep, expressive storytelling voice."),
    "heist-seth": (["Dinesh", "Ravi"], "{n} speaks slowly with a very low-pitched, deep and pompous voice."),
    "mela-bua": (["Meera", "Swapna"], "{n}'s voice is slightly low-pitched, confident, clear and warm, with a teacher's expression. She speaks at a moderate pace."),
    "mela-pinky": (["Swathi", "Mary"], "{n} speaks slightly fast with a very high-pitched, young, excited and very expressive voice."),
    "mela-babu": (["Ravi", "Kabir"], "{n} speaks at a slightly fast pace with a slightly high-pitched, fussy and very expressive voice."),
    "mela-chachi": (["Mary", "Swapna"], "{n}'s voice is slightly high-pitched, cheerful, loud and very expressive. She speaks at a slightly fast pace."),
    "mela-halwai": (["Dinesh", "Raghav"], "{n} speaks at a moderate pace with a low-pitched, warm, worried and expressive voice."),
    "mela-narration": (["Thoma", "Raghav"], "{n} speaks at a moderate pace with a deep, expressive storytelling voice."),
}
SEEDS = [7, 21]


def words(s: str) -> list[str]:
    return re.findall(r"[a-z0-9']+", s.lower())


def match(said: str, script: str) -> float:
    return difflib.SequenceMatcher(None, words(said), words(script)).ratio()


def sample_text(chapter: str, who: str, lines: list[dict]) -> str:
    """About 25 words of this character's own lines, so the sample sounds like them."""
    mine = sorted((l for l in lines if l.get("chapter") == chapter and l["who"] == who), key=lambda l: -len(l["text"]))
    out: list[str] = []
    for l in mine:
        # Plain spoken sentences only: digits and sums make the voice model stumble,
        # and a stumbling sample makes a poor voice to copy.
        for raw in re.split(r"(?<=[.!?])\s+", l["text"]):
            if re.search(r"[0-9=+−×÷/Ωρ²]", raw):
                continue
            s = speakable(raw)
            if len(" ".join(out + [s]).split()) <= 28 and len(s.split()) >= 4:
                out.append(s)
        if len(" ".join(out).split()) >= 20:
            break
    return " ".join(out)


def main():
    redo = "--redo" in sys.argv
    lines = json.loads(LINES.read_text(encoding="utf-8"))
    REF.mkdir(exist_ok=True)
    SAMPLES.mkdir(parents=True, exist_ok=True)
    only = next((a.split("=", 1)[1].split(",") for a in sys.argv if a.startswith("--only=")), None)
    todo = [w for w in CAST if (redo or not (REF / f"{w}.wav").exists()) and (not only or w in only)]
    if not todo:
        print("all voices made; --redo to make them again")
        return

    device = "cuda" if torch.cuda.is_available() else "cpu"
    model = ParlerTTSForConditionalGeneration.from_pretrained("ai4bharat/indic-parler-tts").to(device)
    tok = AutoTokenizer.from_pretrained("ai4bharat/indic-parler-tts")
    desc_tok = AutoTokenizer.from_pretrained(model.config.text_encoder._name_or_path)
    sr = model.config.sampling_rate
    ear = WhisperModel("base.en", device="cpu", compute_type="int8")

    for who in todo:
        speakers, style = CAST[who]
        text = sample_text(*who.split("-", 1), lines)
        print(f"{who}: {text}", flush=True)
        takes = []
        for name in speakers:
            d = desc_tok(f"{style.format(n=name)} {QUALITY}", return_tensors="pt").to(device)
            p = tok(text, return_tensors="pt").to(device)
            for seed in SEEDS:
                set_seed(seed)
                with torch.no_grad():
                    out = model.generate(input_ids=d.input_ids, attention_mask=d.attention_mask, prompt_input_ids=p.input_ids, prompt_attention_mask=p.attention_mask)
                audio = out.cpu().numpy().squeeze().astype(np.float32)
                audio = audio / max(1e-6, float(np.abs(audio).max())) * 0.89
                f = SAMPLES / f"{who}-{name.lower()}-{seed}.wav"
                sf.write(f, audio, sr)
                a16 = np.interp(np.linspace(0, len(audio) - 1, int(len(audio) * 16000 / sr)), np.arange(len(audio)), audio).astype(np.float32)
                segs, _ = ear.transcribe(a16, language="en", beam_size=1)
                score = match(" ".join(s.text for s in segs), text)
                secs = len(audio) / sr
                # A clean take of sensible length wins; very short or long takes usually mean a glitch.
                takes.append((score - (0.2 if not 5 < secs < 18 else 0), f, score, secs))
                print(f"  {f.name:<34} match {score:.2f}  {secs:4.1f}s", flush=True)
        best = max(takes)
        shutil.copy(best[1], REF / f"{who}.wav")
        print(f"  -> {best[1].name}", flush=True)


if __name__ == "__main__":
    sys.exit(main())
