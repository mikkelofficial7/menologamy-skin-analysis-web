"""Structured encoding of `kb.pdf` ("Skincare Ingredients Knowledge Base –
v2") as real codebase knowledge, so the three decision points that used to
guess — the scan+quiz -> product recommendation, the AM/PM routine builder,
and the AI advisor chatbot — can reason from the same documented facts
instead of ad-hoc heuristics.

Everything here is transcribed from kb.pdf; nothing is invented. The page
the fact comes from is cited inline so it stays auditable against the source.

Consumers:
  * app/dictionaries.py          — concern/goal/scan -> ingredient mapping
                                    (recommendation decision), KB section 9.
  * app/routers/match_routine.py — AM/PM placement + combination-conflict
                                    avoidance (routine), KB sections 5-8.
  * app/entities.py              — INGREDIENT_FACTS chatbot replies, KB
                                    sections 2-4 + 11 (grounded, Indonesian).

The ai-advisor service (services/ai-advisor) is a separate Python package and
cannot import this module; its Gemma SYSTEM_PROMPT embeds an equivalent
compact summary of the KB's chatbot rules (kb.pdf section 1) directly.
"""

from dataclasses import dataclass, field
from typing import Literal, Optional

# --- Time of day (kb.pdf section 8, "Morning or night? Ingredient by
# ingredient", p.46) + order of application (section 7, p.44) ----------------

TimeOfDay = Literal["AM", "PM", "AM/PM"]

# Keyed by the lowercase ingredient vocabulary that actually appears in the
# product catalog's `ingredients` text (the same vocabulary CONCERN_KEYWORDS /
# GOAL_KEYWORDS / scan_metric_keywords use), so a chosen routine ingredient
# can be looked up directly. Values are kb.pdf's "Best time" column.
TIME_OF_DAY: dict[str, TimeOfDay] = {
    # Retinoids — PM only: "vitamin A is broken down by sunlight and some
    # forms increase sun sensitivity" (p.46). Bakuchiol is the exception
    # (plant-based, AM/PM, p.17).
    "retinol": "PM",
    "retinal": "PM",
    "tretinoin": "PM",
    "retinyl": "PM",
    "adapalene": "PM",
    "tazarotene": "PM",
    "trifarotene": "PM",
    "bakuchiol": "AM/PM",
    # Exfoliating acids — PM preferred (increase sun sensitivity, p.46).
    "salicylic acid": "PM",
    "glycolic acid": "PM",
    "lactic acid": "PM",
    "mandelic acid": "PM",
    "aha": "PM",
    "bha": "PM",
    # PHAs — gentle, AM or PM (p.11).
    "pha": "AM/PM",
    "gluconolactone": "AM/PM",
    # Vitamin C (pure) — AM preferred: "antioxidant protection against UV and
    # pollution during the day; boosts sunscreen" (p.46).
    "vitamin c": "AM",
    "ascorbic acid": "AM",
    # Brighteners / anti-pigment — AM and/or PM with daily sunscreen (p.46).
    "niacinamide": "AM/PM",
    "azelaic acid": "AM/PM",
    "tranexamic acid": "AM/PM",
    "alpha arbutin": "AM/PM",
    "kojic acid": "AM/PM",
    # Benzoyl peroxide — AM or PM; AM if a retinoid/vitamin C is used at night
    # (it oxidizes them), p.46.
    "benzoyl peroxide": "AM/PM",
    # Anti-acne supporting actives.
    "tea tree": "AM/PM",
    "sulfur": "AM/PM",
    "zinc": "AM/PM",
    # Signal / repair — gentle, AM and/or PM (p.16).
    "peptide": "AM/PM",
    "collagen": "AM/PM",
    # Supporting ingredients — low-risk, any time (section 4, p.30-31).
    "hyaluronic acid": "AM/PM",
    "glycerin": "AM/PM",
    "ceramide": "AM/PM",
    "squalane": "AM/PM",
    "panthenol": "AM/PM",
    "centella": "AM/PM",
    "cica": "AM/PM",
    "allantoin": "AM/PM",
    "aloe": "AM/PM",
    "clay": "PM",
    "witch hazel": "AM/PM",
    # Sunscreen — AM, always the last step (section 7, p.44).
    "sunscreen": "AM",
}


