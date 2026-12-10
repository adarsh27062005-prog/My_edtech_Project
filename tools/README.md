# tools

Everything the project needs besides its own code lives here, on the D: drive. Nothing for the
project is kept on C:. Git ignores this folder except for this file: it is big and belongs to
this computer.

| Folder | What's in it |
|---|---|
| `venvs/kokoro` | Kokoro, the first voice model (runs on the processor) |
| `venvs/chatterbox` | Chatterbox, the acted voices, plus faster-whisper to check every take (graphics card) |
| `venvs/parler` | Indic Parler-TTS (AI4Bharat), which makes the Indian-English voices for the Maths chapter |
| `models` | Downloaded AI models and the Hugging Face login (`HF_HOME`) |
| `cache/pip` | Python package downloads, so a reinstall doesn't download again |
| `kokoro-takes` | Plain Kokoro takes of every line. Not played in the game; each English character's acted voice is copied from them. Keep |
| `scratch` | Temporary files, run logs and voice samples to listen to; safe to empty |

The voice scripts in `curio/voice-source/` point everything here by themselves (`paths.py`), so
there is nothing to set up. How to run them: `curio/voice-source/README.md`.

Python itself (3.11) is installed in Windows' normal place; each environment here only uses it.
