import type { CategoryId, Discovery } from '../types';

export interface ResolvedImage {
  src: string;
  alt: string;
}

const IMG = {
  lingHero: {
    src: '/src/assets/images/hero_daily_linguistics_1797786344134.jpg',
    alt: 'Open lexicon dictionary, brass magnifying loupe, fountain pen, and phonetic sketch notebook on pale stone.',
  },
  lingType: {
    src: '/src/assets/images/category_linguistics_1797786344718.jpg',
    alt: 'Antique metal letterpress movable type blocks arranged on cool slate stone.',
  },
  lingSound: {
    src: '/src/assets/images/concept_linguistics_sound_1798704045518.jpg',
    alt: 'Antique brass tuning fork, vintage microphone grille, and pencil sound-wave sketches in an open notebook.',
  },
  lingWriting: {
    src: '/src/assets/images/concept_linguistics_writing_1798704059192.jpg',
    alt: 'Sun-baked clay tablet with stylus impressions beside a reed pen, inkwell, and rolled parchment.',
  },
  litBooks: {
    src: '/src/assets/images/category_literature_1797786344497.jpg',
    alt: 'Stacked linen-bound hardcover books beside an open handmade manuscript in soft window light.',
  },
  litTheatre: {
    src: '/src/assets/images/concept_literature_theatre_1798704059605.jpg',
    alt: 'Vintage brass opera glasses resting atop a closed stage script with a forest green ribbon bookmark.',
  },
  sciPrism: {
    src: '/src/assets/images/category_science_1797786344500.jpg',
    alt: 'Crystal optical prism splitting light beside a brass armillary sphere on pale limestone.',
  },
  sciNature: {
    src: '/src/assets/images/concept_science_nature_1798704044540.jpg',
    alt: 'Sliced pearlescent nautilus spiral shell, green fern frond, and antique brass calipers on pale limestone.',
  },
  sciWaves: {
    src: '/src/assets/images/concept_science_waves_1798704060089.jpg',
    alt: 'Concentric crystal-clear water ripples expanding from a suspended brass pendulum sphere in morning light.',
  },
  histGoldweights: {
    src: '/src/assets/images/category_history_1797786344841.jpg',
    alt: 'Cast brass Akan geometric goldweights displayed on a pale museum pedestal.',
  },
  histRosetta: {
    src: '/src/assets/images/concept_history_rosetta_1798704032515.jpg',
    alt: 'Ancient carved dark basalt inscription slab resting on pale limestone beside an archaeologist brush.',
  },
  histSilkRoad: {
    src: '/src/assets/images/concept_history_silk_road_1798704032584.jpg',
    alt: 'Rolled silk fabric swatches, brass compass, star anise, cinnamon, and folded parchment map on travertine.',
  },
  histPrinting: {
    src: '/src/assets/images/concept_history_printing_1798704044004.jpg',
    alt: 'Wooden galley tray filled with cast lead movable type blocks, ink roller, and folded rag paper.',
  },
  histBaghdad: {
    src: '/src/assets/images/concept_history_baghdad_1798704044523.jpg',
    alt: 'Engraved brass astrolabe beside an open manuscript with geometric star diagrams and brass dividers.',
  },
  philSpiral: {
    src: '/src/assets/images/category_philosophy_1797786345210.jpg',
    alt: 'Minimalist stone spiral staircase curving smoothly upward in quiet natural light.',
  },
  philShip: {
    src: '/src/assets/images/concept_philosophy_ship_1798704045334.jpg',
    alt: 'Wooden sailing ship rib frame beside weathered original oak planks and a brass compass on sage linen.',
  },
  econScale: {
    src: '/src/assets/images/discipline_economics_1798704032130.jpg',
    alt: 'Antique brass balance scale on warm limestone beside a linen ledger book, coins, and fountain pen.',
  },
  econCommons: {
    src: '/src/assets/images/concept_economics_commons_1798704061025.jpg',
    alt: 'Sunlit terraced green alpine pastureland crossed by a winding stone stream and wooden footbridge.',
  },
  artsKintsugi: {
    src: '/src/assets/images/concept_arts_kintsugi_1798704032374.jpg',
    alt: 'Handmade dark ceramic tea bowl gracefully mended with slender shimmering gold kintsugi seams.',
  },
  artsCinema: {
    src: '/src/assets/images/concept_arts_cinema_1798704045656.jpg',
    alt: 'Translucent strips of vintage 35mm film beside a brass loupe magnifier on a softly lit ivory light table.',
  },
  artsPerception: {
    src: '/src/assets/images/concept_arts_perception_1798704061142.jpg',
    alt: 'Sculptural sunlit clouds framed through a geometric pale limestone architectural skylight courtyard.',
  },
} as const;

