#!/usr/bin/env python3
"""Build Practice chapters by *typing* difficulty, L1–L3 only.

Ranks stems by how hard they are to type (reach keys, same-hand digraphs,
uncommon letters, length) with frequency as a tie-breaker — not by length
bands. Chapters take evenly spaced slices of that ranked list so Ch 10 is
clearly harder than Ch 1. Stems stay lowercase; fillText applies random
capitals / marks from CHAPTER_FORMAT.
"""

from __future__ import annotations

import json
import pathlib
import re
import textwrap

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / "src/data/practiceWords.ts"
WORDS_FILE = ROOT / "scripts/google-10000.txt"

CHAPTERS = [
    ("Ch 1 · First steps", "Easiest stems. All lowercase — no punctuation yet."),
    ("Ch 2 · Steady hands", "Still easy common patterns. Keep lowercase; no marks."),
    ("Ch 3 · Common flow", "Familiar vocabulary. Still plain lowercase."),
    ("Ch 4 · Rising reach", "Slightly harder reaches. Occasional random capitals begin."),
    ("Ch 5 · Mixed case", "Medium stems. Capitals appear at random — not every word."),
    ("Ch 6 · First marks", "Harder patterns. Light punctuation starts mixing in."),
    ("Ch 7 · Marked pace", "Tougher clusters with more punctuation and mixed case."),
    ("Ch 8 · Exam density", "Dense professional patterns. Capitals and marks often."),
    ("Ch 9 · Cluster pressure", "Advanced same-hand / reach clusters under heavy formatting."),
    ("Ch 10 · Mastery", "Hardest stems in the bank. Capitals and marks appear often."),
]

LEVEL_NAMES = ["Warm-up", "Build", "Stretch"]

TIPS = [
    [
        "Easiest stems — settle on the home row. All lowercase, no marks.",
        "Same easy band, new unique words — stay accurate.",
        "Finish the easiest chapter — still plain lowercase.",
    ],
    [
        "Common easy patterns — keep both hands sharing the work.",
        "More unique easy stems — rhythm over rush.",
        "Close chapter 2 still without punctuation.",
    ],
    [
        "Familiar everyday vocabulary.",
        "More common stems at this difficulty.",
        "Last plain-lowercase chapter before capitals appear.",
    ],
    [
        "Slightly harder reaches — random capitals may appear.",
        "Build speed on this band with occasional capitals.",
        "Stretch: same difficulty, still light capital chance.",
    ],
    [
        "Medium stems with mixed case at random.",
        "Capitals are random — do not expect a fixed pattern.",
        "Stretch the mixed-case band before marks arrive.",
    ],
    [
        "Harder patterns — light punctuation starts here.",
        "Capitals and a few marks, randomly placed.",
        "Stretch: denser chance of a trailing mark.",
    ],
    [
        "Tougher clusters with regular marks.",
        "Mixed case plus commas, periods, and questions.",
        "Stretch this marked band before exam density.",
    ],
    [
        "Exam-dense stems — capitals and marks often.",
        "Type whatever case and mark appears — no pattern.",
        "Stretch: denser punctuation on hard stems.",
    ],
    [
        "Advanced clusters under heavy random formatting.",
        "Expect frequent capitals and trailing marks.",
        "Stretch the hardest-but-one band.",
    ],
    [
        "Mastery warm-up on the hardest stems.",
        "Build: frequent random capitals and punctuation.",
        "Curriculum peak — densest random formatting.",
    ],
]

LONG_EXTRA = """
antidisestablishmentarianism compartmentalization counterrevolutionary
electroencephalogram immunoelectrophoresis interdenominational
microminiaturization neurophysiologically overintellectualize
psychopharmacological radioimmunoassay spectrophotometric thermoelectricity
uncharacteristically videoconferencing incomprehensibility
jurisprudentialism mispronunciations ophthalmological superconductivity
ultracentrifuge viscoelasticity xeroradiography biogeographically
circumnavigational conceptualizations contemporaneously decontaminations
discontinuations disenfranchisement disorganizations diversifications
electrifications environmentalism experimentations excommunications
extraterrestrials identifiabilities incompatibilities inconsequentiality
indemnifications indiscriminately industrializations institutionalization
interdisciplinary intergovernmental interrogational interventionism
invulnerabilities irreconcilable irresponsibilities liberalizations
misinterpretations nationalizations naturalizations notwithstanding
particularization personifications philanthropists photosynthetic
predispositions privatizations procrastinations professionalization
proportionalities quantifications rationalizations reconstitutions
reconstructions rehabilitations reorganizations representations
""".split()

