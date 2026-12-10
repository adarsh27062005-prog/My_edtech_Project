# Finding a more natural voice for Curio

*Researched 10 December 2026. Chatterbox chosen and tried on the English chapter the same day (see Result).*

## The problem

Kokoro, our current voice program, reads every line in the same flat tone. A whisper in the Study, Bunty getting excited, and Seth losing his temper all sound alike. It also has no Indian-English voices.

## What we need

- **Free, with no card**, and fine to use if Curio is ever sold.
- **Acting:** each line can be told how to sound (whispered, scared, excited, stern).
- **Indian-English accents** for Nani, Bunty and the English chapter's Indian cast.
- **Runs on this laptop.** It has an RTX 3050 graphics card with 6 GB of memory, 16 GB of RAM, and 95 GB free on D:.

## Shortlist: free, run on this laptop, allowed for commercial use

| Option | Strength | Weakness | Licence |
|---|---|---|---|
| **Indic Parler-TTS** (AI4Bharat) | Built from Indian speech, so Indian-English accents are its home ground. You describe the voice and mood in words, with emotions such as happy, sad, fear, surprise and anger, plus a "monotone to highly expressive" control. | The quality may be a step below Chatterbox's. The official page doesn't list "Indian English" by name, so we need to hear it. | Apache 2.0 |
| **Chatterbox** (Resemble AI) | Has an "emotion exaggeration" slider, so each line can be pushed from calm to dramatic. Copies a voice from about 5 seconds of sample audio. | Its stock voices aren't Indian. It needs a sample voice to copy, which must be one we have the right to use. It adds an inaudible watermark. | MIT |
| **Qwen3-TTS** (Alibaba) | You can write stage directions in plain English for each line ("speak with excitement"), and design a voice from a description. | The best version (1.7B) needs 6–8 GB of graphics memory, which is right at our limit. The smaller version (0.6B) fits. Indian accent quality is unknown. | Apache 2.0 |

**A promising combination:** design each Indian voice with Indic Parler-TTS, then use that clip as Chatterbox's sample so it can act every line in that voice. Both licences allow this.

## Ruled out

- **Gemini TTS (Google):** sounds very natural, but the free tier is about 10 requests a day. Our ~350 lines would take over a month.
- **ElevenLabs free plan:** the most natural of all, but it allows only about 10,000 characters a month (our script is about 25,000), is non-commercial only, and requires attribution.
- **IndexTTS-2:** strong emotion control, but commercial use needs permission from Bilibili.
- **Fish Audio, F5-TTS, XTTS:** research or non-commercial licences.

## Change needed in the game, whichever tool wins

Dialogue lines need an optional **tone** note, for example `tone: "whisper"` or `tone: "excited"`. The recording script would pass that to the voice program. No tool can guess from the text alone that a line should be whispered.

## Next step

Run a listening test with the three shortlisted options on the same six lines: calm narration, a tense whisper, excited Bunty, stern Seth, a maths line from Nani, and Wren. Pick by ear before converting all ~350 lines.

## Result: Chatterbox on the English chapter (10 Dec 2026)

- All 284 English-chapter lines were re-recorded in about 40 minutes on the RTX 3050. Each character keeps their voice, copied from their Kokoro recordings.
- **Clarity:** a speech recogniser matched the script 97.8% on average, against 98.4% for Kokoro. Three takes that slurred a word were re-recorded with a steadier delivery.
- **Modulation:** on 38 random lines, pitch moved 11.3 semitones within a line (median), against 9.5 for Kokoro. 26 of the 38 lines moved more. Loudness varied more, and delivery is about 9% slower.
- At first a "Voices: new / old" button switched between the two sets. On 10 Dec 2026 the user chose the acted voices; the switch and the old recordings were removed from the game (the plain Kokoro takes are kept on D: in `tools/kokoro-takes/`, as the source of each character's voice sample).
- Still to do: decide by ear; add per-line `tone` notes for scenes that need a whisper or a shout; try Indic Parler-TTS for Indian voices in the maths chapter.

## Sources

- [Indic Parler-TTS model card](https://huggingface.co/ai4bharat/indic-parler-tts) and the [RASMALAI paper](https://arxiv.org/abs/2505.18609)
- [Chatterbox model card](https://huggingface.co/ResembleAI/chatterbox)
- [Qwen3-TTS on GitHub](https://github.com/QwenLM/Qwen3-TTS) and the [Qwen3-TTS paper](https://arxiv.org/html/2601.15621)
- [IndexTTS on GitHub](https://github.com/index-tts/index-tts)
- [Gemini speech generation docs](https://ai.google.dev/gemini-api/docs/speech-generation) and a [forum report on the free quota](https://discuss.ai.google.dev/t/ai-studio-generate-speech-gemini-tts-11-3/198051.md)
- [ElevenLabs billing docs](https://elevenlabs.io/docs/overview/administration/billing)
- Roundups: [ocdevel](https://ocdevel.com/blog/20250720-tts), [DataCamp](https://www.datacamp.com/blog/top-open-source-ai-audio-models)
