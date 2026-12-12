# Voices

Every spoken line in the game is acted by [Chatterbox](https://huggingface.co/ResembleAI/chatterbox)
(Resemble AI, MIT licence), an open-source model that runs on this laptop's graphics card. It is free
and needs no account. These are the only voices the game plays: `public/game/vo-natural/`, listed in
`src/game/audio/vo-natural-manifest.json`.

Each character's voice is copied from a short sample in `voice-source/ref/`. For the English chapter
those samples come from plain [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) takes; for the Maths
heist they are Indian-accented samples (see below).

## Re-record after editing dialogue

From the `curio` folder:

```
npx jiti scripts/vo-lines.ts
../tools/venvs/chatterbox/Scripts/python voice-source/generate_natural.py footprints     # or: heist, mela
```

The first command lists every line in every chapter. The second records only the lines that are new
or changed and deletes recordings of lines that no longer exist. A line that has been edited stays
silent until it is recorded again. `--redo` records the whole chapter again; `--only=<key,key>` just
those lines.

Every take is checked by a speech recogniser (faster-whisper). A take whose words don't match the
script is recorded again (up to five tries), and the weakest takes are listed at the end of the run
and saved in `voice-source/natural-report.json`, with what the recogniser heard. How much feeling
each character puts in is set in `FEELING` in `generate_natural.py`; lines with "!" get a little more.

## A new character's voice

For a story set in England, cast the character in Kokoro first (the `VOICES` table at the top of
`generate.py`; a comma blends two voices, for example `"bf_lily,af_sky"`), then record their plain
takes, which go to `../tools/kokoro-takes/` (on D:, not in git; never played in the game):

```
../tools/venvs/kokoro/Scripts/python voice-source/generate.py
```

`generate_natural.py` joins about ten seconds of those takes into the character's sample in
`voice-source/ref/` the first time it needs one. For Indian voices, make the sample with Parler
instead (below).

## First-time setup

All voice tools live on the D: drive in `D:\My_edtech_project\tools` (see `tools/README.md`).
`voice-source/paths.py` sends every model download, cache and temporary file there too, so
nothing lands on C:. Keep the folder path short: Windows cannot load PyTorch from a very long path.
Install with the pip cache on D: (`$env:PIP_CACHE_DIR = "D:\My_edtech_project\tools\cache\pip"` in PowerShell first).

Kokoro:

```
python -m venv ../tools/venvs/kokoro
../tools/venvs/kokoro/Scripts/python -m pip install torch --index-url https://download.pytorch.org/whl/cpu
../tools/venvs/kokoro/Scripts/python -m pip install kokoro soundfile
```

Chatterbox (a separate environment, because it needs the graphics-card build of PyTorch):

```
py -3.11 -m venv ../tools/venvs/chatterbox
../tools/venvs/chatterbox/Scripts/python -m pip install chatterbox-tts faster-whisper
../tools/venvs/chatterbox/Scripts/python -m pip install --force-reinstall --no-deps torch==2.6.0 torchaudio==2.6.0 --index-url https://download.pytorch.org/whl/cu124
```

## Indian voices for the heist and the mela

The heist is set in Bombay, so its four characters (Nani, Bunty, Seth and the narrator) speak with
Indian accents. So do the six in the mela (Bua, Pinky, Babu, Chachi, the halwai and the narrator). Their voice samples are made by
[Indic Parler-TTS](https://huggingface.co/ai4bharat/indic-parler-tts) (AI4Bharat, Apache 2.0), which
needs its terms accepted once on Hugging Face and a login with `hf_login.py`.

```
../tools/venvs/parler/Scripts/python voice-source/make_refs.py              # samples -> voice-source/ref/<chapter>-<who>.wav
../tools/venvs/chatterbox/Scripts/python voice-source/generate_natural.py heist --redo
```

`make_refs.py` tries two speakers per character and keeps the take the speech recogniser hears most
clearly. Every take is also left in `tools/scratch/voice-samples/` (for example
`heist-nani-mary-7.wav`): to use a different one, copy it over `ref/heist-<who>.wav` and re-run the
second command. `--only=heist-nani,heist-seth` redoes just those characters.

The parler environment needs `protobuf==4.25.9` and `sentencepiece==0.2.0`; newer protobuf breaks it.

The word check spells numbers out before comparing, so "64" heard and "sixty-four" in the script
count as the same word. For the mela it also reads physics aloud: "0.5 A" becomes "zero point
five amperes", and "V = IR" becomes "V equals IR" (`textnorm.py`).

If one line blurs a word, give it fresh takes without redoing the rest (keys are in
`natural-report.json`):

```
../tools/venvs/chatterbox/Scripts/python voice-source/retake.py 7866944d,d42fe0b5
```
