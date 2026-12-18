// Static content for The Daily Collection.
// Puzzles rotate by day number, so everyone who plays on the same date gets the same set.

export const games = [
  { id: "sequence", short: "01", name: "Accession Order", time: "3 min", type: "Chronology", glyph: "◷", description: "Arrange four objects from oldest to newest." },
  { id: "provenance", short: "02", name: "Provenance", time: "2 min", type: "Identification", glyph: "⌖", description: "Every clue sharpens the picture. Name the object." },
  { id: "oddity", short: "03", name: "Deaccession", time: "2 min", type: "Connoisseurship", glyph: "✂", description: "One object doesn't belong. Cut it from the group." },
  { id: "focus", short: "04", name: "Object in Focus", time: "3 min", type: "Close looking", glyph: "◎", description: "Name the artwork from a tiny detail." },
  { id: "label", short: "05", name: "Fix the Label", time: "3 min", type: "Collections data", glyph: "⌁", description: "Read the record. Find the accurate catalogue detail." }
];

export const ticker = [
  "Accession", "Provenance", "Deaccession", "Condition report", "Registrar", "Loan agreement",
  "Object label", "Collections care", "Catalogue raisonné", "Conservation", "Curatorial", "Docent"
];

// Era buckets for Accession Order. Four of the five are chosen each day.
// `span` is the widest date range (in years) we accept for an object in that era, so dates stay unambiguous.
// Ranges never overlap, so any two chosen objects are at least ~100 years apart.
export const ERAS = [
  { label: "ancient", q: "amulet", from: -2000, to: -900, span: 500 },
  { label: "classical", q: "vase", from: -800, to: -300, span: 200 },
  { label: "medieval", q: "ivory", from: 500, to: 1300, span: 250 },
  { label: "early modern", q: "porcelain", from: 1400, to: 1800, span: 150 },
  { label: "modern", q: "glass", from: 1850, to: 1950, span: 50 }
];

// Shown only if the museum feed is unreachable.
export const sequenceFallback = [
  { id: "fb-0", era: "ancient", title: "Egyptian faience amulet", date: "c. 1300 BCE", year: -1300, medium: "Faience", culture: "Ancient Egypt", image: "", url: "https://www.metmuseum.org/art/collection" },
  { id: "fb-1", era: "classical", title: "Greek red-figure vessel", date: "c. 450 BCE", year: -450, medium: "Terracotta", culture: "Ancient Greece", image: "", url: "https://www.metmuseum.org/art/collection" },
  { id: "fb-2", era: "early modern", title: "Chinese blue-and-white dish", date: "c. 1420", year: 1420, medium: "Porcelain", culture: "China", image: "", url: "https://www.metmuseum.org/art/collection" },
  { id: "fb-3", era: "modern", title: "Art Nouveau glass vase", date: "c. 1900", year: 1900, medium: "Glass", culture: "France", image: "", url: "https://www.metmuseum.org/art/collection" }
];

