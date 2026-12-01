#!/usr/bin/env python3
"""Build unique Practice chapter word banks (200–250 per chapter, L1–L5)."""

from __future__ import annotations

import json
import pathlib
import re
import textwrap

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / "src/data/practiceWords.ts"
WORDS_FILE = ROOT / "scripts/google-10000.txt"

TITLES = [
    ("Ch 1 · First steps", "Short everyday words. Peak adds simple capitals and punctuation."),
    ("Ch 2 · Everyday objects", "Familiar four-letter words. Peak adds polite phrases."),
    ("Ch 3 · Places & people", "Five-letter school, place and people words. Peak brings punctuation."),
    ("Ch 4 · Action words", "Six-letter verbs and nouns. Peak capitalizes them."),
    ("Ch 5 · Longer forms", "Seven-letter class words. Peak mixes emphasis punctuation."),
    ("Ch 6 · Multi-syllable", "Eight-letter multi-syllable words. Peak punctuates them."),
    ("Ch 7 · Academic", "Nine-letter academic vocabulary. Peak asks hard question forms."),
    ("Ch 8 · Professional", "Ten-letter professional terms. Peak is dense punctuation."),
    ("Ch 9 · Advanced clusters", "Eleven and twelve letter formal words. Peak is exam-hard punctuation."),
    ("Ch 10 · Mastery", "Longest words in the path. Peak is the curriculum maximum."),
]

TIPS = [
    [
        "Short three-letter words — settle on the home row.",
        "Same short-word difficulty, new unique words — keep both hands sharing the work.",
        "More unique three-letter words — stay accurate before speeding up.",
        "Still this chapter's length — prepare for capitals next.",
        "Capitals and light punctuation on unused short words — end of chapter peak.",
    ],
    [
        "Common four-letter object and action words.",
        "Same length band — rooms, tools, outdoor words.",
        "Everyday four-letter nouns — rhythm over rush.",
        "More unique four-letter words — finish cleanly.",
        "Polite four-letter phrases with punctuation — chapter peak.",
    ],
    [
        "Five-letter places and people words.",
        "School and civic five-letter vocabulary.",
        "Direction and community words at this length.",
        "More unique five-letter words — stretch reaches.",
        "Capitals with marks — peak difficulty, same word length.",
    ],
    [
        "Six-letter action verbs and nouns.",
        "Quality and respect words at this length.",
        "More unique six-letter verbs.",
        "Analyze and confirm — mental stretch at this length.",
        "Capitalized six-letter words with marks — peak.",
    ],
    [
        "Seven-letter foundations.",
        "Language and strength words.",
        "Absolute and brilliant class vocabulary.",
        "Essential unique seven-letter words.",
        "Emphatic capitals — chapter peak.",
    ],
    [
        "Eight-letter multi-syllable words.",
        "Technique and signature words.",
        "Architecture-length vocabulary.",
        "Dictionary-level stretch, same difficulty.",
        "Punctuated eight-letter words — peak.",
    ],
    [
        "Nine-letter academic starters.",
        "Responsibility-length words.",
        "Sophisticated nine-letter forms.",
        "Demonstration stretch.",
        "Academic peak with punctuation.",
    ],
    [
        "Ten-letter professional vocabulary.",
        "Pharmaceutical-length stretch.",
        "Simultaneously-class words.",
        "Environmental ten-letter terms.",
        "Dense punctuated peak.",
    ],
    [
        "Eleven and twelve letter cluster words.",
        "Neurotransmitter-length territory.",
        "Transcontinental stretch.",
        "Telecommunications-class length.",
        "Exam-hard punctuated peak.",
    ],
    [
        "Mastery warm-up giants (13+ letters).",
        "Immunoelectrophoresis class.",
        "Psychopharmacological stretch.",
        "Incomprehensibility territory.",
        "Maximum difficulty — curriculum peak.",
    ],
]

MARKS = [".", ",", "!", "?", ";", ":"]

