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
    (r"\bxy\b", "x y"),
    (r"\b(\d+)([xy])\b", lambda m: f"{spell(int(m[1]))} {m[2]}"),
    (r"(?<!\S)[−-](?=\w)", "minus "),
    (r"(?<!\S)\+(?=\w)", "plus "),
    (r"\s=\s", " equals "),
    (r"\s\+\s", " plus "),
    (r"\s[−-]\s", " minus "),
]

ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()


def spell(n: int) -> str:
    """0-999999 as words, so "64" and "sixty-four" compare equal."""
    if n < 20:
        return ONES[n]
    if n < 100:
        return TENS[n // 10] + ("" if n % 10 == 0 else " " + ONES[n % 10])
    if n < 1000:
        return ONES[n // 100] + " hundred" + ("" if n % 100 == 0 else " and " + spell(n % 100))
    return spell(n // 1000) + " thousand" + ("" if n % 1000 == 0 else " " + spell(n % 1000))


def number(text: str) -> str:
    """"1.50" as "one point five zero"."""
    whole, _, part = text.partition(".")
    return spell(int(whole)) + (" point " + " ".join(ONES[int(d)] for d in part) if part else "")


SUPER = str.maketrans("⁰¹²³⁴⁵⁶⁷⁸⁹", "0123456789")
UNITS = {"V": "volt", "A": "ampere", "mA": "milliampere", "Ω": "ohm", "J": "joule", "C": "coulomb", "W": "watt", "kW h": "kilowatt hour", "kW": "kilowatt", "s": "second"}
PARTS = {2: "half", 3: "third", 4: "quarter", 6: "sixth", 12: "twelfth"}


def _unit(m: re.Match) -> str:
    return f"{m[1]} {UNITS[m[2]]}" + ("" if m[1] == "1" else "s")


def _fraction(m: re.Match) -> str:
    n, d = int(m[1]), int(m[2])
    return f"{spell(n)} {PARTS[d]}" + ("" if n == 1 else "s") if d in PARTS else m[0]


# Physics, read aloud the way Bua would: units, formulas, powers of ten. Runs after SAY's first few.
PHYSICS = [
    (r"`", ""),
    (r"\s*\((?:Ω|kW h)\)", ""),
    (r"₹(\d+(?:\.\d+)?)", r"\1 rupees"),
    (r"\bmm²", "square millimetres"),
    (r"10(⁻?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)", lambda m: f"10 to the power {'minus ' if m[1] else ''}{m[2].translate(SUPER)}"),
    (r"\b([Mm])ela\b", r"\1ayla"),  # said "may-la", as in Hindi; left alone it comes out as "miller"
    (r"and the sign for ohms is Ω", "and you can see its sign here"),
    (r"(\d+) (Ω|V|A|W) (?=coil|lamp|wire|fuse|bulb|battery|cell|heater)", lambda m: f"{m[1]} {UNITS[m[2]]} "),
    (r"(\d+(?:\.\d+)?) ?(kW h|kW|mA|V|A|Ω|J|C|W|s)(?![A-Za-z])", _unit),
    (r"(\d+)/(\d+)", _fraction),
    (r"\bl is the length", "L is the length"),
    (r"ρl/A", "row L over A"),
    (r"ρ", "row"),
    (r"([IV])²", r"\1 squared "),
    (r"\bVIt\b", "V I t"),
    (r"\bRt\b", "R t"),
    (r"\bRs\b", "R s"),
    (r"1/R₁", "one over R one"),
    (r"1/R₂", "one over R two"),
    (r"1/R₃", "one over R three"),
    (r"1/Rp", "one over R p"),
    (r"R₁", "R one"),
    (r"R₂", "R two"),
    (r"R₃", "R three"),
    (r"\s?/\s?(?=[A-Za-z])", " over "),
    (r"×", "times"),
    (r"÷", "divided by"),
    (r"\s\+(?=[\s.,?!])", " plus"),
    (r"\s−(?=[\s.,?!])", " minus"),
    (r"[()]", ","),
    (r"Ω", "ohms"),
    (r"\b\d+\.\d+\b", lambda m: number(m[0])),
    (r"\b(\d+)s\b", lambda m: spell(int(m[1])) + "s"),
]


def speakable(text: str, physics: bool = False) -> str:
    if physics:
        for pat, rep in PHYSICS:
            text = re.sub(pat, rep, text)
        text = re.sub(r"\b\d+\b", lambda m: spell(int(m[0])), text)
    for pat, rep in SAY:
        text = re.sub(pat, rep, text)
    text = re.sub(r",\s*([,.!?])", r"\1", text)
    text = re.sub(r"([.!?])\s*,", r"\1 ", text)
    return re.sub(r"\s+", " ", text).strip(" ,")