// Provenance. `query` is a title search at the Met; `match` words must appear in the record's
// title / object name / classification, so a stray search hit can never be shown as the wrong object.
export const MYSTERIES = [
  {
    answer: "ASTROLABE", query: "astrolabe", match: ["astrolabe"], choices: ["ASTROLABE", "AMPHORA", "SEXTANT", "SUNDIAL"],
    clues: [
      "I helped people understand their position in relation to the sky.",
      "Astronomers, navigators and timekeepers all relied on me. I'm usually brass, with a graduated circular scale.",
      "Flip me over and I work like an analog computer: a rotating rete maps the stars against your latitude."
    ],
    detail: "An astrolabe solves problems of time and the position of the Sun and stars. It was central to astronomy across the medieval Islamic world and Europe."
  },
  {
    answer: "NETSUKE", query: "netsuke", match: ["netsuke"], choices: ["NETSUKE", "INRO", "TSUBA", "HAIRPIN"],
    clues: [
      "I'm tiny, and I'm never the main event. My job is to hold something else in place.",
      "Edo-period Japanese garments had no pockets, so people hung pouches and containers from a cord.",
      "I'm the carved toggle at the top of that cord, often wood or ivory, sometimes shaped like an animal."
    ],
    detail: "A netsuke is a small carved toggle that kept a pouch or container suspended from the sash of a kimono. Many are miniature sculptures."
  },
  {
    answer: "SCARAB", query: "scarab", match: ["scarab"], choices: ["SCARAB", "CANOPIC JAR", "CARTOUCHE", "PALETTE"],
    clues: [
      "I'm modelled on a beetle that pushes its dung ball across the ground.",
      "Ancient Egyptians saw that as the Sun being rolled across the sky: a symbol of renewal and rebirth.",
      "My flat underside is often engraved with a name or hieroglyphs, so I doubled as a seal."
    ],
    detail: "Scarabs were amulets and seals. The scarab beetle was linked to the sun god and to rebirth in ancient Egyptian belief."
  },
  {
    answer: "SHABTI", query: "shabti", match: ["shabti", "ushabti"], choices: ["SHABTI", "CANOPIC JAR", "TANAGRA", "KACHINA"],
    clues: [
      "I was made so that someone else would not have to work.",
      "Ancient Egyptians placed me in tombs, sometimes hundreds at a time, one for every day of the year.",
      "I'm a small mummiform figure, often inscribed with a spell that wakes me to do the owner's labor."
    ],
    detail: "Shabtis (or ushabtis) were funerary figurines meant to perform manual labor for the deceased in the afterlife."
  },
  {
    answer: "SNUFF BOTTLE", query: "snuff bottle", match: ["snuff bottle"], choices: ["SNUFF BOTTLE", "INKWELL", "TEA CADDY", "ALABASTRON"],
    clues: [
      "I'm small enough to hide in a palm, and I was a status symbol at the Qing court.",
      "I carried powdered tobacco, with a tiny spoon attached to my stopper.",
      "Artisans made me from glass, jade, porcelain and agate. Some even painted my interior with a hooked brush."
    ],
    detail: "Snuff bottles were a favorite luxury object in Qing-dynasty China, made in a remarkable range of materials and techniques."
  },
  {
    answer: "INRO", query: "inro", match: ["inro"], choices: ["INRO", "TSUBA", "KORO", "SAKE CUP"],
    clues: [
      "I look like a tiny stack of boxes, and I'm usually coated in lacquer.",
      "Edo-period Japanese men wore me at the waist, since kimono had no pockets. I carried medicine and seals.",
      "My nested compartments slide together on a cord, held shut by a sliding bead and anchored at the top by a toggle."
    ],
    detail: "An inro is a small layered case worn suspended from the sash of a kimono, often decorated with fine lacquer techniques such as maki-e."
  },
  {
    answer: "TSUBA", query: "tsuba", match: ["tsuba"], choices: ["TSUBA", "OBI CLASP", "HELMET CREST", "STIRRUP"],
    clues: [
      "I'm a flat plate, usually iron, and I'm often pierced with delicate designs.",
      "I sit between the blade and the handle of a Japanese sword.",
      "My practical job is to guard the hand, yet makers inlaid me with miniature landscapes, flowers and animals."
    ],
    detail: "A tsuba is the handguard of a Japanese sword. Over the centuries tsuba became a highly collected art form in their own right."
  },
  {
    answer: "KRIS", query: "kris", match: ["kris", "keris"], choices: ["KRIS", "KUKRI", "KATAR", "STILETTO"],
    clues: [
      "My blade is often wavy, and I'm as much a spiritual heirloom as a weapon.",
      "I belong to Indonesia, Malaysia and the wider Malay world, and I'm frequently passed down through families.",
      "My blade is forged from layered metals that show patterns when the surface is etched."
    ],
    detail: "A kris (or keris) is an asymmetrical dagger from island Southeast Asia, often believed to carry spiritual power."
  },
  {
    answer: "FIBULA", query: "fibula", match: ["fibula"], choices: ["FIBULA", "TORC", "BULLA", "PECTORAL"],
    clues: [
      "Before the safety pin was ordinary, I was the statement piece.",
      "Greeks, Romans and many peoples across Europe used me to fasten cloaks at the shoulder.",
      "I have a pin and a spring or hinge, and my decorated bow can be as plain or as lavish as my owner's wealth."
    ],
    detail: "A fibula is an ancient brooch used to fasten clothing. Its many shapes help archaeologists date and place the objects found around it."
  },
  {
    answer: "SITAR", query: "sitar", match: ["sitar"], choices: ["SITAR", "SAROD", "TAMBURA", "KOTO"],
    clues: [
      "I'm a long-necked string instrument with a gourd resonator.",
      "My neck carries movable curved frets, and many of my strings sound without ever being plucked.",
      "I'm central to Hindustani classical music, and many Western listeners first heard me in the 1960s."
    ],
    detail: "The sitar is a plucked string instrument from the Indian subcontinent, known for its movable frets and resonating sympathetic strings."
  },
  {
    answer: "CAMEO", query: "cameo", match: ["cameo"], choices: ["CAMEO", "INTAGLIO", "MOSAIC", "LOCKET"],
    clues: [
      "I'm usually small, and I'm worn as jewelry.",
      "I'm carved from a material with layers of different colors, such as shell or agate.",
      "The carver cuts away the top layer so the figure stands out in relief against the contrasting layer beneath."
    ],
    detail: "A cameo is a relief carving made from layered stone or shell, with the image cut from one color and set against another."
  },
  {
    answer: "GAUNTLET", query: "gauntlet", match: ["gauntlet"], choices: ["GAUNTLET", "GREAVE", "VAMBRACE", "SABATON"],
    clues: [
      "I protect the part of the body that does most of the fighting.",
      "In plate armor I'm made of articulated steel plates, usually with a lining underneath.",
      "My separate finger plates and flared cuff let the wearer keep a grip on a weapon while the hand and wrist stay covered."
    ],
    detail: "A gauntlet is an armored glove. Greaves protect the shins, vambraces the forearms and sabatons the feet."
  },
  {
    answer: "CUNEIFORM TABLET", query: "cuneiform tablet", match: ["cuneiform"], choices: ["CUNEIFORM TABLET", "PAPYRUS", "OSTRACON", "STELA"],
    clues: [
      "I'm made of clay and small enough to hold in one hand.",
      "My surface is covered in tiny wedge-shaped marks made by pressing a cut reed into the wet clay.",
      "Mesopotamian scribes used me to record everything from grain accounts to letters and laws."
    ],
    detail: "Cuneiform tablets preserve one of the earliest writing systems, used for thousands of years across the ancient Near East."
  },
  {
    answer: "CYLINDER SEAL", query: "cylinder seal", match: ["cylinder seal"], choices: ["CYLINDER SEAL", "SCARAB", "SIGNET RING", "STAMP"],
    clues: [
      "I'm a tiny stone cylinder, usually no longer than a finger, with a hole through the middle.",
      "My design is carved in reverse, so it reads correctly once I'm rolled across wet clay.",
      "Ancient Mesopotamians used me to sign documents, seal jars and mark ownership."
    ],
    detail: "Cylinder seals were rolled across wet clay to leave a continuous impression, serving as signatures and marks of authority in the ancient Near East."
  },
  {
    answer: "TEA BOWL", query: "tea bowl", match: ["tea bowl", "teabowl"], choices: ["TEA BOWL", "SAKE CUP", "INKSTONE", "EWER"],
    clues: [
      "I'm held in two hands, and my imperfections are part of my charm.",
      "I belong to a ritual where preparing a drink is a form of art.",
      "Tea masters prized my uneven glaze, my rough foot and my sturdy shape for whisked powdered tea."
    ],
    detail: "Tea bowls are central to the Japanese tea ceremony, where subtle qualities of clay, glaze and form are carefully appreciated."
  },
  {
    answer: "SAMPLER", query: "sampler", match: ["sampler"], choices: ["SAMPLER", "TAPESTRY", "BROCADE", "PATCHWORK"],
    clues: [
      "I was often made by a child, and I was practice before I was art.",
      "I'm worked in thread on linen, showing alphabets, borders and motifs.",
      "Girls stitched me to show off their skills, and many of us end with the stitcher's name and age."
    ],
    detail: "Samplers were needlework exercises that displayed stitching skill. Today they also document the education and lives of the girls and women who made them."
  },
  {
    answer: "POWDER HORN", query: "powder horn", match: ["powder horn"], choices: ["POWDER HORN", "DRINKING HORN", "BUGLE", "CORNUCOPIA"],
    clues: [
      "I'm made from an animal's horn, but I never held a drink.",
      "Soldiers and hunters filled me with gunpowder and carried me on a strap.",
      "Many of us were engraved by our owners with names, maps and scenes."
    ],
    detail: "Powder horns held gunpowder for muzzle-loading firearms. Some, including colonial American examples, are engraved with maps and scenes."
  },
  {
    answer: "TAPESTRY", query: "tapestry", match: ["tapestry"], choices: ["TAPESTRY", "EMBROIDERY", "BROCADE", "DAMASK"],
    clues: [
      "I once hung on castle walls to keep out the cold and show off wealth.",
      "My picture is woven into me, not stitched on top.",
      "Weavers build my image by packing colored weft threads over the warp on a loom."
    ],
    detail: "A tapestry is a woven textile in which the design is formed as it is woven, with colored weft threads building the image across the warp."
  },
  {
    answer: "KIMONO", query: "kimono", match: ["kimono"], choices: ["KIMONO", "KAFTAN", "SARI", "HANBOK"],
    clues: [
      "I'm cut from straight panels of cloth, so I can fit many bodies.",
      "I wrap left over right and I'm held closed by a sash called an obi.",
      "My sleeves, colors and patterns can signal the season, the occasion, and the wearer's age or status."
    ],
    detail: "The kimono is a T-shaped, wrapped garment from Japan. Its fabric, color and design carry information about season, occasion and status."
  },
  {
    answer: "STELA", query: "stela", match: ["stela", "stele"], choices: ["STELA", "SARCOPHAGUS", "OBELISK", "RELIEF"],
    clues: [
      "I'm an upright slab, and I stand to be read.",
      "Carved or painted onto me are images and writing that mark a person, a dedication or an event.",
      "In ancient Egypt I often marked a tomb or honored a god, and I might carry a prayer for offerings."
    ],
    detail: "A stela is an upright stone slab, usually carved or inscribed, that commemorates people and events or serves a religious purpose."
  }

  ,{
    answer: "SEXTANT", query: "sextant", match: ["sextant"], choices: ["SEXTANT", "ASTROLABE", "COMPASS", "CHRONOMETER"],
    clues: ["I help a navigator measure an angle between a celestial body and the horizon.", "My frame carries a graduated arc and a small telescope.", "A navigator uses my reading with a nautical almanac to estimate latitude."],
    detail: "A sextant measures angular distance, commonly the angle between a celestial body and the horizon, for celestial navigation."
  },
  {
    answer: "COMPASS", query: "compass", match: ["compass"], choices: ["COMPASS", "SUNDIAL", "SEXTANT", "ODOMETER"],
    clues: ["I help travelers keep a direction even when landmarks disappear.", "A magnetized needle aligns with Earth's magnetic field.", "My marked card or dial lets a user read the cardinal directions."],
    detail: "A magnetic compass uses a magnetized needle to indicate direction relative to Earth's magnetic field."
  },
  {
    answer: "HOURGLASS", query: "hourglass", match: ["hourglass"], choices: ["HOURGLASS", "SUNDIAL", "WATER CLOCK", "POCKET WATCH"],
    clues: ["I measure duration without gears or a winding mechanism.", "Two chambers are joined by a narrow passage.", "A measured quantity of sand flows from the upper bulb to the lower one."],
    detail: "An hourglass measures a set interval as sand passes between two glass bulbs through a narrow neck."
  },
  {
    answer: "SUNDIAL", query: "sundial", match: ["sundial"], choices: ["SUNDIAL", "HOURGLASS", "ASTROLABE", "CLOCK"],
    clues: ["I tell time by observing a changing shadow.", "My upright part is called a gnomon.", "The Sun's apparent movement makes my shadow cross a marked surface."],
    detail: "A sundial indicates local solar time by the position of a shadow cast by a gnomon."
  },
  {
    answer: "TEAPOT", query: "teapot", match: ["teapot"], choices: ["TEAPOT", "EWER", "PITCHER", "INKWELL"],
    clues: ["I am designed to prepare and serve a brewed drink.", "My lid helps retain heat while my spout controls the pour.", "Tea leaves steep in hot water inside me or in an infuser."],
    detail: "A teapot is a vessel for brewing and serving tea, typically with a lid, handle and pouring spout."
  },
  {
    answer: "INKWELL", query: "inkwell", match: ["inkwell"], choices: ["INKWELL", "TEAPOT", "VASE", "CANDLESTICK"],
    clues: ["I sit on a writing desk and keep a liquid close at hand.", "My opening is often narrow to reduce spills and evaporation.", "Before disposable cartridges became common, writers dipped a pen into me."],
    detail: "An inkwell is a small container for writing ink, often made with a fitted opening and sometimes a removable insert."
  },
  {
    answer: "CANDLESTICK", query: "candlestick", match: ["candlestick"], choices: ["CANDLESTICK", "LAMP", "INCENSE BURNER", "INKWELL"],
    clues: ["I support a source of light that is consumed as it burns.", "A socket or spike helps hold the wax upright.", "I am made to catch drips and keep a candle stable."],
    detail: "A candlestick is a holder designed to support a candle and collect some of the melting wax."
  },
  {
    answer: "FAN", query: "hand fan", match: ["fan"], choices: ["FAN", "PARASOL", "SCREEN", "SHAWL"],
    clues: ["I move air when someone waves me back and forth.", "Some versions fold along a set of ribs joined at a pivot.", "My leaf may be paper, silk, feathers or another lightweight material."],
    detail: "A hand fan is a portable device for moving air, often folding or rigid and frequently decorated."
  },
  {
    answer: "MIRROR", query: "mirror", match: ["mirror"], choices: ["MIRROR", "WINDOW", "PAINTING", "CLOCK"],
    clues: ["I return an image rather than depict a scene by hand.", "My reflective surface may be backed with a metal coating.", "People use me for grooming, decoration and sometimes signaling."],
    detail: "A mirror reflects light to form an image; historical examples used polished metal or reflective coatings on glass."
  },
  {
    answer: "LOCKET", query: "locket", match: ["locket"], choices: ["LOCKET", "BROOCH", "PENDANT", "SEAL"],
    clues: ["I am a small personal ornament that can hold something privately.", "A hinged cover opens to reveal a miniature space.", "I often contain a portrait, keepsake or a small lock of hair."],
    detail: "A locket is a small hinged pendant that can hold a miniature portrait or other keepsake."
  }
];

