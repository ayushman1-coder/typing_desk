/**
 * Words for the ten Practice chapters, three levels each, ordered by how hard they are
 * to type. They stay lowercase here. Capitals and marks are added when a round starts.
 */

export type PracticeLevel = {
  id: number
  title: string
  tip: string
  words: string[]
}

export type PracticeChapter = {
  id: number
  title: string
  blurb: string
  levels: PracticeLevel[]
}

/** Per-chapter formatting intensity used by fillText (0 = plain). */
export type ChapterFormat = {
  /** Chance each word starts with a capital (0–1). */
  capitalChance: number
  /** Chance each word gets a trailing mark (0–1). */
  punctChance: number
}

export const CHAPTER_FORMAT: Record<number, ChapterFormat> = {
  1: { capitalChance: 0, punctChance: 0 },
  2: { capitalChance: 0, punctChance: 0 },
  3: { capitalChance: 0, punctChance: 0 },
  4: { capitalChance: 0.18, punctChance: 0 },
  5: { capitalChance: 0.32, punctChance: 0 },
  6: { capitalChance: 0.35, punctChance: 0.12 },
  7: { capitalChance: 0.42, punctChance: 0.22 },
  8: { capitalChance: 0.5, punctChance: 0.32 },
  9: { capitalChance: 0.58, punctChance: 0.42 },
  10: { capitalChance: 0.65, punctChance: 0.55 },
}

