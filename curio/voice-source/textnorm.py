"""How to read the script aloud: shared by every voice generator."""
import re

# Spell out what a speech model might read letter by letter.
SAY = [
    (r"\bMrs\b\.?", "Missus"),
    (r"\bMr\b\.?", "Mister"),
    (r"‘|’", "'"),
    (r"…|\.\.\.", ", "),
    # Maths, read aloud the way a teacher would.
    (r"ax \+ by \+ c = 0", "a x, plus b y, plus c, equals zero"),
    (r"([abc])₁", r"\1 one"),
    (r"([abc])₂", r"\1 two"),
    (r"\((\d+), (\d+)\)", r"\1, \2"),
    (r"10x \+ y", "ten x plus y"),
    (r"₹(\d+)", r"\1 rupees"),
    (r"(\d+) km\b", r"\1 kilometres"),
    (r"\s=\s", " equals "),
    (r"\s\+\s", " plus "),
    (r"\s[−-]\s", " minus "),
]


def speakable(text: str) -> str:
    for pat, rep in SAY:
        text = re.sub(pat, rep, text)
    return re.sub(r"\s+", " ", text).strip(" ,")
