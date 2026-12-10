# Voices

Every spoken line in the game is recorded with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M),
an open-source speech model that runs on this computer. It is free and needs no account.

## Re-record after editing dialogue

From the `curio` folder:

```
npx jiti scripts/vo-lines.ts
../tools/venvs/kokoro/Scripts/python voice-source/generate.py
```

The first command lists every line in both acts. The second records only the lines that are new
or changed, deletes recordings of lines that no longer exist, and updates
`src/game/audio/vo-manifest.json`. A line that has been edited stays silent until it is recorded again.

## First-time setup

All voice tools live on the D: drive in `D:\My_edtech_project\tools` (see `tools/README.md`).
`voice-source/paths.py` sends every model download, cache and temporary file there too, so
nothing lands on C:. Keep the folder path short: Windows cannot load PyTorch from a very long path.
Install with the pip cache on D: (`$env:PIP_CACHE_DIR = "D:\My_edtech_project\tools\cache\pip"` in PowerShell first).

```
python -m venv ../tools/venvs/kokoro
../tools/venvs/kokoro/Scripts/python -m pip install torch --index-url https://download.pytorch.org/whl/cpu
../tools/venvs/kokoro/Scripts/python -m pip install kokoro soundfile
```

## Casting

Who sounds like whom is the `VOICES` table at the top of `generate.py`. Kokoro's British voices are
used because the story is set in England. A comma blends two voices, for example `"bf_lily,af_sky"`.

## Natural voices (Chatterbox), being tried on the English chapter

[Chatterbox](https://huggingface.co/ResembleAI/chatterbox) (MIT licence) acts each line instead of
reading it flat. It runs on the laptop's graphics card. Each character keeps their current voice:
their Kokoro recordings are joined into a short sample in `voice-source/ref/`, and Chatterbox speaks
in that voice. How much feeling each character puts in is set in `FEELING` in `generate_natural.py`.
Lines with "!" get a little more.

Every take is checked by a speech recogniser (faster-whisper). A take whose words don't match the
script is recorded again, and the weakest takes are listed at the end of the run and saved in
`voice-source/natural-report.json`.

```
npx jiti scripts/vo-lines.ts
../tools/venvs/chatterbox/Scripts/python voice-source/generate_natural.py footprints
```

This writes `public/game/vo-natural/` and `src/game/audio/vo-natural-manifest.json`. The game plays
the natural recording when there is one, and the old one otherwise. The "Voices: new / old" button in
the English chapter switches between them.

First-time setup (a separate environment, because Chatterbox needs the graphics-card build of PyTorch):

```
py -3.11 -m venv ../tools/venvs/chatterbox
../tools/venvs/chatterbox/Scripts/python -m pip install chatterbox-tts faster-whisper
../tools/venvs/chatterbox/Scripts/python -m pip install --force-reinstall --no-deps torch==2.6.0 torchaudio==2.6.0 --index-url https://download.pytorch.org/whl/cu124
```

## Indian voices for the Maths heist

The heist is set in Bombay, so its four characters (Nani, Bunty, Seth and the narrator) speak with
Indian accents. Their voice samples are made by
[Indic Parler-TTS](https://huggingface.co/ai4bharat/indic-parler-tts) (AI4Bharat, Apache 2.0), which
needs its terms accepted once on Hugging Face and a login with `hf_login.py`.

```
../tools/venvs/parler/Scripts/python voice-source/make_refs.py              # samples -> voice-source/ref/heist-<who>.wav
../tools/venvs/chatterbox/Scripts/python voice-source/generate_natural.py heist --redo
```

`make_refs.py` tries two speakers per character and keeps the take the speech recogniser hears most
clearly. Every take is also left in `tools/scratch/voice-samples/` (for example
`heist-nani-mary-7.wav`): to use a different one, copy it over `ref/heist-<who>.wav` and re-run the
second command. `--only=nani,seth` redoes just those characters.

The parler environment needs `protobuf==4.25.9` and `sentencepiece==0.2.0`; newer protobuf breaks it.

The word check spells numbers out before comparing, so "64" heard and "sixty-four" in the script
count as the same word.