LEFT = set("qwertasdfgzxcvb")
HARD = set("zqjxkvbpy")
REACH = set("qazplm")  # outer pinky / far reaches
TARGET = 230
LEVELS = 3


def typing_difficulty(w: str, freq_idx: int) -> float:
    """Higher = harder to type. Frequency is a mild tie-breaker only."""
    s = 0.0
    s += max(0, len(w) - 3) * 2.8
    s += min(freq_idx, 9000) / 120.0  # uncommonness, capped
    for c in w:
        if c in HARD:
            s += 3.2
        if c in REACH:
            s += 1.6
    for i in range(len(w) - 1):
        a, b = w[i], w[i + 1]
        if (a in LEFT) == (b in LEFT):
            s += 1.35  # same-hand digraph
        if a == b:
            s += 0.9
        # adjacent finger stretch on top row
        if a in "qwertyuiop" and b in "qwertyuiop" and abs(ord(a) - ord(b)) >= 3:
            s += 0.45
    # consonant clusters
    vowels = set("aeiou")
    run = 0
    for c in w:
        if c not in vowels:
            run += 1
            if run >= 3:
                s += 0.7
        else:
            run = 0
    return s


def load_ranked() -> list[str]:
    raw = WORDS_FILE.read_text(encoding="utf-8").splitlines()
    seen: set[str] = set()
    scored: list[tuple[float, str]] = []
    for i, w in enumerate(raw):
        w = re.sub(r"[^a-z]", "", w.strip().lower())
        # Skip acronym-like stems with no vowels (edt, cms, pdf…).
        if len(w) < 3 or w in seen or not any(c in "aeiou" for c in w):
            continue
        seen.add(w)
        scored.append((typing_difficulty(w, i), w))
    for j, w in enumerate(LONG_EXTRA):
        w = re.sub(r"[^a-z]", "", w.strip().lower())
        if len(w) < 3 or w in seen or not any(c in "aeiou" for c in w):
            continue
        seen.add(w)
        scored.append((typing_difficulty(w, 9500 + j), w))
    scored.sort(key=lambda t: t[0])
    return [w for _, w in scored]


def split_levels(words: list[str]) -> list[list[str]]:
    """Within a chapter, L1 = easiest third, L3 = hardest third."""
    n = len(words)
    q, r = divmod(n, LEVELS)
    slices: list[list[str]] = []
    idx = 0
    for li in range(LEVELS):
        take = q + (1 if li < r else 0)
        slices.append(words[idx : idx + take])
        idx += take
    return slices