// Deaccession: three objects share a material, one does not. Labels are matched as whole words
// against the record's medium, so "wood" will not match "woodblock".
export const ODDITY_SETS = [
  { common: { label: "bronze", q: "bronze", medium: "Bronze" }, odd: { label: "jade", q: "jade", medium: "Jade" } },
  { common: { label: "silver", q: "silver", medium: "Silver" }, odd: { label: "ivory", q: "ivory", medium: "Ivory" } },
  { common: { label: "porcelain", q: "porcelain", medium: "Porcelain" }, odd: { label: "lacquer", q: "lacquer", medium: "Lacquer" } },
  { common: { label: "terracotta", q: "terracotta", medium: "Terracotta" }, odd: { label: "glass", q: "glass", medium: "Glass" } },
  { common: { label: "gold", q: "gold", medium: "Gold" }, odd: { label: "wood", q: "wood figure", medium: "Wood" } },
  { common: { label: "marble", q: "marble", medium: "Marble" }, odd: { label: "bronze", q: "bronze figure", medium: "Bronze" } },
  { common: { label: "iron", q: "iron", medium: "Iron" }, odd: { label: "silver", q: "silver", medium: "Silver" } },
  { common: { label: "faience", q: "faience", medium: "Faience" }, odd: { label: "glass", q: "glass vessel", medium: "Glass" } },
  { common: { label: "stoneware", q: "stoneware", medium: "Stoneware" }, odd: { label: "porcelain", q: "porcelain", medium: "Porcelain" } },
  { common: { label: "silk", q: "silk", medium: "Silk" }, odd: { label: "paper", q: "paper", medium: "Paper" } },
  { common: { label: "wool", q: "wool", medium: "Wool" }, odd: { label: "silk", q: "silk", medium: "Silk" } },
  { common: { label: "leather", q: "leather", medium: "Leather" }, odd: { label: "wood", q: "wood", medium: "Wood" } },
  { common: { label: "cotton", q: "cotton", medium: "Cotton" }, odd: { label: "linen", q: "linen", medium: "Linen" } },
  { common: { label: "steel", q: "steel", medium: "Steel" }, odd: { label: "brass", q: "brass", medium: "Brass" } },
  { common: { label: "limestone", q: "limestone", medium: "Limestone" }, odd: { label: "terracotta", q: "terracotta", medium: "Terracotta" } },
  { common: { label: "bronze", q: "bronze", medium: "Bronze" }, odd: { label: "porcelain", q: "porcelain", medium: "Porcelain" } },
  { common: { label: "marble", q: "marble", medium: "Marble" }, odd: { label: "wood", q: "wood", medium: "Wood" } },
  { common: { label: "silk", q: "silk", medium: "Silk" }, odd: { label: "bronze", q: "bronze figure", medium: "Bronze" } },
  { common: { label: "glass", q: "glass", medium: "Glass" }, odd: { label: "silver", q: "silver", medium: "Silver" } },
  { common: { label: "paper", q: "paper", medium: "Paper" }, odd: { label: "stoneware", q: "stoneware", medium: "Stoneware" } },
  { common: { label: "ivory", q: "ivory", medium: "Ivory" }, odd: { label: "silk", q: "silk", medium: "Silk" } },
  { common: { label: "brass", q: "brass", medium: "Brass" }, odd: { label: "jade", q: "jade", medium: "Jade" } },
  { common: { label: "porcelain", q: "porcelain", medium: "Porcelain" }, odd: { label: "iron", q: "iron", medium: "Iron" } },
  { common: { label: "wood", q: "wood", medium: "Wood" }, odd: { label: "glass", q: "glass vessel", medium: "Glass" } },
  { common: { label: "wool", q: "wool", medium: "Wool" }, odd: { label: "bronze", q: "bronze", medium: "Bronze" } },
  { common: { label: "gold", q: "gold", medium: "Gold" }, odd: { label: "paper", q: "paper", medium: "Paper" } },
  { common: { label: "terracotta", q: "terracotta", medium: "Terracotta" }, odd: { label: "silk", q: "silk", medium: "Silk" } },
  { common: { label: "leather", q: "leather", medium: "Leather" }, odd: { label: "marble", q: "marble", medium: "Marble" } },
  { common: { label: "steel", q: "steel", medium: "Steel" }, odd: { label: "cotton", q: "cotton", medium: "Cotton" } },
  { common: { label: "bronze", q: "bronze", medium: "Bronze" }, odd: { label: "paper", q: "paper", medium: "Paper" } }
];