def time_of_day(ingredient: str) -> TimeOfDay:
    """kb.pdf's recommended time of day for an ingredient keyword, defaulting
    to AM/PM (the safe, low-risk supporting-ingredient default) for anything
    not explicitly time-restricted in the KB."""
    return TIME_OF_DAY.get(ingredient.lower().strip(), "AM/PM")


def usable_in(ingredient: str, slot: Literal["AM", "PM"]) -> bool:
    """True if kb.pdf allows this ingredient in the given slot. A PM-only
    active (retinoid, exfoliating acid) must never be placed in the AM
    serum; an AM-preferred antioxidant (pure vitamin C) is still allowed at
    night but preferred in the morning, so both slots accept 'AM/PM' and the
    AM slot additionally accepts 'AM'."""
    tod = time_of_day(ingredient)
    if tod == "AM/PM":
        return True
    return tod == slot


# --- Combination grid (kb.pdf section 6, "Full Combination Grid – Can I Use
# X With Y?", p.36) ----------------------------------------------------------

# Verdict codes, verbatim from the grid key (p.36):
#   G GOOD     — can be used together in the same routine.
#   S SPLIT    — same day, different times (one AM, one PM).
#   A ALTERNATE— different days/nights, not the same routine.
#   C CAUTION  — possible for tolerant skin / in a ready-made combo product;
#                start separated and watch for irritation.
#   X AVOID    — do not use together.
Verdict = Literal["G", "S", "A", "C", "X"]

VERDICT_LABEL: dict[Verdict, str] = {
    "G": "GOOD",
    "S": "SPLIT",
    "A": "ALTERNATE",
    "C": "CAUTION",
    "X": "AVOID",
}

# Plain-language (Bahasa Indonesia) explanation per verdict for the chatbot's
# "bisa pakai X sama Y?" answers — the AI Advisor always replies in Indonesian
# (see services/ai-advisor SYSTEM_PROMPT and app/entities.py).
VERDICT_NOTE_ID: dict[Verdict, str] = {
    "G": "Aman dipakai bareng dalam satu rutinitas. Aplikasikan dari tekstur paling encer dulu.",
    "S": "Pisah waktu — satu di pagi hari, satu di malam hari.",
    "A": "Pakai di hari/malam berbeda, jangan dalam satu rutinitas yang sama.",
    "C": "Bisa dipakai bersama untuk kulit yang sudah toleran, tapi mulai terpisah dulu dan perhatikan iritasi.",
    "X": "Sebaiknya tidak dipakai bersamaan.",
}

# Ingredient class codes, same order as the grid's rows/columns (p.36-37).
GridClass = Literal[
    "RET", "RX", "ADA", "AHA", "BHA", "PHA", "VC", "VCD", "NIA", "AZA",
    "BPO", "SUL", "BRT", "HQ", "CYS", "CU", "PEP", "SPI",
]

_GRID_ORDER: list[GridClass] = [
    "RET", "RX", "ADA", "AHA", "BHA", "PHA", "VC", "VCD", "NIA", "AZA",
    "BPO", "SUL", "BRT", "HQ", "CYS", "CU", "PEP", "SPI",
]

# The grid itself, transcribed row-by-row from kb.pdf p.36 (· = same
# ingredient, stored as "G"). Symmetric by construction.
_GRID_ROWS: dict[GridClass, str] = {
    "RET": ".XXAACSGGGSAGCAAGA",
    "RX":  "X.XAACSGGGSAGCAAGA",
    "ADA": "XX.AACSGGGGAGCAAGA",
    "AHA": "AAA.CCSGGCACGCAAGA",
    "BHA": "AAAC.CSGGCCCGCAAGA",
    "PHA": "CCCCC.CGGGCGGGCCGC",
    "VC":  "SSSSSC.GGGXCGGCSGC",
    "VCD": "GGGGGGG.GGCGGGGCGG",
    "NIA": "GGGGGGGG.GGGGGGGGG",
    "AZA": "GGGCCGGGG.CCGGCGGC",
    "BPO": "SSGACCXCGC.CGXACGA",
    "SUL": "AAACCGCGGCC.GGCGGA",
    "BRT": "GGGGGGGGGGGG.GCGGC",
    "HQ":  "CCCCCGGGGGXGG.CGGX",
    "CYS": "AAAAACCGGCACCC.GGX",
    "CU":  "AAAAACSCGGCGGGG.GC",
    "PEP": "GGGGGGGGGGGGGGGG.G",
    "SPI": "AAAAACCGGCAACXXCG.",
}