def main() -> None:
    pool = load_ranked()
    n_ch = len(CHAPTERS)
    if len(pool) < TARGET * n_ch:
        raise SystemExit(f"Need {TARGET * n_ch} words, have {len(pool)}")

    # Pull each chapter from a different decile of the full ranked list so
    # Ch 10 is clearly harder than Ch 1 (not a flat mid-list plateau).
    chapters = []
    counts = []
    used: set[str] = set()
    for i, (title, blurb) in enumerate(CHAPTERS, start=1):
        start = (i - 1) * (len(pool) // n_ch)
        take: list[str] = []
        j = start
        while len(take) < TARGET and j < len(pool):
            w = pool[j]
            j += 1
            if w in used:
                continue
            used.add(w)
            take.append(w)
        if len(take) < TARGET:
            for w in reversed(pool):
                if w in used:
                    continue
                used.add(w)
                take.append(w)
                if len(take) >= TARGET:
                    break
        if len(take) < TARGET:
            raise SystemExit(f"Chapter {i} only {len(take)} words")
        take = take[:TARGET]
        take.sort(key=lambda w: typing_difficulty(w, 0))
        slices = split_levels(take)
        levels = []
        for li, sl in enumerate(slices):
            levels.append(
                {
                    "id": li + 1,
                    "title": f"L{li + 1} · {LEVEL_NAMES[li]}",
                    "tip": TIPS[i - 1][li],
                    "words": sl,
                }
            )
        chapters.append({"id": i, "title": title, "blurb": blurb, "levels": levels})
        diffs = [typing_difficulty(w, 0) for w in take]
        avg_diff = round(sum(diffs) / len(diffs), 2)
        avg_len = round(sum(len(w) for w in take) / len(take), 1)
        counts.append((i, len(take), [len(s) for s in slices], avg_len, avg_diff, take[0], take[-1]))

    all_norm = [
        re.sub(r"[^a-z]", "", w.lower())
        for ch in chapters
        for lv in ch["levels"]
        for w in lv["words"]
    ]
    if len(all_norm) != len(set(all_norm)):
        from collections import Counter

        dups = [w for w, c in Counter(all_norm).items() if c > 1]
        raise SystemExit(f"Duplicate stems: {dups[:20]}")

    parts = [
        "/**",
        " * Unique Practice word banks. Generated by scripts/gen-practice-words.py",
        " * 10 chapters × 3 levels by typing difficulty (reach, same-hand, uncommon),",
        " * not length bands. Stems are lowercase; capitals/punctuation at fill time.",
        " */",
        "",
        "export type PracticeLevel = {",
        "  id: number",
        "  title: string",
        "  tip: string",
        "  words: string[]",
        "}",
        "",
        "export type PracticeChapter = {",
        "  id: number",
        "  title: string",
        "  blurb: string",
        "  levels: PracticeLevel[]",
        "}",
        "",
        "/** Per-chapter formatting intensity used by fillText (0 = plain). */",
        "export type ChapterFormat = {",
        "  /** Chance each word starts with a capital (0–1). */",
        "  capitalChance: number",
        "  /** Chance each word gets a trailing mark (0–1). */",
        "  punctChance: number",
        "}",
        "",
        "export const CHAPTER_FORMAT: Record<number, ChapterFormat> = {",
        "  1: { capitalChance: 0, punctChance: 0 },",
        "  2: { capitalChance: 0, punctChance: 0 },",
        "  3: { capitalChance: 0, punctChance: 0 },",
        "  4: { capitalChance: 0.18, punctChance: 0 },",
        "  5: { capitalChance: 0.32, punctChance: 0 },",
        "  6: { capitalChance: 0.35, punctChance: 0.12 },",
        "  7: { capitalChance: 0.42, punctChance: 0.22 },",
        "  8: { capitalChance: 0.5, punctChance: 0.32 },",
        "  9: { capitalChance: 0.58, punctChance: 0.42 },",
        "  10: { capitalChance: 0.65, punctChance: 0.55 },",
        "}",
        "",
        "export const PRACTICE_CHAPTERS: PracticeChapter[] = [",
    ]
    for ch in chapters:
        parts.append("  {")
        parts.append(f"    id: {ch['id']},")
        parts.append(f"    title: {json.dumps(ch['title'])},")
        parts.append(f"    blurb: {json.dumps(ch['blurb'])},")
        parts.append("    levels: [")
        for lv in ch["levels"]:
            parts.append("      {")
            parts.append(f"        id: {lv['id']},")
            parts.append(f"        title: {json.dumps(lv['title'])},")
            parts.append(f"        tip: {json.dumps(lv['tip'])},")
            words_js = ", ".join(json.dumps(w) for w in lv["words"])
            wrapped = textwrap.wrap(
                words_js, width=96, break_long_words=False, break_on_hyphens=False
            )
            parts.append("        words: [")
            for line in wrapped:
                parts.append(f"          {line}")
            parts.append("        ],")
            parts.append("      },")
        parts.append("    ],")
        parts.append("  },")
    parts.append("]")
    parts.append("")
    parts.append(
        """
export function getChapter(id: number): PracticeChapter {
  return PRACTICE_CHAPTERS.find((c) => c.id === id) ?? PRACTICE_CHAPTERS[0]
}

export function getLevel(chapterId: number, levelId: number): PracticeLevel {
  const chapter = getChapter(chapterId)
  return chapter.levels.find((l) => l.id === levelId) ?? chapter.levels[0]
}

export function getChapterFormat(chapterId: number): ChapterFormat {
  return CHAPTER_FORMAT[chapterId] ?? CHAPTER_FORMAT[1]
}

/** Suggested practice minutes grows mildly with chapter difficulty. */
export function suggestedPracticeMinutes(chapterId: number): number {
  return Math.min(15, Math.max(1, Math.ceil(chapterId / 2) + 1))
}
""".strip()
    )
    OUT.write_text("\n".join(parts) + "\n", encoding="utf-8")
    for i, n, sizes, avg_len, avg_diff, first, last in counts:
        print(
            f"Ch {i}: {n} unique  levels={sizes}  avgLen={avg_len}  avgDiff={avg_diff}  {first}…{last}"
        )
    print("wrote", OUT)


if __name__ == "__main__":
    main()