export const PRACTICE_CHAPTERS: PracticeChapter[] = [
  {
    id: 1,
    title: "Ch 1 \u00b7 First steps",
    blurb: "Easiest stems. All lowercase \u2014 no punctuation yet.",
    levels: [
      {
        id: 1,
        title: "L1 \u00b7 Warm-up",
        tip: "Easiest stems \u2014 settle on the home row. All lowercase, no marks.",
        words: [
          "the", "she", "did", "end", "dog", "cut", "for", "own", "got", "due", "tea", "ear", "one",
          "use", "his", "who", "oak", "sun", "fun", "urn", "ink", "and", "men", "ant", "not", "new",
          "out", "now", "how", "its", "her", "hot", "run", "net", "fig", "air", "owl", "our", "two",
          "off", "non", "too", "den", "when", "such", "then", "sign", "can", "has", "had", "ash",
          "old", "saw", "log", "ago", "get", "set", "red", "few", "but", "big", "man", "down",
          "turn", "low", "let", "lot", "see", "with", "town", "this", "find", "info", "high",
          "send", "code", "cost", "pay", "rule", "seal", "bond", "levy"
        ],
      },
      {
        id: 2,
        title: "L2 \u00b7 Build",
        tip: "Same easy band, new unique words \u2014 stay accurate.",
        words: [
          "side", "gift", "done", "rag", "was", "car", "him", "art", "act", "age", "sea", "far",
          "than", "them", "hand", "law", "nod", "mat", "does", "into", "show", "edit", "are", "jam",
          "via", "form", "yes", "site", "sure", "good", "food", "four", "add", "why", "pro", "yet",
          "used", "once", "try", "that", "what", "some", "said", "want", "much", "file", "come",
          "self", "user", "news", "also", "name", "any", "day", "way", "gap", "say", "time", "road",
          "web", "may", "need", "box", "here", "note", "they", "both", "their", "dew", "top",
          "item", "right", "you", "key", "teen", "work", "city"
        ],
      },
      {
        id: 3,
        title: "L3 \u00b7 Stretch",
        tip: "Finish the easiest chapter \u2014 still plain lowercase.",
        words: [
          "which", "using", "all", "per", "home", "list", "most", "each", "life", "must", "line",
          "long", "left", "west", "test", "same", "game", "main", "sale", "south", "from", "job",
          "other", "more", "map", "title", "buy", "free", "were", "view", "these", "those", "since",
          "case", "music", "just", "next", "last", "made", "even", "found", "guide", "world",
          "date", "care", "read", "mail", "size", "days", "take", "women", "over", "know", "real",
          "there", "make", "where", "open", "first", "items", "forum", "been", "full", "store",
          "your", "data", "best", "will", "well", "under", "post", "have", "like", "help", "year",
          "would"
        ],
      },
    ],
  },
  {
    id: 2,
    title: "Ch 2 \u00b7 Steady hands",
    blurb: "Still easy common patterns. Keep lowercase; no marks.",
    levels: [
      {
        id: 1,
        title: "L1 \u00b7 Warm-up",
        tip: "Common easy patterns \u2014 keep both hands sharing the work.",
        words: [
          "dot", "rug", "don", "fin", "lit", "gum", "van", "icon", "cent", "font", "tag", "fort",
          "ends", "iron", "ones", "coin", "wire", "dry", "felt", "aunt", "disk", "mix", "ray",
          "hire", "cub", "fly", "heat", "theme", "truth", "owned", "bag", "bat", "chair", "lab",
          "guys", "oral", "touch", "miss", "seem", "whose", "gear", "tags", "load", "stone",
          "shirt", "count", "chief", "mass", "suite", "sheet", "cheer", "ending", "motor", "coast",
          "grant", "stand", "clean", "dark", "bean", "path", "pain", "boys", "trip", "floor",
          "heard", "anchor", "scale", "frame", "fixed", "gives", "studio", "deep", "poor", "civil",
          "await", "bring", "match", "rank", "wage", "fine", "duty"
        ],
      },
      {
        id: 2,
        title: "L2 \u00b7 Build",
        tip: "More unique easy stems \u2014 rhythm over rush.",
        words: [
          "pop", "beam", "youth", "stars", "grade", "stage", "steel", "pass", "guides", "theory",
          "peg", "rated", "prior", "takes", "basis", "itself", "secure", "ground", "senior",
          "aspect", "metal", "sport", "built", "ships", "strong", "mother", "string", "panel",
          "foreign", "damp", "blood", "useful", "charge", "award", "allow", "super", "beach",
          "artist", "cactus", "wanted", "modern", "female", "mental", "cable", "valid", "rental",
          "ready", "quite", "double", "element", "adopt", "mature", "across", "season", "action",
          "answer", "button", "before", "writing", "spring", "nothing", "outside", "screen",
          "reason", "middle", "comedy", "returns", "someone", "effect", "leave", "admire", "branch",
          "culture", "islands", "degree", "amount", "agency", "clause", "ballot", "unpaid",
          "public", "notice", "office", "salary", "tender", "permit", "pension", "witness",
          "evidence", "hearing", "quantity", "quarter", "equality"
        ],
      },
      {
        id: 3,
        title: "L3 \u00b7 Stretch",
        tip: "Close chapter 2 still without punctuation.",
        words: [
          "channel", "annual", "berry", "licence", "document", "century", "advice", "methods",
          "lyrics", "period", "camera", "active", "common", "written", "tickets", "benefit",
          "designed", "called", "topics", "records", "getting", "discount", "groups", "meeting",
          "reading", "cyclone", "paper", "weather", "global", "central", "natural", "district",
          "together", "original", "official", "safety", "aerobic", "schools", "director", "release",
          "against", "customer", "better", "college", "country", "reply", "provide", "options",
          "picture", "process", "language", "security", "articles", "family", "version", "members",
          "register", "children", "programme", "training", "charcoal", "download", "however",
          "products", "comments", "insurance", "including", "people", "between", "project",
          "national", "address", "majesty", "software", "services", "research"
        ],
      },
    ],
  },
  {
    id: 3,
    title: "Ch 3 \u00b7 Common flow",
    blurb: "Familiar vocabulary. Still plain lowercase.",
    levels: [
      {
        id: 1,
        title: "L1 \u00b7 Warm-up",
        tip: "Familiar everyday vocabulary.",
        words: [
          "hug", "met", "leg", "cup", "jet", "grid", "bio", "suit", "echo", "hut", "char", "slot",
          "goat", "pan", "twin", "pit", "legs", "demo", "dawn", "earn", "hop", "coil", "audit",
          "crew", "bowl", "draw", "logic", "gram", "warm", "mile", "genre", "rear", "band", "visa",
          "lock", "acts", "deal", "kits", "audio", "dull", "cook", "seek", "fill", "keys", "fruit",
          "census", "pot", "acute", "noise", "angel", "barn", "bike", "spend", "pets", "usage",
          "delta", "ideal", "bonus", "exist", "beat", "kept", "clock", "inches", "refer", "scheme",
          "handle", "ratio", "trees", "dress", "bass", "gender", "braid", "board", "abode", "gaze",
          "drink", "cruise", "bench", "lease", "quota", "posts", "terms"
        ],
      },
      {
        id: 2,
        title: "L2 \u00b7 Build",
        tip: "More common stems at this difficulty.",
        words: [
          "vendor", "tennis", "ticket", "conduct", "comics", "helps", "bought", "houses", "furnish",
          "frank", "shared", "delete", "static", "writer", "hunter", "sleep", "remain", "autumn",
          "figures", "toward", "assist", "clips", "baton", "flower", "ascend", "gaming", "failed",
          "crucial", "taxes", "equal", "tourism", "bridge", "covers", "logged", "native", "adults",
          "carry", "affair", "decided", "column", "viewed", "binding", "stated", "damage",
          "suggest", "rescind", "centres", "broken", "saying", "avenue", "missing", "produce",
          "counter", "stream", "dollar", "myself", "charges", "serious", "himself", "efforts",
          "reasons", "brought", "informed", "became", "tables", "factors", "combine", "poster",
          "pocket", "species", "square", "couple", "surgery", "patient", "visitors", "fashion",
          "amateur", "vacancy", "village", "subject", "revenue", "ministry", "justice", "deputy",
          "bureau", "decree", "adequate", "unique", "exceed", "exempted", "maximum", "exactly"
        ],
      },
      {
        id: 3,
        title: "L3 \u00b7 Stretch",
        tip: "Last plain-lowercase chapter before capitals appear.",
        words: [
          "easily", "context", "beware", "athlete", "accept", "selling", "electric", "campus",
          "basket", "unknown", "persons", "largest", "critical", "circular", "places", "internal",
          "respect", "parties", "otherwise", "careers", "apple", "partner", "faculty", "searches",
          "papers", "teachers", "pretty", "perfect", "functions", "worldwide", "therefore",
          "require", "mountain", "favourite", "patients", "authority", "happy", "opinion",
          "contrary", "purpose", "capital", "primary", "improve", "academic", "selection",
          "recently", "equation", "simply", "package", "mortgage", "players", "purchase",
          "champion", "sponsored", "apply", "projects", "materials", "knowledge", "standards",
          "currently", "magazine", "calculate", "production", "example", "activities", "foundation",
          "companies", "feedback", "popular", "committee", "important", "additional", "department",
          "property", "technology", "university"
        ],
      },
    ],
  },
  {
    id: 4,
    title: "Ch 4 \u00b7 Rising reach",
    blurb: "Slightly harder reaches. Occasional random capitals begin.",
    levels: [
      {
        id: 1,
        title: "L1 \u00b7 Warm-up",
        tip: "Slightly harder reaches \u2014 random capitals may appear.",
        words: [
          "cow", "tin", "icy", "arc", "egg", "pin", "sons", "cuts", "sad", "idle", "cab", "wise",
          "fits", "tend", "foot", "hunt", "gulf", "sole", "coal", "hence", "rep", "foil", "solo",
          "glad", "cap", "choir", "dodge", "cats", "ward", "deck", "atom", "trend", "ridge",
          "finds", "worse", "chord", "beg", "wings", "joy", "gross", "mug", "worst", "comic",
          "till", "honour", "nurse", "charm", "duties", "actor", "inner", "eagle", "humour", "clip",
          "caught", "peer", "plot", "meets", "grace", "legend", "boots", "ethics", "entity",
          "cinema", "abide", "ancient", "desire", "visits", "copy", "bulk", "stored", "sheets",
          "voting", "focused", "asset", "courts", "smooth", "marks", "vote", "zeal", "zone", "lazy"
        ],
      },
      {
        id: 2,
        title: "L2 \u00b7 Build",
        tip: "Build speed on this band with occasional capitals.",
        words: [
          "bright", "router", "insert", "ramp", "loved", "folder", "narrow", "stands", "editing",
          "seemed", "muscle", "tonight", "rapid", "piano", "cutting", "attend", "agenda", "hunting",
          "visitor", "chicken", "saved", "split", "township", "behalf", "density", "twenty",
          "street", "assume", "hockey", "alerts", "gourmet", "pilot", "linear", "concert",
          "contest", "saving", "crafts", "starts", "safari", "limits", "anyone", "lessons",
          "tracks", "entered", "historic", "learned", "offline", "linked", "reflect", "reached",
          "cables", "styles", "matches", "crazy", "expand", "highway", "channels", "trouble",
          "spread", "beneath", "covenant", "import", "mostly", "dealers", "revised", "conflict",
          "assigned", "export", "inquire", "printed", "licensed", "nearby", "outdoors", "daughter",
          "becomes", "factory", "adviser", "signed", "junior", "enquiry", "minister", "cabinet",
          "postpone", "treaty", "annexure", "petition", "verdict", "fiscal", "budget", "deficit",
          "subsidy", "surplus", "arrears"
        ],
      },
      {
        id: 3,
        title: "L3 \u00b7 Stretch",
        tip: "Stretch: same difficulty, still light capital chance.",
        words: [
          "critique", "interior", "recorded", "instance", "discover", "achieve", "strength",
          "signature", "proper", "amendment", "happen", "indicate", "extreme", "despite",
          "combined", "matters", "recording", "editorial", "forecast", "exchange", "residents",
          "mentioned", "profiles", "contained", "clearly", "crystal", "speaker", "banking",
          "category", "negative", "pattern", "direction", "billion", "spotless", "priority",
          "campaign", "assistant", "headlines", "dedicated", "procedure", "workshop", "wholesale",
          "recovery", "generated", "requests", "platform", "interests", "monitoring", "designated",
          "component", "reporting", "described", "accounting", "functional", "networking",
          "themselves", "individuals", "references", "businesses", "restaurant", "packages",
          "associates", "procedures", "applied", "maintenance", "interested", "operation",
          "components", "navigation", "introduction", "developed", "particular", "distribution",
          "corporation", "entertainment", "international"
        ],
      },
    ],
  },
  {
    id: 5,
    title: "Ch 5 \u00b7 Mixed case",
    blurb: "Medium stems. Capitals appear at random \u2014 not every word.",
    levels: [
      {
        id: 1,
        title: "L1 \u00b7 Warm-up",
        tip: "Medium stems with mixed case at random.",
        words: [
          "ore", "cot", "wet", "tan", "oat", "sum", "alt", "stew", "docs", "fog", "diet", "nap",
          "ties", "fuel", "nose", "root", "hood", "opt", "dash", "shelf", "fame", "pea", "rough",
          "lite", "sigma", "lion", "fonts", "crowd", "tops", "intro", "doll", "knee", "weird",
          "ageing", "aside", "rocks", "boat", "slots", "hosts", "spin", "elite", "feels", "sought",
          "wright", "silent", "mango", "noble", "loose", "slip", "glory", "infant", "finger",
          "refund", "reads", "solve", "worry", "diesel", "moral", "bark", "boast", "shorts",
          "folks", "motors", "facing", "trucks", "exert", "excel", "pound", "chronic", "yards",
          "aware", "wealth", "dancing", "segment", "adept", "beast", "uniform", "quiz", "jury",
          "axe", "wax", "jolt"
        ],
      },
      {
        id: 2,
        title: "L2 \u00b7 Build",
        tip: "Capitals are random \u2014 do not expect a fixed pattern.",
        words: [
          "daily", "jokes", "extend", "nobody", "dragon", "losses", "priced", "cloudy", "literacy",
          "grades", "baker", "lodging", "summit", "checked", "spray", "auction", "counsel",
          "detail", "desired", "burning", "waters", "lecture", "article", "venture", "advise",
          "citizen", "arcade", "layout", "neighbour", "elected", "consists", "spaces", "almost",
          "filters", "excess", "editions", "prefer", "jacket", "chestnut", "dealing", "guardian",
          "thousand", "convert", "lattice", "columns", "rubber", "derived", "welfare", "chimney",
          "monster", "willing", "cookies", "forever", "stamps", "flashing", "tutorials", "capture",
          "putting", "occurred", "upload", "plasma", "monitors", "duration", "licensing",
          "dimension", "massive", "residence", "barrier", "outlook", "concrete", "earnings",
          "reverse", "autumnal", "sensitive", "optimal", "cashmere", "bargain", "quorum", "adjourn",
          "session", "eligible"
        ],
      },
      {
        id: 3,
        title: "L3 \u00b7 Stretch",
        tip: "Stretch the mixed-case band before marks arrive.",
        words: [
          "scheduled", "attacks", "featuring", "happens", "terminal", "province", "depending",
          "swimming", "presents", "suitable", "tournament", "replace", "becoming", "indicated",
          "indicates", "dimensions", "universe", "birthday", "candidate", "remaining", "securities",
          "adapter", "laptops", "upcoming", "messenger", "clearance", "enforcement", "glossary",
          "inventory", "chemistry", "retirement", "efficiency", "contracts", "speaking",
          "offspring", "structures", "engineering", "evolution", "happened", "immediate",
          "establish", "improved", "promotion", "increasing", "libraries", "exclusive",
          "guaranteed", "frequency", "healthcare", "displayed", "addresses", "practical",
          "regulation", "suggestions", "agriculture", "legislation", "recreation", "yesterday",
          "supplied", "breakfast", "affiliates", "developer", "football", "acceptance", "approval",
          "compliance", "supported", "configuration", "competition", "architecture",
          "documentation", "developing", "programming", "understanding", "publication",
          "population", "secretary", "objection", "inspector", "allowance", "grievance",
          "affidavit", "constable", "forwarded", "aforesaid", "shortlist", "interview"
        ],
      },
    ],
  },
  {
    id: 6,
    title: "Ch 6 \u00b7 First marks",
    blurb: "Harder patterns. Light punctuation starts mixing in.",
    levels: [
      {
        id: 1,
        title: "L1 \u00b7 Warm-up",
        tip: "Harder patterns \u2014 light punctuation starts here.",
        words: [
          "dye", "hit", "ivy", "ram", "ice", "ten", "oar", "bus", "fan", "cord", "firm", "chem",
          "curl", "cry", "dirt", "roof", "mud", "hung", "glue", "flow", "tile", "jar", "bee",
          "inns", "chaos", "nail", "swim", "tap", "drag", "jug", "oasis", "mega", "monk", "film",
          "cope", "clone", "burns", "brush", "align", "hall", "bath", "blend", "cargo", "chains",
          "teeth", "aimed", "debug", "drip", "crisp", "dozen", "reset", "army", "macro", "skirt",
          "honey", "bake", "farms", "glass", "seeks", "sandy", "faced", "custom", "bull", "omega",
          "salon", "golden", "easel", "ginger", "lentil", "spots", "worlds", "candle", "differ",
          "totals", "singing", "grass", "nurses", "judge", "tax", "bill", "exam"
        ],
      },
      {
        id: 2,
        title: "L2 \u00b7 Build",
        tip: "Capitals and a few marks, randomly placed.",
        words: [
          "clove", "fortune", "basin", "clinic", "rocky", "bikes", "alike", "accrue", "block",
          "amber", "encoding", "causing", "costume", "afraid", "waves", "beads", "locked",
          "customs", "arising", "voices", "skiing", "rivers", "metres", "strap", "decade", "stroke",
          "drinks", "oxygen", "cookie", "camps", "entities", "almond", "packs", "gloves", "feeding",
          "cleaner", "demands", "handheld", "cricket", "seasons", "attain", "blink", "strings",
          "antenna", "arrive", "integer", "abroad", "disorder", "genetics", "sneeze", "wearing",
          "deleted", "liable", "moments", "wizard", "powder", "scanner", "teenage", "binary",
          "picked", "triple", "carpet", "besides", "holders", "entrance", "mounted", "impose",
          "arrange", "phrase", "babies", "decimal", "absorb", "damages", "introduce", "regards",
          "worship", "recorder", "exempt", "expiry", "excise", "invoice", "voucher", "ledger"
        ],
      },
      {
        id: 3,
        title: "L3 \u00b7 Stretch",
        tip: "Stretch: denser chance of a trailing mark.",
        words: [
          "vitamin", "jolly", "patches", "forgotten", "acrobat", "lifetime", "ordinary",
          "southwest", "copper", "couples", "partial", "publish", "penalty", "plaza", "chemicals",
          "trailers", "basement", "donations", "satisfied", "elsewhere", "princess", "infection",
          "navigate", "external", "emphasis", "bedrooms", "familiar", "investing", "mountains",
          "absolute", "investors", "substance", "nationwide", "shipped", "carrying", "admission",
          "pleasure", "highlights", "involving", "settlement", "leverage", "animation", "hospitals",
          "molecular", "organised", "elaborate", "accessory", "conferences", "sequential",
          "recognised", "consultants", "broadcast", "symptoms", "landscape", "performing",
          "constitution", "envelopes", "represents", "biological", "gradually", "properly",
          "parameter", "disability", "equivalent", "requirement", "involvement", "certificates",
          "experienced", "experiences", "agricultural", "supporting", "collectibles",
          "miscellaneous", "advertisement", "manufacturers", "particularly", "certified",
          "photocopy", "probation", "municipal", "panchayat", "electoral", "president", "sovereign",
          "acquittal", "defendant"
        ],
      },
    ],
  },
  {
    id: 7,
    title: "Ch 7 \u00b7 Marked pace",
    blurb: "Tougher clusters with more punctuation and mixed case.",
    levels: [
      {
        id: 1,
        title: "L1 \u00b7 Warm-up",
        tip: "Tougher clusters with regular marks.",
        words: [
          "nut", "son", "irk", "corn", "lid", "lie", "ham", "gem", "shed", "tar", "cite", "hose",
          "tier", "eight", "jaw", "bed", "herb", "bush", "digit", "zen", "kin", "trio", "dip",
          "arch", "cube", "highs", "rib", "fool", "mere", "ought", "field", "eyed", "crust", "ears",
          "lace", "sends", "twins", "misty", "lip", "desk", "birth", "calm", "tray", "anger",
          "guild", "pins", "arrow", "retro", "edges", "design", "cousin", "handy", "grip", "boom",
          "fifty", "canal", "swap", "cycle", "clerk", "decent", "paw", "screw", "handed", "amino",
          "milk", "divide", "pray", "tanks", "apron", "genesis", "annex", "trains", "cuisine",
          "fever", "album", "relax", "squad", "index", "extra", "query", "joint", "taxi"
        ],
      },
      {
        id: 2,
        title: "L2 \u00b7 Build",
        tip: "Mixed case plus commas, periods, and questions.",
        words: [
          "clocks", "focusing", "behind", "eagles", "landing", "harder", "bottle", "somehow",
          "comfort", "strain", "frozen", "shelter", "paste", "unsigned", "silicon", "control",
          "chapel", "cereal", "refused", "sacred", "belong", "absent", "adjust", "dismiss",
          "contain", "biscuit", "mothers", "candles", "attach", "ample", "timely", "animal",
          "blank", "spider", "classic", "salmon", "talked", "quoted", "realty", "suspect", "penny",
          "threats", "proved", "grocery", "filename", "surgical", "twilight", "situated", "monkey",
          "bronze", "proceed", "pixels", "joining", "repairs", "holdings", "bearing", "resolve",
          "diamonds", "counters", "painted", "artwork", "browsing", "struggle", "steering",
          "pulled", "railway", "resulted", "indicator", "pointed", "feelings", "courtesy",
          "resistant", "slideshow", "bachelor", "climbing", "discharge", "adverse", "receipt",
          "sanction", "typist", "stamped"
        ],
      },
      {
        id: 3,
        title: "L3 \u00b7 Stretch",
        tip: "Stretch this marked band before exam density.",
        words: [
          "somebody", "gathering", "workforce", "extract", "measuring", "disagree", "greatly",
          "suddenly", "facility", "moreover", "additions", "lookup", "moderate", "sleeping",
          "inspired", "rankings", "embedded", "gardening", "producers", "coverage", "assurance",
          "veterans", "orchestra", "amendments", "collector", "suppose", "rapidly", "dropped",
          "boundary", "alternate", "promoting", "recipient", "encouraged", "literary", "acquired",
          "believes", "compiled", "aquarium", "machinery", "processed", "continental", "correction",
          "reception", "attendance", "restricted", "ingredients", "dragonfly", "supposed",
          "adventures", "shoppers", "butterfly", "subsequent", "federation", "commentary",
          "parliament", "umbrellas", "obviously", "initiatives", "substantial", "carefully",
          "represented", "eventually", "appointed", "employers", "newspapers", "arrangements",
          "intellectual", "implemented", "satisfaction", "wallpaper", "cooperation", "reservation",
          "effectively", "investigation", "appreciated", "prescription", "appellant", "disbursed",
          "sugarcane", "centenary", "behaviour", "recognise", "finalised", "memorandum",
          "magistrate", "authorised", "stationery"
        ],
      },
    ],
  },
  {
    id: 8,
    title: "Ch 8 \u00b7 Exam density",
    blurb: "Dense professional patterns. Capitals and marks often.",
    levels: [
      {
        id: 1,
        title: "L1 \u00b7 Warm-up",
        tip: "Exam-dense stems \u2014 capitals and marks often.",
        words: [
          "yen", "guru", "owns", "chef", "dine", "hum", "sat", "oil", "bun", "ace", "elm", "neon",
          "folio", "ate", "raw", "pen", "hay", "dose", "nib", "gig", "worm", "hint", "chin", "fair",
          "issued", "ocean", "dock", "glow", "fax", "lay", "pad", "drum", "bolt", "bird", "bend",
          "halo", "bind", "bent", "lap", "acre", "cart", "tuner", "rides", "belt", "club", "flux",
          "acorn", "dried", "fires", "disks", "axis", "epic", "merit", "canoe", "argue", "vase",
          "bunch", "nails", "cape", "hired", "pest", "lamb", "hull", "urgent", "satin", "tenant",
          "giants", "hover", "dream", "genius", "broad", "lender", "tigers", "lyric", "remix",
          "spice", "metric", "prize", "major", "minor", "oath"
        ],
      },
      {
        id: 2,
        title: "L2 \u00b7 Build",
        tip: "Type whatever case and mark appears \u2014 no pattern.",
        words: [
          "assign", "divine", "burner", "closet", "slides", "buried", "aurora", "caring", "depend",
          "clasp", "arctic", "benign", "bundle", "folding", "fitting", "locale", "mailed",
          "wanting", "bucket", "custody", "console", "poly", "kidney", "optics", "priest",
          "officer", "baby", "pursue", "skill", "reward", "polar", "gesture", "shortage", "arrest",
          "copied", "mustard", "asthma", "exhaust", "ribbon", "inputs", "compel", "conceal",
          "immense", "nervous", "gorgeous", "consensus", "general", "headers", "bridges",
          "innocent", "warrior", "bicycle", "informal", "rarely", "reveal", "devoted", "bottles",
          "survive", "defining", "fastest", "protest", "stunning", "floating", "parade", "injured",
          "jasmine", "alleged", "affects", "patents", "elderly", "surfaces", "divisions",
          "gathered", "railways", "dramatic", "analysis", "expense", "clerical", "dossier",
          "minutes", "signing", "enclosed", "herewith"
        ],
      },
      {
        id: 3,
        title: "L3 \u00b7 Stretch",
        tip: "Stretch: denser punctuation on hard stems.",
        words: [
          "amazing", "readings", "beaver", "veteran", "identified", "royalty", "homework",
          "imposed", "executed", "integral", "enabling", "packing", "rejected", "cheapest",
          "container", "membrane", "cardinal", "treasury", "velocity", "adjacent", "constitute",
          "exports", "retention", "delivers", "pickup", "exterior", "occasions", "necklace",
          "wellness", "peoples", "interval", "pepper", "essentials", "commander", "opposed",
          "algorithms", "mandatory", "repeated", "suggestion", "notebook", "projector",
          "households", "equally", "instantly", "expensive", "sunglasses", "litigation",
          "confidential", "hazardous", "automobile", "broadband", "housewares", "arrangement",
          "voluntary", "installing", "confirmation", "restoration", "displaying", "determining",
          "quarterly", "specialists", "jurisdiction", "advantages", "intermediate", "limitations",
          "consequences", "supplement", "experiments", "acceptable", "popularity", "bankruptcy",
          "proportional", "determination", "capabilities", "successfully", "subscriptions",
          "candidates", "signatures", "prosecutor", "expressway", "instalment", "remittance",
          "irrigation", "fertiliser", "sanitation", "honourable"
        ],
      },
    ],
  },
  {
    id: 9,
    title: "Ch 9 \u00b7 Cluster pressure",
    blurb: "Advanced same-hand / reach clusters under heavy formatting.",
    levels: [
      {
        id: 1,
        title: "L1 \u00b7 Warm-up",
        tip: "Advanced clusters under heavy random formatting.",
        words: [
          "agile", "aloud", "bride", "arena", "grams", "bead", "cave", "mails", "daisy", "adult",
          "drove", "fibre", "serum", "navy", "marsh", "camel", "titled", "peas", "bored", "ivory",
          "turtle", "tract", "draws", "dairy", "burst", "cream", "awful", "donors", "fridge",
          "resist", "glance", "maiden", "demand", "fares", "safer", "claim", "avoid", "cakes",
          "stays", "stake", "altar", "formal", "joins", "riders", "render", "enters", "inbox",
          "alarm", "notify", "health", "harbour", "viral", "small", "brick", "coated", "laurel",
          "nickel", "labour", "dozens", "helmet", "guards", "corners", "realm", "yeast", "accent",
          "pup", "badge", "reject", "settle", "cobalt", "fifteen", "flavour", "enable", "circles",
          "evident", "reforms", "kitty", "rupee", "paid", "lakh", "crore", "paddy"
        ],
      },
      {
        id: 2,
        title: "L2 \u00b7 Build",
        tip: "Expect frequent capitals and trailing marks.",
        words: [
          "derby", "charity", "injure", "bloom", "favours", "caution", "namely", "twisted",
          "sticker", "harvest", "reaches", "brave", "cluster", "bishop", "circuits", "graphs",
          "prefix", "gallon", "consoles", "finances", "ceiling", "failing", "marble", "freely",
          "carries", "diagram", "modular", "coastal", "infinite", "enormous", "artistic",
          "highland", "emotions", "incoming", "confident", "lobby", "anyway", "dietary", "fountain",
          "outlined", "heritage", "homeland", "cleaners", "thesaurus", "abandon", "likely",
          "finishing", "galaxy", "vaccine", "difficult", "economy", "maritime", "building",
          "snapshot", "discusses", "encounter", "anatomy", "deposits", "witnesses", "gravity",
          "replied", "overcome", "delicious", "educators", "suspended", "observe", "monsoon",
          "exhibits", "reprints", "alignment", "transform", "browsers", "deeply", "loyalty",
          "ceramics", "proceeds", "attitudes", "pursuant", "reserved", "deadline", "attested"
        ],
      },
      {
        id: 3,
        title: "L3 \u00b7 Stretch",
        tip: "Stretch the hardest-but-one band.",
        words: [
          "documented", "geometry", "organise", "tolerance", "embassy", "traditional", "bizarre",
          "registrar", "technician", "countrywide", "numerical", "gratuity", "plentiful", "collapse",
          "infections", "ministers", "decorating", "furnishings", "festivals", "relevance",
          "predicted", "particles", "actively", "coordinate", "operates", "connection", "unlikely",
          "preserve", "mortality", "respondent", "celebrate", "helicopter", "companion",
          "relocation", "utilised", "friendship", "provincial", "passport", "profession",
          "medications", "addressing", "comparison", "electricity", "variations", "soundtrack",
          "frequently", "transmitted", "populace", "syndication", "symposium", "termination",
          "separation", "harvested", "compassion", "investigate", "proposition", "hopefully",
          "presidential", "considerable", "subscribers", "mathematical", "corporations",
          "adjudication", "personality", "commonwealth", "explanation", "cooperative",
          "demonstrated", "observation", "compilation", "applicants", "increasingly",
          "occupational", "peripherals", "discrimination", "interpretation", "summarised",
          "expenditure", "examination", "appointment", "recruitment", "corrigendum", "undertaking",
          "undersigned", "legislature", "arbitration", "prosecution"
        ],
      },
    ],
  },
  {
    id: 10,
    title: "Ch 10 \u00b7 Mastery",
    blurb: "Hardest stems in the bank. Capitals and marks appear often.",
    levels: [
      {
        id: 1,
        title: "L1 \u00b7 Warm-up",
        tip: "Mastery warm-up on the hardest stems.",
        words: [
          "gravel", "lately", "velvet", "parcel", "ancestor", "seekers", "chamber", "airport",
          "argument", "charming", "freeze", "terrain", "fuzzy", "freehand", "savage", "destiny",
          "viewers", "marking", "flashers", "brochure", "ballet", "pursuit", "fabrics", "mailman",
          "painful", "valves", "dressing", "centred", "nirvana", "obvious", "emperor", "election",
          "ventures", "handmade", "highways", "absence", "restrict", "phantom", "declined",
          "transmit", "pensions", "chemical", "antibody", "vertex", "caption", "asylum", "restored",
          "notable", "habitat", "tomatoes", "survivor", "sentences", "enclosure", "clarified",
          "demanding", "mileage", "bakery", "arrives", "freshly", "discrete", "chargers",
          "sterling", "educated", "athletic", "momentum", "workflow", "longitude", "bumper",
          "inserted", "travels", "hardwood", "novelty", "learners", "yearly", "toolkit", "balance",
          "clusters", "typed", "files", "zonal", "queue"
        ],
      },
      {
        id: 2,
        title: "L2 \u00b7 Build",
        tip: "Build: frequent random capitals and punctuation.",
        words: [
          "labeled", "briefly", "already", "avoiding", "stripes", "limiting", "cauldron",
          "stranger", "rendering", "tribunal", "cognitive", "prefers", "gentleman", "picking",
          "pockets", "acquire", "creature", "cleanup", "advance", "cottages", "thriller",
          "salaries", "fraction", "disputes", "shepherd", "conscious", "elephant", "dispatch",
          "distances", "ambition", "verbal", "compute", "blanket", "banquet", "gasoline",
          "drainage", "calendar", "pressed", "warriors", "prepaid", "acrylic", "striking",
          "performs", "propose", "openings", "convinced", "varying", "pressing", "marathon",
          "boutique", "passive", "tremendous", "explore", "criterion", "recorders", "contacted",
          "cylinder", "metallic", "reviewing", "creative", "carnival", "gazette", "miniature",
          "prominent", "checklist", "conclusion", "influenced", "enjoying", "adventure", "roommate",
          "assessing", "postcard", "craftsman", "preceding", "indication", "metadata", "commodity",
          "verified", "transfer", "retire", "assembly", "governor", "republic"
        ],
      },
      {
        id: 3,
        title: "L3 \u00b7 Stretch",
        tip: "Curriculum peak \u2014 densest random formatting.",
        words: [
          "vacancies", "modelling", "peninsula", "assignment", "relatives", "academics",
          "competing", "breathing", "plaintiff", "partition", "livestock", "accepting",
          "meditation", "guarantees", "aerospace", "legitimate", "productive", "elementary",
          "distinction", "narrative", "refurbished", "prospects", "activated", "excessive",
          "prediction", "compliant", "punishment", "conferencing", "waterproof", "resolutions",
          "generations", "recipients", "remembered", "officially", "restriction", "visibility",
          "allowances", "motivation", "mainstream", "evaluating", "creativity", "vegetable",
          "quotations", "pharmacies", "exhibitions", "semiconductor", "completing", "bookmarks",
          "transparent", "happiness", "anticipated", "journalists", "impression", "veterinary",
          "perception", "assumption", "inspiration", "hospitality", "satisfactory", "reasonably",
          "nevertheless", "expressions", "competitions", "recreational", "downloadable",
          "congressional", "considerations", "technological", "unavailable", "scholarships",
          "correspondence", "psychological", "alphabetical", "pharmaceutical", "bibliography",
          "compatibility", "cultivation", "scholarship", "notification", "commissioner",
          "headquarters", "organisation", "qualification", "reimbursement", "superintendent",
          "administration"
        ],
      },
    ],
  },
]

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