# class -> {class -> verdict}
COMBINATION_GRID: dict[GridClass, dict[GridClass, Verdict]] = {
    row: {
        _GRID_ORDER[i]: ("G" if ch == "." else ch)  # type: ignore[misc]
        for i, ch in enumerate(cells)
    }
    for row, cells in _GRID_ROWS.items()
}

# Ingredient keyword -> grid class. Keyed by the catalog ingredient vocabulary
# (p.37 "Grid key – what each abbreviation includes").
INGREDIENT_CLASS: dict[str, GridClass] = {
    # OTC retinoids
    "retinol": "RET", "retinal": "RET", "retinyl": "RET", "hpr": "RET", "bakuchiol": "RET",
    # Rx retinoids
    "tretinoin": "RX", "tazarotene": "RX", "trifarotene": "RX",
    # Adapalene (its own column)
    "adapalene": "ADA",
    # AHAs
    "glycolic acid": "AHA", "lactic acid": "AHA", "mandelic acid": "AHA",
    "citric acid": "AHA", "malic acid": "AHA", "aha": "AHA",
    # BHA
    "salicylic acid": "BHA", "lha": "BHA", "bha": "BHA",
    # PHA
    "pha": "PHA", "gluconolactone": "PHA", "lactobionic acid": "PHA",
    # Vitamin C (pure)
    "vitamin c": "VC", "ascorbic acid": "VC",
    # Vitamin C derivatives
    "sodium ascorbyl phosphate": "VCD", "magnesium ascorbyl phosphate": "VCD",
    "ascorbyl glucoside": "VCD", "ethyl ascorbic acid": "VCD",
    # Niacinamide
    "niacinamide": "NIA",
    # Azelaic acid
    "azelaic acid": "AZA",
    # Benzoyl peroxide
    "benzoyl peroxide": "BPO",
    # Sulfur / resorcinol
    "sulfur": "SUL", "resorcinol": "SUL",
    # Gentle brighteners
    "tranexamic acid": "BRT", "alpha arbutin": "BRT", "kojic acid": "BRT",
    "thiamidol": "BRT", "licorice": "BRT", "glutathione": "BRT",
    # Hydroquinone (Rx)
    "hydroquinone": "HQ",
    # Cysteamine
    "cysteamine": "CYS",
    # Copper peptides
    "copper peptide": "CU", "copper tripeptide": "CU",
    # Peptides & repair
    "peptide": "PEP", "collagen": "PEP", "growth factor": "PEP", "pdrn": "PEP",
    # Spicules
    "spicule": "SPI",
}


def ingredient_class(ingredient: str) -> Optional[GridClass]:
    return INGREDIENT_CLASS.get(ingredient.lower().strip())


def combination_verdict(a: str, b: str) -> Optional[Verdict]:
    """kb.pdf section-6 verdict for mixing two ingredient keywords, or None
    if either isn't a graded active (supporting ingredients — hydrators,
    barrier lipids, sunscreen — are GOOD with everything, p.36)."""
    ca, cb = ingredient_class(a), ingredient_class(b)
    if ca is None or cb is None:
        return None
    return COMBINATION_GRID[ca][cb]


# Cue words that mark a chat message as a "can I mix X with Y?" question (the
# AI Advisor's users write Bahasa Indonesia; English cues included for the
# occasional mixed-language message).
_COMBO_CUE_WORDS = (
    "campur", "dicampur", "nyampur", "bareng", "barengan", "bersamaan",
    "kombinasi", "kombinasikan", "gabung", "digabung", "digabungkan",
    "bersama", "mix", "combine", "layer", "tumpuk",
)


