# Voices

Every spoken line in the game is recorded with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M),
an open-source speech model that runs on this computer. It is free and needs no account.

## Re-record after editing dialogue

From the `curio` folder:

```
npx jiti scripts/vo-lines.ts
~/.venvs/curio-voice/Scripts/python voice-source/generate.py
```

The first command lists every line in both acts. The second records only the lines that are new
or changed, deletes recordings of lines that no longer exist, and updates
`src/game/audio/vo-manifest.json`. A line that has been edited stays silent until it is recorded again.

## First-time setup

The environment lives in a short folder in your user directory, because Windows cannot load
PyTorch from a very long folder path.

```
python -m venv ~/.venvs/curio-voice
~/.venvs/curio-voice/Scripts/python -m pip install torch --index-url https://download.pytorch.org/whl/cpu
~/.venvs/curio-voice/Scripts/python -m pip install kokoro soundfile
```

## Casting

Who sounds like whom is the `VOICES` table at the top of `generate.py`. Kokoro's British voices are
used because the story is set in England. A comma blends two voices, for example `"bf_lily,af_sky"`.