# Extra 13+ letter words so Chapter 10 still reaches 200 unique stems.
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
republicanism respectabilities responsibilities revolutionaries
specializations standardizations subordinations supplementations
transfigurations transplantations uncharacteristic unconstitutional
underestimations unintelligible accountabilities authentications
authorizations bureaucratically characterizations commemorations
commercializations communications concentrations conceptualizations
configurations congratulations congressional consecutively
considerations consolidations constitutions consultations
contemporarily continuations contradictions contributions
controversial correspondences corroborations crystallizations
decompositions deforestations degenerations demonstrations
denominations departmentally depreciations designations
deteriorations determinations differentiations disagreements
disappointments disciplinarily discontinuities discriminations
disintegrations displacements distinguished documentations
ecclesiastical economically educationally electronically
elementarily emancipations embarrassments encyclopedias
entertainments enthusiastically entrepreneurs environments
epidemiologies equalizations establishments evolutionarily
exaggerations examinations exceptionally exclusively
expeditions experimentally explanations exponentially
extraordinarily facilitations fascinatingly fermentations
fertilizations figuratively fluctuations foundationally
fragmentations functionally fundamentally generalizations
geographically globalizations governmentally gratification
gravitational historically humanitarian identifications
ideologically illustrations immigrations implementations
implications impossibilities inconveniences independently
indications individually industrialization influentially
informations infrastructures ingredients inheritances
initiatives inspections inspirations installations
instinctively institutions instructions instrumentally
insufficient insulations integrations intellectually
intelligences intentionally interactions interchanges
interestingly interferences intermediate internationally
interpretations interruptions interventions introductions
investigations investments invincibility invitations
involvements irrationality irrespective irresponsible
justifications laboratories legislations liabilities
liberalizations localizations locomotives magnificently
maintenances managements manifestations manufactures
mathematics measurements mechanically medications
memberships metropolitan millennium ministerial miraculously
missionaries modernizations modifications monumentally
mysteriously nationalities navigations necessarily
neighborhoods nominations noticeably objections
obligations observations occupations occurrences
operational opportunities oppositions orchestras
organizations outstanding participants particularly
partnerships passengers perceptions performances
permanently permissions personalities perspectives
phenomenally philosophies photographers politicians
populations possessions potentially practically
preferences preparations prescriptions presentations
presidential preventions principally procedures
productions professions professors programmings
progressively prohibitions projections prominently
pronunciations propositions prosperities protections
psychologists publications qualifications quantitatively
questionnaires realistically realizations recognitions
recreations refrigerators registrations regulations
relationships relatively relaxations remarkably
replacements representatives reproductions reputations
requirements researchers resemblances residences
resistances resolutions respectively restaurants
restorations restrictions retirements revelations
revolutionaries satisfactions scientifically secretaries
securities selections sensational separately sequences
settlements significantly similarities specialists
speculations statistically subsequently substantially
substitutes successfully sufficient suggestions
supervisions supermarkets surroundings survivals
suspiciously symbolically sympathetically systematically
technicians technologies telephones televisions
temperatures temporarily tendencies territories
testimonies theoretically tournaments traditionally
transactions transformations translations transparently
transportations tremendously typically ultimately
underground unfortunately universities unprecedented
autobiographical biodegradability counterproductive disproportionate
electromagnetism photosynthesize intercontinental jurisprudentially
knowledgeability lithographically miscommunication neurotransmitter
overcompensation psychotherapeutic quintessentially radiotelegraphy
straightforwardly transcontinental underdevelopment extracurricular
characterization disestablishment electrocardiogram indistinguishable
telecommunications multidimensional paleontological spectroscopically
ultrasonography superimposition counterclockwise circumnavigation
conceptualization contemporaneous decentralization decontamination
differentiation discontinuation disorganization dissatisfaction
diversification electrification experimentation excommunication
extraterrestrial generalization identifiability implementation
incompatibility inconsequential indemnification industrialization
infrastructural intellectually interpretation interrogation
invulnerability irresponsibility manifestation metamorphosis
microorganism misinterpretation modernization multiplication
nationalization naturalization organizational overpopulation
personification philanthropist precipitation predisposition
privatization procrastination professionalization proportionality
qualification quantification rationalization reconciliation
reconstitution reconstruction reforestation rehabilitation
reorganization representation socialization specialization
standardization subordination supplementation systematically
technological theoretically transfiguration transformation
transplantation transportation unconstitutionally underestimation
unemployment urbanization visualization vulnerability
accountability administration ambassadorial authentication
authorization biodiversity bureaucratic civilization
collaboration commemoration commercialization communication
compensation comprehension computational concentration
condensation configuration confirmation confrontation
conservation consideration consolidation constitution
construction consultation contemporary continuation
contradiction contribution conversation coordination
corporation correspondence corroboration cosmopolitan
crystallization declaration decomposition deforestation
degeneration demonstration denomination depreciation
description designation destination deterioration
determination development disagreement disappointment
disapproval disciplinary discontinuity discrimination
disintegration displacement distinguished distribution
documentation ecclesiastical ecological educational
effectiveness electrician electronically elementary
elimination emancipation embarrassment empirically
encouragement encyclopedia endorsement engineering
entertainment enthusiastic entrepreneur environment
epidemiology equalization equilibrium establishment
evaluation evolutionary exaggeration examination
exceptionally exclusively exhibition expedition
experimental explanation exploration exponentially
expression extraordinary facilitation fascinating
federation fermentation fertilization figuratively
fluctuation foundational fragmentation functionally
fundamentally geographically globalization governmental
gradually gratification gravitational headquarters
historically humanitarian identification ideological
illustration imagination immediately immigration
implication importantly impossibility impression
improvement incidentally inconvenience independence
independently individually inevitably infection
inflation influential information infrastructure
ingredient inhabitant inheritance initially
initiative innovation inquiry inspection inspiration
installation instinctively institution instruction
instrumental insufficient insulation integration
intellectual intelligence intentionally interaction
interchange interesting interference intermediate
international interruption intervention introduction
invaluable invention investigation investment
invitation involvement journalist justification
kindergarten laboratory legislation liability
liberation literature localization locomotive
magnificent maintenance management manifestation
manufacture measurement mechanical medication
membership metropolitan ministerial miraculous
missionary monumental mysterious nationality
naturally navigation neighborhood nomination
noticeable objection obligation observation
occupation occurrence officially operation
opportunity opposition orchestra organization
originally outstanding paragraph participant
partnership passenger perception performance
permanent permission personality perspective
phenomenon philosophy photographer physically
politician population possession potentially
preference preparation prescription presentation
presidential prevention principally procedure
production profession professor programming
progressive prohibition projection prominently
pronunciation proposition prosperity protection
psychologist publication quantitative questionnaire
realistically realization recognition recreation
reduction refrigerator registration regulation
relationship relatively relaxation remarkable
replacement representative reproduction reputation
requirement researcher resemblance residence
resistance resolution respectively restaurant
restoration restriction retirement revelation
revolutionary satisfaction scientifically secretary
security selection sensation separately sequence
settlement significant similarity situation
something sometimes somewhere specialist speculation
statement statistically subsequent substantial
substitute successful sufficient suggestion
supervision supermarket surrounding survival
suspicious swimming symbolic sympathetic
systematic technician technology telephone
television temperature temporary tendency
territory testimony therefore thousand
throughout tournament traditional transaction
transfer translation transparent tremendous
typically ultimately unfortunate university
unusual vacuum variation vegetable vehicle
ventilation verification vicinity violence
virtually visible vocabulary voluntary
warehouse watermelon whenever wherever
widespread wonderful yesterday
electrocardiographic spectrophotometrically
counterrevolutionaries interdenominationalism
psychopharmacologically neurophysiologic
microminiaturizations radioimmunoassays
thermoelectricities videoconferencings
ophthalmologicals jurisprudentialisms
superconductivities ultracentrifuges
viscoelasticities xeroradiographies
""".split()

BANDS = [
    (3, 3),
    (4, 4),
    (5, 5),
    (6, 6),
    (7, 7),
    (8, 8),
    (9, 9),
    (10, 10),
    (11, 12),
    (13, 40),
]

TARGET = 230


def load_words() -> list[str]:
    raw = WORDS_FILE.read_text(encoding="utf-8").splitlines()
    seen: set[str] = set()
    out: list[str] = []
    for w in raw + LONG_EXTRA:
        w = re.sub(r"[^a-z]", "", w.strip().lower())
        if len(w) < 3 or w in seen:
            continue
        seen.add(w)
        out.append(w)
    return out


def wrap_peak(words: list[str]) -> list[str]:
    return [w[:1].upper() + w[1:] + MARKS[i % len(MARKS)] for i, w in enumerate(words)]


def split_levels(words: list[str]) -> list[list[str]]:
    n = len(words)
    peak_n = max(40, n // 5)
    base = words[: n - peak_n]
    peak = words[n - peak_n :]
    q, r = divmod(len(base), 4)
    slices = []
    idx = 0
    for li in range(4):
        take = q + (1 if li < r else 0)
        slices.append(base[idx : idx + take])
        idx += take
    slices.append(wrap_peak(peak))
    return slices


def main() -> None:
    pool = load_words()
    by_len: dict[int, list[str]] = {}
    for w in pool:
        by_len.setdefault(len(w), []).append(w)

    used: set[str] = set()
    chapters = []
    counts = []
    for i, (lo, hi) in enumerate(BANDS, start=1):
        bucket: list[str] = []
        for L in range(lo, hi + 1):
            for w in by_len.get(L, []):
                if w not in used:
                    bucket.append(w)
        if len(bucket) < 200:
            # pull unused longer words if the band is thin
            for L in range(hi + 1, 41):
                for w in by_len.get(L, []):
                    if w not in used:
                        bucket.append(w)
                    if len(bucket) >= TARGET:
                        break
                if len(bucket) >= TARGET:
                    break
        if len(bucket) < 200:
            raise SystemExit(f"Chapter {i} only {len(bucket)} words in band {lo}-{hi}")
        take = bucket[: min(250, max(TARGET, 200))]
        for w in take:
            used.add(w)
        slices = split_levels(take)
        title, blurb = TITLES[i - 1]
        levels = []
        names = ["Warm-up", "Build", "Stretch", "Pressure", "Peak"]
        for li, sl in enumerate(slices):
            levels.append(
                {
                    "id": li + 1,
                    "title": f"L{li + 1} · {names[li]}",
                    "tip": TIPS[i - 1][li],
                    "words": sl,
                }
            )
        chapters.append({"id": i, "title": title, "blurb": blurb, "levels": levels})
        counts.append((i, len(take), [len(s) for s in slices], lo, hi))

    all_norm = []
    for ch in chapters:
        for lv in ch["levels"]:
            for w in lv["words"]:
                all_norm.append(re.sub(r"[^a-z]", "", w.lower()))
    if len(all_norm) != len(set(all_norm)):
        from collections import Counter

        dups = [w for w, c in Counter(all_norm).items() if c > 1]
        raise SystemExit(f"Duplicate stems: {dups[:20]}")

    parts = [
        "/**",
        " * Unique Practice word banks. Generated by scripts/gen-practice-words.py",
        " * 10 chapters × 5 levels, 200–250 unique stems per chapter, no repeats.",
        " * L1–L5 of a chapter stay in the same length / difficulty band.",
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

/** Suggested practice minutes grows mildly with chapter difficulty. */
export function suggestedPracticeMinutes(chapterId: number): number {
  return Math.min(15, Math.max(1, Math.ceil(chapterId / 2) + 1))
}
""".strip()
    )
    OUT.write_text("\n".join(parts) + "\n", encoding="utf-8")
    for i, n, sizes, lo, hi in counts:
        print(f"Ch {i}: {n} unique  band={lo}-{hi}  levels={sizes}")
    print("wrote", OUT)


if __name__ == "__main__":
    main()