def combination_reply(entities: list[str], normalized_text: str) -> Optional[str]:
    """A deterministic 'can I use X with Y?' answer straight from kb.pdf's
    combination grid (section 6), when the message names two graded actives
    AND reads like a mixing question (a cue word is present). Returns None
    otherwise so the normal ingredient/product/routine replies still run.
    Bahasa Indonesia, matching the AI Advisor's language."""
    if not any(cue in normalized_text for cue in _COMBO_CUE_WORDS):
        return None
    actives = [e for e in entities if ingredient_class(e)]
    if len(actives) < 2:
        return None
    a, b = actives[0], actives[1]
    verdict = combination_verdict(a, b)
    if verdict is None:
        return None
    return f"{a.title()} + {b.title()} — {VERDICT_LABEL[verdict]}. {VERDICT_NOTE_ID[verdict]}"


def can_share_slot(a: str, b: str) -> bool:
    """True if kb.pdf allows two actives in the SAME routine slot (same time
    of day). Only GOOD qualifies; SPLIT/ALTERNATE/CAUTION/AVOID all mean
    'not layered together right now'. Unknown/supporting ingredients default
    to True (they combine with almost anything, p.36)."""
    verdict = combination_verdict(a, b)
    return verdict is None or verdict == "G"


# --- Pregnancy & breastfeeding (kb.pdf section 7, p.45) ----------------------

# "Generally avoid" during pregnancy/breastfeeding (p.45). Used by the chatbot
# to warn; the quiz has no pregnancy field, so this does not gate matching.
PREGNANCY_AVOID: set[str] = {
    "retinol", "retinal", "retinyl", "tretinoin", "adapalene", "tazarotene",
    "trifarotene", "hpr", "hydroquinone",
}


# --- Per-ingredient reference (kb.pdf sections 2-4) --------------------------

@dataclass(frozen=True)
class Ingredient:
    """One ingredient entry, transcribed from its kb.pdf card. `fact_id` is a
    short Bahasa-Indonesia chatbot reply grounded in that card (What it does /
    How to use / Pairs well / Side effects)."""

    role: str
    best_for: str
    time_of_day: TimeOfDay
    pregnancy_safe: bool
    # Short usage line for a routine step card (how/when to use), Indonesian.
    usage_id: str
    # Standalone chatbot fact (2-3 sentences), Indonesian.
    fact_id: str
    pairs_well: tuple[str, ...] = field(default_factory=tuple)
    avoid_with: tuple[str, ...] = field(default_factory=tuple)


