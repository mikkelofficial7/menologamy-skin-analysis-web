"""Pydantic mirrors of apps/web/types/quiz.ts, types/scan.ts, types/product.ts
and the MatchedRoutine shape formerly in apps/web/lib/rag/match-routine.ts.
Field names are camelCase on purpose, matching the JSON wire format the
Next.js app already sends/expects — no alias indirection needed."""

from typing import Literal, Optional

from pydantic import BaseModel

SkinType = Literal["Oily", "Dry", "Combination", "Sensitive", "Normal", "Not sure"]

Concern = Literal[
    "Acne & Breakouts",
    "Fine Lines & Aging",
    "Dark Spots / Hyperpigmentation",
    "Dryness & Dehydration",
    "Redness & Irritation",
    "Large Pores",
]

Sensitivity = Literal[
    "Fragrance",
    "Retinoids",
    "Essential Oils",
    "Eczema-prone skin",
    "Chemical Sunscreens",
    "None of these",
    "Not sure",
]

Climate = Literal["Humid", "Dry", "Cold", "Hot", "Warm", "Rainy", "Windy"]

Goal = Literal["Clear Skin", "Anti-Aging", "Even Tone", "Hydration"]

ProductTag = Literal["Healthy Skin", "Natural Look", "Practical Value"]

Confidence = Literal["high", "medium", "low"]


class LifestylePreferences(BaseModel):
    healthyClearProtectedSkin: bool
    naturalFreshEffortlessAppearance: bool
    practicalComfortableAffordableProducts: bool


class QuizAnswers(BaseModel):
    skinType: Optional[SkinType] = None
    concerns: list[Concern] = []
    sensitivities: list[Sensitivity] = []
    climate: Optional[Climate] = None
    budget: float
    lifestylePreferences: LifestylePreferences
    goal: Optional[Goal] = None


class ScanMetrics(BaseModel):
    hydration: float
    elasticity: float
    pigmentation: float
    texture: float
    pores: float
    overall: float


class ScanFlaggedZone(BaseModel):
    """A localized visible concern from the report (services/skin-scanning
    app/flags.py). Only `key` and `severity` matter for matching — the rest
    (title/description/coordinates) is for the report UI. Optional fields so
    the web app can forward FlaggedZone objects as-is."""

    key: str = ""
    severity: Optional[str] = None


class InciIngredient(BaseModel):
    name: str
    flagged: Optional[bool] = None


class CompatibilityNote(BaseModel):
    label: str
    ok: bool


class Product(BaseModel):
    id: str
    sku: str
    parentSku: str
    name: str
    brand: str
    imageUrl: Optional[str] = None
    sizeLabel: Optional[str] = None
    price: float
    listedPrice: Optional[float] = None
    variantCount: int
    rating: Optional[float] = None
    totalReview: Optional[int] = None
    category: str
    stockQuantity: int
    tags: list[ProductTag] = []
    matchPercent: Optional[float] = None
    description: str
    inci: list[InciIngredient] = []
    compatibility: list[CompatibilityNote] = []
    colorHex: Optional[str] = None
    colorName: Optional[str] = None
    colorPalette: list[str] = []


class MatchedRoutineStep(BaseModel):
    stepNumber: int
    why: str
    confidence: Confidence
    product: Product
    # kb.pdf-grounded how/when-to-use guidance for the active this step's
    # product delivers (e.g. "Malam saja, mulai 2-3x/minggu, selalu SPF besok
    # paginya." for a retinol). None when the product carries no graded active
    # the knowledge base documents (a plain cleanser/hydrator). Bahasa
    # Indonesia, matching the AI Advisor's language.
    usageNote: Optional[str] = None


class MatchedRoutine(BaseModel):
    am: list[MatchedRoutineStep]
    pm: list[MatchedRoutineStep]


class MatchRoutineRequest(BaseModel):
    quiz: QuizAnswers
    scan: Optional[ScanMetrics] = None
    # The report's flagged zones (shine, dark under-eyes, cheek redness,
    # visible pores). Boosts the kb.pdf section-9 ingredients for each
    # localized concern on top of the averaged scan metrics — see
    # app/dictionaries.py flagged_zone_keywords(). Optional/additive: an older
    # web client that doesn't send them changes nothing.
    flaggedZones: list[ScanFlaggedZone] = []
    # Product-type keywords from services/geotagging-weather's combined
    # holiday+weather formula (e.g. "Broad-Spectrum SPF 50+ Sunscreens") —
    # boosts matching products the same way scan-metric keywords already do.
    boostKeywords: list[str] = []
    # When present, app/routers/match_routine.py also folds in recognized
    # entities from this user's own past chat messages and boost keywords
    # from their last several real skin scans — not just the single
    # quiz/scan this particular request carries. See app/user_history.py.
    userId: Optional[str] = None


Intent = Literal["product_recommendation", "ingredient_inquiry", "routine_advice", "general_question"]


class ChatUnderstandRequest(BaseModel):
    conversationId: Optional[str] = None
    text: str
    # Plain-language holiday/weather skincare guidance from
    # services/geotagging-weather, appended to the LLM's reasoning context —
    # see app/chat_pipeline.py's understand_chat_message.
    environmentalContext: Optional[str] = None
    # Same formula's product-type keywords, boosting candidate retrieval —
    # mirrors MatchRoutineRequest.boostKeywords.
    boostKeywords: list[str] = []
    # When present, app/chat_pipeline.py also folds in recognized entities
    # from this user's own past chat messages (across every conversation,
    # not just this one) and boost keywords from their last several real
    # skin scans. See app/user_history.py.
    userId: Optional[str] = None


class ChatUnderstanding(BaseModel):
    """Structured Understanding Object — docs/plan.md SS4 step 13. The
    chat-pipeline equivalent of MatchedRoutine, for free-text chat input
    instead of structured quiz input."""

    normalizedText: str
    recognizedEntities: list[str] = []
    intent: Intent
    confidence: Confidence
    isAmbiguous: bool
    reply: Optional[str] = None
    topCandidate: Optional[Product] = None
    # Up to 6 closest-ranked items for the chat UI's full-width product
    # list below the bot bubble (see chat_pipeline.py's _retrieve_candidates).
    candidates: list[Product] = []
    conversationContext: list[str] = []
