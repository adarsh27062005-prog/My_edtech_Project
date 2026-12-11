"""
Turns the pasted NCERT chapter (curio/private/footprints-ncert.txt, not in git) into the
book's text file (public/story-text/footprints.json, not in git either).

The PDF copy loses paragraph indents, so a paragraph is taken to end on a line that finishes
a sentence and stops well short of the full line width. Blank-line runs are page breaks.
FACTS lists, paragraph by paragraph, the fact IDs (docs/case-01-footprints-without-feet.md)
each one tells; the script stops if the paragraph count doesn't match.

Run from curio/:  python scripts/book-text.py
"""
import json, re, sys

SRC, OUT = "private/footprints-ncert.txt", "public/story-text/footprints.json"
FIRST_PAGE = 26
# One list per paragraph, in book order. A paragraph with no carded fact opens with the one before it.
FACTS = None if "--list" in sys.argv else [
    ["F09"], ["F09"], ["F09"], ["F01"], ["F01", "F02", "F03"], ["F04", "F05", "F06", "F07", "F08"],
    ["F10", "F11"], ["F12", "F13", "F14"], ["F15", "F16"], ["F17", "F18"], ["F19", "F20"],
    ["F21"], ["F22", "F23"], ["F24", "F25"], ["F26"], ["F27"], ["F27"], ["F28"], ["F29"],
    ["F30"], ["F30", "F31"], ["F32", "F33"], ["F34"], ["F34"], ["F35", "F36", "F37"], ["F38", "F39"], ["F39"],
    ["F40"], ["F41"], ["F42"], ["F43", "F44"], ["F45"], ["F46"],
]
# The PDF copy drops the hyphen where a word was split across a line.
FIXES = {"newlyfound": "newly-found"}

raw = open(SRC, encoding="utf-8").read().split("---- START", 1)[1].split("\n")[1:]
lines = [l.rstrip() for l in raw]
# Drop the title, the opening blurb and the "Read and find out" question boxes; keep the blurb apart.
text_start = next(i for i, l in enumerate(lines) if l.startswith("THE two boys"))
blurb = " ".join(l.strip() for l in lines[:text_start] if l.strip() and not l.strip().startswith(("Footprints without Feet", "READ AND", "•"))).strip()
author = ""
paras, cur, page, blanks, after_box, prev = [], [], FIRST_PAGE, 0, False, ""
for l in lines[text_start:]:
    s = l.strip()
    if not s:
        blanks += 1
        continue
    turned = blanks >= 2 and not after_box and bool(paras or cur)
    if turned:
        page += 1
        # A page that ends on a finished sentence ends the paragraph too.
        if cur and re.search(r"[.!?”]$", prev): paras.append(cur); cur = []
    if blanks and not (s.startswith("READ AND") or s.startswith("•")): after_box = False
    blanks = 0
    if s.startswith("READ AND FIND OUT") or s.startswith("•"):
        if cur: paras.append(cur); cur = []
        after_box = True  # the question box is not a page turn
        continue
    prev = s
    if re.fullmatch(r"[A-Z.\s]+", s) and "WELLS" in s:
        author = s
        continue
    if cur and turned: cur["lines"].append("")
    if not cur: cur = {"page": page, "lines": []}
    cur["lines"].append(s)
    if re.search(r"[.!?”’—]$", s) and len(s) < 62:
        paras.append(cur); cur = []
if cur: paras.append(cur)
paras = [p for p in paras if p]
# The question boxes sit mid-page; they never end a page in this chapter, so pages stay right.

def join(ls):
    out = ""
    for l in ls:
        if out.endswith("—") or l.startswith("—"): out += " " + l
        elif out: out += " " + l
        else: out = l
    return re.sub(r"\s+", " ", out).strip()

def fix(t):
    for a, b in FIXES.items(): t = t.replace(a, b)
    return t
result = [{"page": p["page"], "text": fix(join(p["lines"]))} for p in paras]
if FACTS is None:
    for i, p in enumerate(result): print(i, p["page"], p["text"][:70], "…", p["text"][-30:])
    print(len(result), "paragraphs; blurb:", blurb[:60], "| author:", author)
    sys.exit(0)
assert len(FACTS) == len(result), f"{len(FACTS)} fact lists for {len(result)} paragraphs"
for p, f in zip(result, FACTS): p["facts"] = f
json.dump({"title": "Footprints without Feet", "source": f"{author.title()}, as adapted in NCERT's Footprints without Feet, Class 10 supplementary reader, chapter 5",
           "blurb": blurb, "paragraphs": result}, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("wrote", OUT, len(result), "paragraphs")