# Only the ingredients the catalog vocabulary actually references are encoded
# here (the ones a routine step or a chat reply can land on). Faithful to the
# source cards — strengths/rules paraphrased, not invented.
INGREDIENTS: dict[str, Ingredient] = {
    "retinol": Ingredient(
        role="Retinoid (vitamin A)",
        best_for="garis halus, tekstur tidak rata, pori tersumbat, jerawat ringan",
        time_of_day="PM",
        pregnancy_safe=False,
        usage_id="Malam saja, mulai 2-3x/minggu, selalu pakai SPF besok paginya.",
        fact_id=(
            "Retinol mempercepat regenerasi sel dan merangsang kolagen — bagus untuk tekstur, "
            "garis halus, dan jerawat ringan. Pakai malam saja, mulai 2-3x seminggu lalu "
            "tingkatkan perlahan, dan WAJIB pakai SPF di pagi harinya. Hindari dipakai bareng "
            "AHA/BHA atau benzoyl peroxide di rutinitas yang sama."
        ),
        pairs_well=("niacinamide", "ceramide", "hyaluronic acid", "peptide"),
        avoid_with=("glycolic acid", "salicylic acid", "benzoyl peroxide"),
    ),
    "retinal": Ingredient(
        role="Retinoid (vitamin A)",
        best_for="tanda penuaan, jerawat, tekstur",
        time_of_day="PM",
        pregnancy_safe=False,
        usage_id="Malam saja, mulai 2-3x/minggu — sedikit lebih kuat dari retinol.",
        fact_id=(
            "Retinaldehyde (retinal) satu langkah lebih dekat ke asam retinoat dibanding retinol, "
            "jadi bekerja lebih cepat dan punya efek antibakteri ringan untuk jerawat. Pakai malam "
            "saja, mulai 2-3 malam seminggu, dan selalu SPF di pagi hari."
        ),
        pairs_well=("niacinamide", "ceramide", "hyaluronic acid"),
        avoid_with=("glycolic acid", "salicylic acid", "benzoyl peroxide"),
    ),
    "bakuchiol": Ingredient(
        role="Alternatif retinol berbasis tanaman",
        best_for="kulit sensitif, yang menghindari retinoid",
        time_of_day="AM/PM",
        pregnancy_safe=True,  # often marketed pregnancy-safe, but data limited (p.17)
        usage_id="Pagi dan/atau malam, biasanya 2x sehari. Lebih lembut dari retinol.",
        fact_id=(
            "Bakuchiol adalah ekstrak tanaman yang memberi efek mirip retinol pada garis halus dan "
            "pigmentasi dengan iritasi lebih kecil — cocok untuk kulit sensitif. Bisa pagi atau malam. "
            "Sering dianggap aman untuk kehamilan, tapi datanya terbatas — tanyakan ke dokter."
        ),
        pairs_well=("retinol", "hyaluronic acid", "niacinamide"),
    ),
    "salicylic acid": Ingredient(
        role="Chemical exfoliant (BHA)",
        best_for="komedo, pori besar, kulit berminyak, jerawat ringan",
        time_of_day="PM",
        pregnancy_safe=True,  # low-strength wash-off acceptable (p.11)
        usage_id="Pakai malam, mulai 2-3x/minggu; selalu SPF di siang hari.",
        fact_id=(
            "Salicylic acid (BHA) larut dalam minyak jadi masuk ke dalam pori untuk melarutkan sebum "
            "dan sel kulit mati penyebab sumbatan — bagus untuk komedo dan kulit berminyak. Pakai "
            "malam, mulai 2-3x seminggu, dan pakai SPF karena meningkatkan sensitivitas matahari."
        ),
        pairs_well=("niacinamide", "hyaluronic acid", "zinc"),
        avoid_with=("retinol", "glycolic acid"),
    ),
    "glycolic acid": Ingredient(
        role="Chemical exfoliant (AHA)",
        best_for="kusam, tekstur kasar, warna kulit tidak rata",
        time_of_day="PM",
        pregnancy_safe=True,  # low-strength home use acceptable (p.9)
        usage_id="Malam, 1-3x/minggu untuk mulai; selalu SPF besok paginya.",
        fact_id=(
            "Glycolic acid (AHA) adalah AHA molekul terkecil yang menembus paling dalam untuk "
            "mengangkat sel kulit mati, mencerahkan, dan menghaluskan tekstur. Pakai malam 1-3x "
            "seminggu dulu, dan WAJIB SPF — meningkatkan sensitivitas matahari sampai ~seminggu."
        ),
        pairs_well=("hyaluronic acid", "ceramide", "niacinamide"),
        avoid_with=("retinol", "vitamin c"),
    ),
    "lactic acid": Ingredient(
        role="Chemical exfoliant (AHA)",
        best_for="kulit kering/kusam, pemula asam",
        time_of_day="PM",
        pregnancy_safe=True,
        usage_id="Malam, 2-3x/minggu. Lebih lembut dari glycolic, juga melembapkan.",
        fact_id=(
            "Lactic acid AHA yang lebih besar jadi lebih lembut dari glycolic, dan sekaligus menarik "
            "air (humektan) sehingga cocok untuk kulit kering atau pemula. Pakai malam 2-3x seminggu "
            "dan jangan lupa SPF."
        ),
        pairs_well=("hyaluronic acid", "ceramide"),
        avoid_with=("retinol",),
    ),
    "vitamin c": Ingredient(
        role="Antioksidan / pencerah",
        best_for="kusam, noda hitam, warna tidak rata, proteksi harian",
        time_of_day="AM",
        pregnancy_safe=True,
        usage_id="Pagi setelah cuci muka, sebelum pelembap & SPF.",
        fact_id=(
            "Vitamin C (L-ascorbic acid) menetralkan radikal bebas dari UV dan polusi, mencerahkan, "
            "memudarkan noda hitam, dan membantu produksi kolagen. Pakai pagi sebelum pelembap dan SPF "
            "(memperkuat proteksi, bukan mengganti SPF). Jangan dipakai bareng benzoyl peroxide."
        ),
        pairs_well=("niacinamide", "sunscreen", "vitamin e", "ferulic acid"),
        avoid_with=("benzoyl peroxide", "glycolic acid"),
    ),
    "niacinamide": Ingredient(
        role="Multi-fungsi (barrier, minyak, warna kulit)",
        best_for="hampir semua tipe kulit — berminyak, kemerahan, noda, pori",
        time_of_day="AM/PM",
        pregnancy_safe=True,
        usage_id="Pagi dan/atau malam, setelah cuci muka sebelum pelembap. Boleh harian.",
        fact_id=(
            "Niacinamide (vitamin B3) memperkuat skin barrier, mengurangi minyak dan kemerahan, serta "
            "memudarkan noda hitam. Cocok untuk hampir semua kulit, bisa pagi dan malam. Mitos 'tidak "
            "boleh dengan vitamin C' sudah tidak berlaku untuk formula modern."
        ),
        pairs_well=("retinol", "vitamin c", "salicylic acid", "hyaluronic acid", "zinc"),
    ),
    "azelaic acid": Ingredient(
        role="Anti-jerawat / anti-kemerahan / pencerah",
        best_for="jerawat, rosacea, noda bekas jerawat (PIH), kulit sensitif",
        time_of_day="AM/PM",
        pregnancy_safe=True,  # one of the safer options in pregnancy (p.13)
        usage_id="Pagi dan/atau malam setelah cuci muka. Mulai 1x sehari.",
        fact_id=(
            "Azelaic acid bersifat antibakteri, anti-radang, membuka pori perlahan, dan menurunkan "
            "produksi pigmen — menangani jerawat, rosacea, dan noda hitam sekaligus. Bisa pagi/malam, "
            "lembut, dan termasuk salah satu pilihan yang lebih aman saat hamil (konsultasi dokter)."
        ),
        pairs_well=("niacinamide", "retinol", "vitamin c", "sunscreen"),
    ),
    "benzoyl peroxide": Ingredient(
        role="Anti-jerawat (antibakteri)",
        best_for="jerawat meradang (merah, bernanah), jerawat badan",
        time_of_day="AM/PM",
        pregnancy_safe=True,  # limited use generally acceptable; ask a doctor (p.14)
        usage_id="Sebagai sabun (bilas 1-2 menit) atau tipis-tipis 1x; mulai selang-seling.",
        fact_id=(
            "Benzoyl peroxide membunuh bakteri penyebab jerawat tanpa membuat bakteri resisten, dan "
            "membuka pori ringan — bagus untuk jerawat meradang. Jangan dipakai bersamaan dengan "
            "vitamin C atau tretinoin (BPO mengoksidasi keduanya); pisah pagi/malam. Bisa memutihkan "
            "handuk dan sarung bantal."
        ),
        pairs_well=("adapalene", "niacinamide"),
        avoid_with=("vitamin c", "tretinoin", "retinol"),
    ),
    "adapalene": Ingredient(
        role="Retinoid (generasi ketiga)",
        best_for="jerawat (komedo, whitehead, jerawat meradang), kulit berminyak",
        time_of_day="PM",
        pregnancy_safe=False,
        usage_id="Malam, lapisan tipis di seluruh area berjerawat, mulai selang hari.",
        fact_id=(
            "Adapalene adalah retinoid sintetis yang menyasar jerawat: membuka pori dan menurunkan "
            "peradangan, lebih stabil dan biasanya lebih tidak mengiritasi dari tretinoin. Pakai malam "
            "tipis-tipis di seluruh area (bukan cuma totol). Aman dipakai bareng benzoyl peroxide."
        ),
        pairs_well=("benzoyl peroxide", "niacinamide"),
        avoid_with=("retinol", "glycolic acid"),
    ),
    "tranexamic acid": Ingredient(
        role="Pencerah / anti-pigmen",
        best_for="melasma, PIH, noda hitam, warna tidak rata",
        time_of_day="AM/PM",
        pregnancy_safe=False,  # limited data for topical – ask a doctor (p.14)
        usage_id="Pagi dan/atau malam sebelum pelembap. Selalu dengan SPF.",
        fact_id=(
            "Tranexamic acid memutus sinyal yang memicu produksi pigmen berlebih — khususnya diteliti "
            "untuk melasma dan noda hitam membandel, serta menenangkan. Pakai pagi/malam, dan selalu "
            "bersama sunscreen."
        ),
        pairs_well=("niacinamide", "vitamin c", "azelaic acid", "alpha arbutin"),
    ),
    "alpha arbutin": Ingredient(
        role="Pencerah",
        best_for="noda hitam, sun spots, PIH, warna tidak rata",
        time_of_day="AM/PM",
        pregnancy_safe=False,  # limited data – ask a doctor (p.15)
        usage_id="Pagi dan/atau malam, harian. Butuh sunscreen.",
        fact_id=(
            "Alpha arbutin memperlambat tyrosinase (enzim pembuat melanin) untuk memudarkan noda hitam "
            "secara bertahap — alternatif yang lebih lembut dari hydroquinone. Pakai harian dan wajib SPF."
        ),
        pairs_well=("niacinamide", "vitamin c", "tranexamic acid"),
    ),
    "hyaluronic acid": Ingredient(
        role="Humektan (menarik air ke kulit)",
        best_for="dehidrasi, semua tipe kulit",
        time_of_day="AM/PM",
        pregnancy_safe=True,
        usage_id="Aplikasikan ke kulit yang masih sedikit lembap, lalu kunci dengan pelembap.",
        fact_id=(
            "Hyaluronic acid menahan air di kulit untuk tampilan lembap dan plump. Aplikasikan ke kulit "
            "yang masih lembap lalu kunci dengan pelembap — di udara sangat kering, pakai di bawah krim. "
            "Cocok untuk semua tipe kulit."
        ),
        pairs_well=("glycerin", "ceramide", "niacinamide"),
    ),
    "ceramide": Ingredient(
        role="Barrier repair (lipid kulit)",
        best_for="kulit kering, sensitif, barrier rusak, iritasi retinoid",
        time_of_day="AM/PM",
        pregnancy_safe=True,
        usage_id="Pagi dan/atau malam sebagai pelembap/penguat barrier.",
        fact_id=(
            "Ceramide adalah lipid yang menyusun sekitar setengah skin barrier — membantu kulit kering, "
            "sensitif, dan yang teriritasi retinoid. Bekerja paling baik bersama cholesterol dan fatty "
            "acids. Aman dipakai bareng hampir semua bahan aktif."
        ),
        pairs_well=("hyaluronic acid", "glycerin", "niacinamide", "retinol"),
    ),
    "centella": Ingredient(
        role="Soothing / calming",
        best_for="kulit sensitif, kemerahan, iritasi, jerawat",
        time_of_day="AM/PM",
        pregnancy_safe=True,
        usage_id="Pagi dan/atau malam untuk menenangkan kemerahan.",
        fact_id=(
            "Centella asiatica (cica) menenangkan kemerahan dan iritasi serta mendukung pemulihan — "
            "populer untuk kulit sensitif dan berjerawat. Lembut dan bisa dipakai pagi maupun malam."
        ),
        pairs_well=("panthenol", "hyaluronic acid", "niacinamide"),
    ),
    "panthenol": Ingredient(
        role="Humektan / soothing (pro-vitamin B5)",
        best_for="kulit sensitif, kering, setelah iritasi aktif",
        time_of_day="AM/PM",
        pregnancy_safe=True,
        usage_id="Pagi dan/atau malam; bagus setelah pakai bahan aktif.",
        fact_id=(
            "Panthenol (pro-vitamin B5) menghidrasi, menenangkan, dan mendukung perbaikan barrier — "
            "bagus setelah iritasi dari bahan aktif. Lembut untuk kulit sensitif, pagi atau malam."
        ),
        pairs_well=("centella", "hyaluronic acid", "ceramide"),
    ),
    "sunscreen": Ingredient(
        role="Proteksi UV",
        best_for="semua orang, setiap hari",
        time_of_day="AM",
        pregnancy_safe=True,
        usage_id="Langkah terakhir rutinitas pagi; ulang tiap 2 jam di luar ruangan.",
        fact_id=(
            "Sunscreen SPF 30+ broad-spectrum adalah produk anti-penuaan dan anti-pigmentasi terpenting. "
            "Pakai sebagai langkah terakhir di pagi hari — sekitar 1/4 sendok teh untuk wajah & leher — "
            "dan ulang tiap 2 jam saat di luar. Wajib saat memakai retinoid, asam eksfoliasi, atau pencerah."
        ),
        pairs_well=("vitamin c", "niacinamide"),
    ),
}


def ingredient(name: str) -> Optional[Ingredient]:
    return INGREDIENTS.get(name.lower().strip())