// Exact curated concept-to-photograph mapping
const EXACT_CONCEPT_IMAGES: Record<string, ResolvedImage> = {
  // Linguistics
  'semantic-satiation': IMG.lingHero,
  'auto-antonyms-contronyms': IMG.lingType,
  eggcorns: IMG.lingHero,
  capitonyms: IMG.lingType,
  'garden-path-sentences': IMG.lingWriting,
  heteronyms: IMG.lingSound,
  'gricean-implicature': IMG.lingHero,
  mondegreens: IMG.lingSound,
  spoonerisms: IMG.lingSound,
  'bouba-kiki-effect': IMG.lingSound,

  // Literature
  'ama-ata-aidoo-dilemma-of-a-ghost': IMG.litTheatre,
  'chekhovs-gun': IMG.litTheatre,
  'dramatic-irony': IMG.litTheatre,
  'unreliable-narrator': IMG.litBooks,

  // Science
  'default-mode-network': IMG.sciPrism,
  'doppler-effect': IMG.sciWaves,
  'cognitive-dissonance': IMG.sciPrism,
  biomimicry: IMG.sciNature,

  // History (globally balanced)
  'akan-goldweights-abrammuo': IMG.histGoldweights,
  'rosetta-stone': IMG.histRosetta,
  'silk-road': IMG.histSilkRoad,
  'gutenberg-printing-press': IMG.histPrinting,
  'house-of-wisdom': IMG.histBaghdad,

  // Philosophy
  'chestertons-fence': IMG.philSpiral,
  'ship-of-theseus': IMG.philShip,
  'occams-razor': IMG.philSpiral,

  // Economics
  'goodharts-law': IMG.econScale,
  'opportunity-cost': IMG.econScale,
  'tragedy-of-the-commons': IMG.econCommons,

  // Arts & Culture
  'kuleshov-effect': IMG.artsCinema,
  pareidolia: IMG.artsPerception,
  'wabi-sabi': IMG.artsKintsugi,
};

const DISCIPLINE_POOLS: Record<CategoryId, ResolvedImage[]> = {
  linguistics: [IMG.lingHero, IMG.lingType, IMG.lingSound, IMG.lingWriting],
  literature: [IMG.litBooks, IMG.litTheatre, IMG.lingWriting],
  science: [IMG.sciPrism, IMG.sciWaves, IMG.sciNature],
  history: [
    IMG.histRosetta,
    IMG.histSilkRoad,
    IMG.histPrinting,
    IMG.histBaghdad,
    IMG.histGoldweights,
  ],
  philosophy: [IMG.philSpiral, IMG.philShip, IMG.sciPrism],
  economics: [IMG.econScale, IMG.econCommons, IMG.histSilkRoad],
  arts: [IMG.artsKintsugi, IMG.artsCinema, IMG.artsPerception],
};