export const oddityFallback = {
  items: [
    { id: "fo-0", title: "Bronze coin", medium: "Bronze", culture: "Roman", date: "c. 150 CE", image: "", url: "" },
    { id: "fo-1", title: "Jade pendant", medium: "Jade", culture: "China", date: "c. 1000 BCE", image: "", url: "" },
    { id: "fo-2", title: "Amber bead", medium: "Amber", culture: "Baltic", date: "c. 2000 BCE", image: "", url: "" },
    { id: "fo-3", title: "Silk fan", medium: "Silk", culture: "China", date: "c. 1850", image: "", url: "" }
  ],
  oddId: "fo-3",
  commonLabel: "hard materials",
  oddLabel: "textile"
};

export const HERO_QUERIES = ["landscape", "flowers", "portrait", "bird", "garden", "dragon", "horse", "mountain"];
export const FOCUS_QUERIES = ["portrait", "landscape", "still life", "river", "garden", "woman", "harbor", "winter"];
// Met department IDs that hold paintings: 11 European Paintings, 1 American Decorative Arts (American Wing), 21 Modern Art.
export const FOCUS_DEPTS = [11, 11, 1, 21];
export const focusFallbackTitles = ["A Landscape with Figures", "Still Life with Flowers", "Portrait of a Young Woman", "A Harbor at Dusk"];
export const LABEL_QUERIES = ["vase", "portrait", "bowl", "figure", "landscape", "dagger", "mirror", "textile", "box", "cup", "necklace", "sculpture"];

// Content review. Add Met object IDs here to keep a specific object out of every game,
// and extend the terms to block whole kinds of object. Matching is case-insensitive.
export const BLOCKED_IDS = [];
// Hard exclusions: human remains and explicit human-remains terminology.
export const BLOCKED_TERMS = ["mummy", "mummified", "human remains", "skull", "skeleton", "coffin", "sarcophagus", "death mask", "funerary mask"];
// Requires a curator/editor to review context before publication; not an automatic ban.
export const REVIEW_TERMS = ["sacred", "ritual", "ceremonial", "altar", "shrine", "reliquary", "ancestor", "burial", "funerary", "religious", "medicine bundle", "regalia"];
export const LABEL_FIELDS = ["date", "medium", "department", "artist"];