// Matches both curated and AI-generated daily discoveries by topic keywords
const KEYWORD_MATCHERS: Array<{ pattern: RegExp; image: ResolvedImage }> = [
  { pattern: /\b(rosetta|hieroglyph|cuneiform|egypt|mesopotami|inscription|stone|carv|archaeolog|tablet|rebus)\b/i, image: IMG.histRosetta },
  { pattern: /\b(silk road|caravan|trade route|spice|compass|maritime|monsoon|voyage|map|cartograph|barter|silent trade)\b/i, image: IMG.histSilkRoad },
  { pattern: /\b(print|gutenberg|press|movable type|typography|font|letterpress|orthograph|alphabet|spelling|jikji|script|writing system)\b/i, image: IMG.histPrinting },
  { pattern: /\b(baghdad|wisdom|astrolabe|islamic|algebra|algorithm|astronom|star|observat|caliph|persia|geometry|manuscript|library)\b/i, image: IMG.histBaghdad },
  { pattern: /\b(akan|ghana|goldweight|abrammuo|adinkra|kente|proverb|west africa|ashanti|asante)\b/i, image: IMG.histGoldweights },
  { pattern: /\b(sound|acoustic|phonet|phonolog|pronunc|syllable|accent|tone|pitch|voice|listen|hear|music|rhythm|speech|melody|mondegreen|spooner)\b/i, image: IMG.lingSound },
  { pattern: /\b(etymolog|origin|word|lexicon|dictionary|syntax|grammar|morpholog|semantic|pragmatic|idiom|translate|bilingual|language)\b/i, image: IMG.lingHero },
  { pattern: /\b(theatre|theater|drama|play|stage|tragedy|comedy|irony|act one|chekhov|shakespeare|opera|perform|monologue)\b/i, image: IMG.litTheatre },
  { pattern: /\b(novel|poem|poetry|story|fiction|narrat|author|prose|essay|satire|myth|fable|literature|character)\b/i, image: IMG.litBooks },
  { pattern: /\b(doppler|wave|ripple|frequency|redshift|pendulum|sound wave|echo|sonar|radar|orbit|gravity|physics)\b/i, image: IMG.sciWaves },
  { pattern: /\b(biomimic|nature|evolution|biology|ecology|shell|spiral|plant|leaf|animal|bird|adaptation|symbiosis|forest)\b/i, image: IMG.sciNature },
  { pattern: /\b(prism|light|brain|memory|neuro|cognitive|psychology|attention|perception|quantum|optics|mind|network)\b/i, image: IMG.sciPrism },
  { pattern: /\b(ship|theseus|boat|plank|timber|identity|vessel|sail|anchor)\b/i, image: IMG.philShip },
  { pattern: /\b(paradox|logic|fallacy|occam|razor|ethics|moral|stoic|epistemolog|thought experiment|philosophy|fence)\b/i, image: IMG.philSpiral },
  { pattern: /\b(commons|pasture|environment|climate|fish|ocean|traffic|public good|community|cooperation|village|nature)\b/i, image: IMG.econCommons },
  { pattern: /\b(econom|market|cost|price|money|incentive|tax|bank|coin|scale|trade|goodhart|game theory|ledger|finance)\b/i, image: IMG.econScale },
  { pattern: /\b(film|cinema|movie|montage|kuleshov|camera|photo|frame|editing|lens|director|shot)\b/i, image: IMG.artsCinema },
  { pattern: /\b(kintsugi|wabi|ceramic|pottery|bowl|gold seam|craft|repair|tea|japan|zen|imperfect|beauty)\b/i, image: IMG.artsKintsugi },
  { pattern: /\b(pareidolia|cloud|face|sky|illusion|architect|courtyard|shadow|color|colour|pattern|visual|art)\b/i, image: IMG.artsPerception },
];

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

/**
 * Selects the most accurate photograph for a discovery based on exact ID,
 * subcategory/title/concept keyword signals, and a deterministic daily rotation
 * within its discipline so images stay accurate and visibly fresh every day.
 */
export function resolveDiscoveryImage(
  discovery: Pick<Discovery, 'id' | 'categoryId' | 'subcategory' | 'title' | 'concept'>,
  dateIso = ''
): ResolvedImage {
  if (EXACT_CONCEPT_IMAGES[discovery.id]) {
    return EXACT_CONCEPT_IMAGES[discovery.id];
  }

  const haystack = `${discovery.title} ${discovery.subcategory} ${discovery.concept}`;
  // Check keyword matchers prioritizing subcategory/title first for highest accuracy
  const tightHaystack = `${discovery.title} ${discovery.subcategory}`;
  for (const matcher of KEYWORD_MATCHERS) {
    if (matcher.pattern.test(tightHaystack)) {
      return matcher.image;
    }
  }
  for (const matcher of KEYWORD_MATCHERS) {
    if (matcher.pattern.test(haystack)) {
      return matcher.image;
    }
  }

  const pool = DISCIPLINE_POOLS[discovery.categoryId] || DISCIPLINE_POOLS.linguistics;
  const seed = hashString(`${discovery.id}:${dateIso}`);
  return pool[seed % pool.length];
}
