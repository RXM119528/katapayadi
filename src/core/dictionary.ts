import {
  applyDigitKey,
  computeLuhnCheckDigit,
  wordToDigitNatural,
  wordToDigitsDense,
  type BackupFormat,
  type EncodingMode,
  type TableLetters,
} from './katapayadi.ts';
import { buildCheckedLines } from './paperFormat.ts';
import { STANDARD_TABLE, tableLetters, type Table } from './tables.ts';

export type DisguiseTheme = 'grocery' | 'recipe' | 'travel' | 'poem';

export interface ThemeMeta {
  id: DisguiseTheme;
  name: string;
  tagline: string;
  headerPreview: string;
  linePrefix: string;
}

export const THEMES: ThemeMeta[] = [
  {
    id: 'grocery',
    name: 'Grocery List',
    tagline: 'Produce, pantry staples & fridge notes',
    headerPreview: 'Weekend Market List',
    linePrefix: '• ',
  },
  {
    id: 'recipe',
    name: 'Kitchen Recipe',
    tagline: 'Ingredients, herbs & cooking steps',
    headerPreview: 'Sunday Pantry Soup',
    linePrefix: '',
  },
  {
    id: 'travel',
    name: 'Travel Diary',
    tagline: 'Routes, transit, stops & weather notes',
    headerPreview: 'Coastline Field Notes',
    linePrefix: '',
  },
  {
    id: 'poem',
    name: 'Short Poem',
    tagline: 'Nature imagery, sky, tide & quiet verse',
    headerPreview: 'Evening Notebook',
    linePrefix: '',
  },
];

/**
 * Curated themed English wordlists. Every list includes 1-, 2-, 3-, and 4-consonant
 * words so both Dense Mode (every consonant) and Natural Mode (first consonant per word)
 * produce genuinely readable, organic-sounding text.
 */
const THEME_WORDS: Record<DisguiseTheme, string[]> = {
  grocery: [
    // 1-consonant staples (common everyday words first)
    'tea', 'oat', 'oil', 'pie', 'pea', 'rye', 'soy', 'yam', 'ice', 'ale', 'eel',
    'aloe', 'bay', 'day', 'ivy', 'oak', 'hay', 'joy', 'way', 'key', 'sea',
    // 2-3+ consonant grocery staples
    'cake', 'lean', 'line', 'lime', 'ham', 'jam', 'bun', 'nut', 'cod', 'fig', 'egg', 'dip', 'gin', 'rum', 'gum',
    'milk', 'eggs', 'rice', 'oats', 'lime', 'pear', 'plum', 'figs', 'corn', 'peas', 'leek',
    'kale', 'tuna', 'beet', 'date', 'soup', 'cake', 'soda', 'loaf', 'taco', 'bean', 'pita',
    'miso', 'brie', 'feta', 'tofu', 'kiwi', 'veal', 'pork', 'beef', 'lamb', 'duck', 'crab',
    'clam', 'sage', 'dill', 'mint', 'salt', 'zest', 'whey', 'curd', 'flan', 'tart', 'roll',
    'wrap', 'chip', 'dip', 'cola', 'wine', 'beer', 'mead', 'plum', 'yuzu', 'okra', 'taro',
    'nori', 'sake', 'boba', 'chia', 'flax', 'hemp', 'malt', 'bran', 'grit', 'suet', 'lard',
    'apple', 'lemon', 'mango', 'onion', 'olive', 'pasta', 'flour', 'sugar', 'cocoa', 'peach',
    'grape', 'guava', 'chili', 'curry', 'broth', 'bread', 'cream', 'bacon', 'steak', 'salad',
    'salsa', 'thyme', 'clove', 'anise', 'cumin', 'maple', 'cider', 'latte', 'mocha', 'juice',
    'water', 'honey', 'berry', 'melon', 'bagel', 'donut', 'candy', 'jelly', 'syrup', 'gravy',
    'sauce', 'scone', 'crepe', 'wafer', 'yeast', 'basil', 'chive', 'caper', 'chard', 'beets',
    'dates', 'limes', 'pears', 'plums', 'beans', 'olives', 'butter', 'cheese', 'yogurt',
    'tomato', 'potato', 'carrot', 'celery', 'radish', 'pepper', 'ginger', 'garlic', 'walnut',
    'almond', 'peanut', 'raisin', 'noodle', 'muffin', 'waffle', 'cereal', 'pickle', 'salmon',
    'shrimp', 'turkey', 'lentil', 'quinoa', 'hummus', 'bananas', 'oranges', 'spinach',
    'avocado', 'oatmeal', 'popcorn', 'vinegar', 'mustard', 'ketchup', 'vanilla', 'nutmeg',
    'paprika', 'oregano', 'parsley', 'cilantro', 'broccoli', 'cucumber', 'zucchini',
    'eggplant', 'apricot', 'coconut', 'cashew', 'pecan', 'hazelnut', 'pistachio', 'espresso',
    'sardine', 'anchovy', 'ricotta', 'cheddar', 'gouda', 'gruyere', 'salami', 'chorizo',
    'ramen', 'udon', 'pesto', 'aioli', 'tahini', 'kimchi', 'tempeh', 'seitan', 'polenta',
    'couscous', 'risotto', 'gnocchi', 'ravioli', 'biscuit', 'pretzel', 'cracker', 'granola',
    'sorbet', 'gelato', 'custard', 'pudding', 'brownie', 'truffle', 'fudge', 'toffee',
    'ripe', 'fresh', 'sweet', 'whole', 'raw', 'warm', 'cold', 'iced', 'dried', 'aged',
    'baked', 'salted', 'spiced', 'smoked', 'sliced', 'diced', 'extra', 'large', 'small',
    'organic', 'local', 'green', 'red', 'gold', 'wild', 'dark', 'pure', 'plain', 'rich',
  ],
  recipe: [
    // 1-consonant kitchen words
    'oil', 'tea', 'oat', 'pie', 'pea', 'rye', 'soy', 'yam', 'ice', 'eat', 'ate', 'use',
    'aloe', 'ouzo', 'bay', 'oak', 'way', 'key', 'air', 'hue', 'age', 'day', 'ivy', 'joy',
    // Kitchen verbs, tools, spices, textures
    'pan', 'pot', 'wok', 'lid', 'cup', 'jar', 'tin', 'mix', 'rub', 'fry', 'cut', 'dip',
    'dab', 'pad', 'pat', 'raw', 'hot', 'dry', 'wet', 'fat', 'ham', 'jam', 'egg', 'cod',
    'bake', 'boil', 'stir', 'chop', 'dice', 'sear', 'pour', 'fold', 'whip', 'zest', 'mash',
    'stew', 'peel', 'soak', 'wash', 'trim', 'coat', 'toss', 'melt', 'cook', 'brew', 'warm',
    'cool', 'slow', 'soft', 'fine', 'thin', 'cube', 'bowl', 'oven', 'heat', 'salt', 'herb',
    'sage', 'dill', 'mint', 'lime', 'pear', 'milk', 'rice', 'oats', 'corn', 'leek', 'kale',
    'soup', 'cake', 'loaf', 'bean', 'miso', 'tofu', 'brie', 'feta', 'wine', 'beer', 'zest',
    'dash', 'drop', 'half', 'pint', 'gram', 'dish', 'fork', 'tray', 'rack', 'vent', 'burn',
    'char', 'cure', 'seal', 'rest', 'cool', 'chill', 'drain', 'rinse', 'whisk', 'slice',
    'grate', 'knead', 'roast', 'toast', 'broil', 'glaze', 'steam', 'saute', 'brine', 'puree',
    'steep', 'mince', 'crush', 'blend', 'brown', 'poach', 'braise', 'grill', 'smoke', 'serve',
    'taste', 'plate', 'ladle', 'sieve', 'spoon', 'knife', 'scale', 'timer', 'flame', 'crust',
    'dough', 'sauce', 'gravy', 'stock', 'broth', 'cream', 'flour', 'sugar', 'honey', 'olive',
    'onion', 'lemon', 'mango', 'chili', 'curry', 'basil', 'thyme', 'clove', 'cumin', 'anise',
    'maple', 'cider', 'water', 'yeast', 'pasta', 'bread', 'bacon', 'juice', 'syrup', 'pinch',
    'ounce', 'liter', 'layer', 'glaze', 'crumb', 'froth', 'foam', 'simmer', 'reduce',
    'butter', 'garlic', 'ginger', 'pepper', 'tomato', 'potato', 'carrot', 'celery', 'radish',
    'cheese', 'yogurt', 'noodle', 'muffin', 'waffle', 'pickle', 'salmon', 'shrimp', 'lentil',
    'vinegar', 'mustard', 'vanilla', 'nutmeg', 'paprika', 'oregano', 'parsley', 'rosemary',
    'tarragon', 'cardamom', 'turmeric', 'cinnamon', 'shallot', 'scallion', 'skillet',
    'kettle', 'grater', 'peeler', 'funnel', 'spatula', 'colander', 'saucepan', 'casserole',
    'season', 'drizzle', 'sprinkle', 'garnish', 'marinate', 'caramel', 'infuse', 'strain',
    'golden', 'crispy', 'tender', 'creamy', 'velvet', 'savory', 'tangy', 'smoky', 'herbed',
    'gentle', 'medium', 'steady', 'bright', 'fragrant', 'toasted', 'chilled', 'beaten',
  ],
  travel: [
    // 1-consonant travel words
    'bay', 'sea', 'way', 'via', 'air', 'oar', 'quay', 'day', 'era', 'ice', 'oak', 'tea',
    'key', 'ave', 'auto', 'euro', 'area', 'out', 'far', 'zoo', 'joy', 'hue', 'oil', 'ale',
    // Transit, lodging, places, gear, weather
    'map', 'bus', 'cab', 'van', 'jet', 'sun', 'sky', 'fog', 'inn', 'pub', 'spa', 'dam',
    'bar', 'hut', 'bag', 'hat', 'cap', 'tag', 'zip', 'run', 'jog', 'row', 'ski', 'hop',
    'pier', 'dock', 'road', 'path', 'lane', 'cake', 'cafe', 'gate', 'hall', 'menu', 'seat', 'trip',
    'tour', 'view', 'peak', 'hill', 'lake', 'pond', 'dune', 'cave', 'arch', 'fort', 'dome',
    'port', 'ship', 'boat', 'sail', 'rail', 'tram', 'taxi', 'walk', 'hike', 'swim', 'camp',
    'tent', 'pack', 'coat', 'boot', 'pass', 'visa', 'coin', 'fare', 'note', 'card', 'dawn',
    'noon', 'dusk', 'rain', 'wind', 'snow', 'mist', 'tide', 'wave', 'sand', 'reef', 'pine',
    'palm', 'town', 'city', 'park', 'mile', 'exit', 'stop', 'line', 'zone', 'west', 'east',
    'north', 'south', 'pier', 'isle', 'cape', 'cove', 'gulf', 'ford', 'moor', 'vale', 'glen',
    'hotel', 'motel', 'lodge', 'cabin', 'villa', 'train', 'ferry', 'plane', 'metro', 'trail',
    'ridge', 'cliff', 'coast', 'beach', 'river', 'canal', 'fjord', 'delta', 'oasis', 'mesa',
    'plaza', 'tower', 'ruins', 'mural', 'guide', 'photo', 'diary', 'clock', 'entry', 'lobby',
    'suite', 'berth', 'cabin', 'aisle', 'board', 'check', 'stamp', 'entry', 'route', 'track',
    'ferry', 'kayak', 'yacht', 'barge', 'wagon', 'rover', 'jeep', 'vespa', 'cycle', 'boots',
    'scarf', 'gloves', 'cloak', 'pouch', 'trunk', 'chest', 'flask', 'torch', 'radio', 'watch',
    'harbor', 'island', 'valley', 'canyon', 'desert', 'forest', 'meadow', 'glacier', 'summit',
    'bridge', 'tunnel', 'avenue', 'street', 'market', 'bazaar', 'museum', 'temple', 'shrine',
    'palace', 'castle', 'garden', 'arcade', 'station', 'airport', 'terminal', 'customs',
    'ticket', 'ticket', 'voucher', 'receipt', 'compass', 'lantern', 'journal', 'postcard',
    'luggage', 'backpack', 'suitcase', 'passport', 'boarding', 'layover', 'transit', 'express',
    'scenic', 'coastal', 'alpine', 'remote', 'quiet', 'sunny', 'windy', 'misty', 'rainy',
    'snowy', 'early', 'late', 'north', 'south', 'upper', 'lower', 'olden', 'local', 'rapid',
  ],
  poem: [
    // 1-consonant poetic words
    'dew', 'sea', 'sky', 'bay', 'oak', 'ivy', 'air', 'ear', 'era', 'ode', 'eve', 'ray',
    'oar', 'orb', 'hue', 'joy', 'jay', 'way', 'awe', 'ice', 'ale', 'oil', 'tea', 'hay',
    'aura', 'aloe', 'quay', 'zoo', 'ooze', 'day', 'doe', 'bee', 'emu', 'yam', 'rye', 'pie',
    // Evocative imagery
    'sun', 'fog', 'elm', 'ash', 'fir', 'owl', 'fox', 'hum', 'bow', 'arc', 'urn', 'gem',
    'dim', 'red', 'zen', 'wen', 'fen', 'bog', 'bud', 'pod', 'web', 'fin', 'fur', 'paw',
    'moon', 'star', 'dawn', 'dusk', 'mist', 'rain', 'wind', 'snow', 'hail', 'gale', 'wave',
    'tide', 'foam', 'lake', 'pond', 'glen', 'vale', 'hill', 'peak', 'leaf', 'fern', 'moss',
    'reed', 'vine', 'rose', 'lily', 'iris', 'sage', 'pine', 'bark', 'root', 'seed', 'glow',
    'hush', 'song', 'echo', 'bell', 'wing', 'dove', 'wren', 'swan', 'moth', 'fawn', 'wolf',
    'bear', 'deer', 'path', 'gate', 'arch', 'wall', 'lamp', 'fire', 'gold', 'ruby', 'jade',
    'opal', 'blue', 'gray', 'pale', 'deep', 'soft', 'calm', 'slow', 'warm', 'cool', 'wild',
    'lone', 'afar', 'pure', 'true', 'vast', 'dusk', 'glow', 'wisp', 'veil', 'loam', 'silt',
    'rift', 'cove', 'cape', 'isle', 'moor', 'step', 'sigh', 'note', 'lute', 'harp', 'lyre',
    'ember', 'spark', 'flame', 'frost', 'sleet', 'storm', 'cloud', 'vapor', 'brook', 'creek',
    'river', 'ocean', 'shore', 'cliff', 'ridge', 'stone', 'flint', 'slate', 'chalk', 'amber',
    'ivory', 'pearl', 'agate', 'topaz', 'ochre', 'umber', 'azure', 'lilac', 'olive', 'cedar',
    'birch', 'alder', 'aspen', 'maple', 'hazel', 'rowan', 'holly', 'briar', 'thorn', 'petal',
    'bloom', 'lotus', 'poppy', 'aster', 'peony', 'thyme', 'myrrh', 'robin', 'finch', 'heron',
    'crane', 'egret', 'raven', 'swift', 'larks', 'otter', 'badger', 'shadow', 'silver',
    'golden', 'velvet', 'silken', 'quiet', 'still', 'gentle', 'hollow', 'narrow', 'hidden',
    'fading', 'rising', 'falling', 'drifting', 'glowing', 'whisper', 'murmur', 'lantern',
    'harbor', 'meadow', 'forest', 'valley', 'canyon', 'summit', 'horizon', 'twilight',
    'solstice', 'equinox', 'monsoon', 'zephyr', 'breeze', 'current', 'ripple', 'mirage',
  ],
};

/**
 * Universal fallback words ensuring EVERY single consonant (all 20) has multiple clean
 * 1-consonant words, plus rich common 2-consonant words so ANY digit sequence under
 * ANY tableShift (0..9) always solves cleanly.
 */
const UNIVERSAL_WORDS: string[] = [
  // Single-consonant guarantees for all 20 consonants:
  // B, N, C, P, D, Q, F, R, G, S, H, T, J, V, K, W, L, X, M, Z
  'bay', 'bee', 'boa', 'boy', 'buy', 'bye',
  'one', 'any', 'ion', 'neo', 'no', 'in', 'on',
  'ice', 'cue', 'ace', 'icy', 'eco',
  'pie', 'pea', 'ape', 'pay', 'up',
  'day', 'dew', 'doe', 'due', 'dye', 'aid', 'ode', 'idea', 'audio',
  'quay',
  'fee', 'foe', 'fey', 'oaf', 'of',
  'rye', 'roe', 'ore', 'air', 'ear', 'era', 'our', 'oar', 'ray', 'area', 'aura', 'euro',
  'age', 'ego', 'ago', 'guy', 'go',
  'sea', 'soy', 'say', 'see', 'use', 'easy', 'asia', 'so',
  'hay', 'hue', 'hey', 'aha', 'oh',
  'tea', 'oat', 'toe', 'tie', 'ate', 'eat', 'out', 'auto', 'toy',
  'joy', 'jay', 'joe',
  'ivy', 'via', 'eve', 'ova', 'ave', 'vie',
  'oak', 'key', 'koi', 'yak', 'eke', 'uke', 'auk',
  'way', 'awe', 'owe', 'ewe', 'wee', 'woe', 'woo',
  'oil', 'ale', 'eel', 'lay', 'lea', 'lei', 'lie', 'aloe', 'olio',
  'axe', 'ox', 'ex',
  'yam', 'emu', 'aim', 'may', 'moo', 'my',
  'zoo', 'ooze', 'ouzo', 'zoe',
  // Common everyday 2-3 consonant glue words
  'fun', 'house', 'rents', 'home', 'room', 'door', 'book', 'page', 'note', 'line',
  'time', 'year', 'week', 'hour', 'name', 'hand', 'mind', 'plan', 'list', 'item',
  'blue', 'gold', 'warm', 'cool', 'soft', 'calm', 'good', 'fine', 'open', 'near',
  'deep', 'wide', 'high', 'long', 'fast', 'slow', 'pure', 'real', 'true', 'bold',
  'safe', 'free', 'kind', 'wise', 'bright', 'clear', 'clean', 'fresh', 'quiet', 'green',
];

function dedupeWords(words: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of words) {
    const w = raw.trim().toLowerCase();
    if (!w || seen.has(w)) continue;
    seen.add(w);
    out.push(w);
  }
  return out;
}

export interface WordCandidate {
  word: string;
  inTheme: boolean;
}

export interface DisguiseWordSlot {
  id: string;
  word: string;
  digits: string;
  isCheckDigitSlot: boolean;
  lineIndex: number;
  alternatives: WordCandidate[];
}

export interface DisguiseSolution {
  mode: EncodingMode;
  theme: DisguiseTheme;
  tableShift: TableLetters;
  slots: DisguiseWordSlot[];
  lines: DisguiseWordSlot[][];
  encodedDigitsWithChecks: string;
  plainText: string;
}

function buildDenseIndex(
  theme: DisguiseTheme,
  tableShift: TableLetters,
): Map<string, WordCandidate[]> {
  const index = new Map<string, WordCandidate[]>();
  const themeList = dedupeWords(THEME_WORDS[theme]);
  const themeSet = new Set(themeList);

  const otherThemeWords: string[] = [];
  for (const t of Object.keys(THEME_WORDS) as DisguiseTheme[]) {
    if (t !== theme) otherThemeWords.push(...THEME_WORDS[t]);
  }
  const fallbackList = dedupeWords([...UNIVERSAL_WORDS, ...otherThemeWords]).filter(
    (w) => !themeSet.has(w),
  );

  const addWord = (word: string, inTheme: boolean) => {
    const sig = wordToDigitsDense(word, tableShift);
    if (!sig) return;
    let bucket = index.get(sig);
    if (!bucket) {
      bucket = [];
      index.set(sig, bucket);
    }
    bucket.push({ word, inTheme });
  };

  for (const w of themeList) addWord(w, true);
  for (const w of fallbackList) addWord(w, false);

  return index;
}

function buildNaturalIndex(
  theme: DisguiseTheme,
  tableShift: TableLetters,
): Map<string, WordCandidate[]> {
  const index = new Map<string, WordCandidate[]>();
  const themeList = dedupeWords(THEME_WORDS[theme]);
  const themeSet = new Set(themeList);
  const fallbackList = dedupeWords(UNIVERSAL_WORDS).filter((w) => !themeSet.has(w));

  const addWord = (word: string, inTheme: boolean) => {
    // Prefer richer words (>= 3 chars) in Natural mode
    if (word.length < 3 && !inTheme) return;
    const d = wordToDigitNatural(word, tableShift);
    if (!d) return;
    let bucket = index.get(d);
    if (!bucket) {
      bucket = [];
      index.set(d, bucket);
    }
    bucket.push({ word, inTheme });
  };

  for (const w of themeList) addWord(w, true);
  for (const w of fallbackList) addWord(w, false);

  return index;
}

/** Deterministic PRNG (Mulberry32) so "Shuffle Disguise" gives repeatable variety */
function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickFromCandidates(
  candidates: WordCandidate[],
  usedRecently: Set<string>,
  rng: () => number,
): WordCandidate {
  const themeOnes = candidates.filter((c) => c.inTheme);
  const pool = themeOnes.length > 0 ? themeOnes : candidates;
  const fresh = pool.filter((c) => !usedRecently.has(c.word));
  const finalPool = fresh.length > 0 ? fresh : pool;
  const idx = Math.floor(rng() * finalPool.length);
  return finalPool[idx] ?? candidates[0]!;
}

export function getAlternativesForDigits(
  digits: string,
  mode: EncodingMode,
  theme: DisguiseTheme,
  tableShift: TableLetters,
): WordCandidate[] {
  const index =
    mode === 'dense' ? buildDenseIndex(theme, tableShift) : buildNaturalIndex(theme, tableShift);
  const list = index.get(digits) ?? [];
  return list.slice(0, 32);
}

export function formatSlotWord(word: string, isLineStart: boolean, theme: DisguiseTheme): string {
  if (isLineStart || theme === 'grocery') {
    return word.charAt(0).toUpperCase() + word.slice(1);
  }
  return word;
}

export function formatSolutionPlainText(lines: DisguiseWordSlot[][], theme: DisguiseTheme): string {
  return lines
    .map((line) =>
      line
        .map((slot, idx) => formatSlotWord(slot.word, idx === 0, theme))
        .join(theme === 'grocery' ? ', ' : ' '),
    )
    .join('\n');
}

export interface SolveOptions {
  digits: string;
  mode: EncodingMode;
  theme: DisguiseTheme;
  tableShift?: TableLetters;
  /** Optional Playground personal Mod-10 key — applied AFTER check digits (v2 order). */
  keyDigits?: string;
  useCheckDigits?: boolean;
  seed?: number;
  wordsPerNaturalLine?: number;
}

/**
 * Encodes a digit string into natural themed English words using either:
 * - Dense Mode (every consonant = 1 digit, DP-optimized for natural multi-digit theme words)
 * - Natural Mode (first consonant per word = 1 digit, chunked into lines with per-line Luhn check)
 */
export function solveDisguise(options: SolveOptions): DisguiseSolution {
  const {
    digits,
    mode,
    theme,
    tableShift = 0,
    keyDigits = '',
    useCheckDigits = true,
    seed = 42,
    wordsPerNaturalLine = 5,
  } = options;

  const cleanDigits = digits.replace(/\D/g, '');
  if (!cleanDigits) {
    return {
      mode,
      theme,
      tableShift,
      slots: [],
      lines: [],
      encodedDigitsWithChecks: '',
      plainText: '',
    };
  }

  const rng = makeRng(seed);
  const usedWords = new Set<string>();
  const cleanKey = keyDigits.replace(/\D/g, '');

  if (mode === 'natural') {
    const index = buildNaturalIndex(theme, tableShift);
    const lines: DisguiseWordSlot[][] = [];
    const allSlots: DisguiseWordSlot[] = [];
    let encodedDigitsWithChecks = '';
    let keyCursor = 0;

    for (let offset = 0, lineIndex = 0; offset < cleanDigits.length; offset += wordsPerNaturalLine, lineIndex += 1) {
      const chunk = cleanDigits.slice(offset, offset + wordsPerNaturalLine);
      const linePreKey = useCheckDigits ? chunk + computeLuhnCheckDigit(chunk) : chunk;
      // v2 order (Finding #5 fix): compute Luhn check digit BEFORE applying personal Mod-10 key!
      let lineDigits = linePreKey;
      if (cleanKey) {
        let shifted = '';
        for (let i = 0; i < linePreKey.length; i += 1) {
          const d = Number(linePreKey[i]);
          const k = Number(cleanKey[(keyCursor + i) % cleanKey.length]);
          shifted += String((d + k) % 10);
        }
        keyCursor += linePreKey.length;
        lineDigits = shifted;
      }
      encodedDigitsWithChecks += lineDigits;

      const lineSlots: DisguiseWordSlot[] = [];
      for (let i = 0; i < lineDigits.length; i += 1) {
        const d = lineDigits[i]!;
        const candidates = index.get(d) ?? [{ word: 'tea', inTheme: false }];
        const chosen = pickFromCandidates(candidates, usedWords, rng);
        usedWords.add(chosen.word);

        const slot: DisguiseWordSlot = {
          id: `n-${lineIndex}-${i}`,
          word: chosen.word,
          digits: d,
          isCheckDigitSlot: useCheckDigits && i === lineDigits.length - 1,
          lineIndex,
          alternatives: candidates.slice(0, 28),
        };
        lineSlots.push(slot);
        allSlots.push(slot);
      }
      lines.push(lineSlots);
    }

    return {
      mode,
      theme,
      tableShift,
      slots: allSlots,
      lines,
      encodedDigitsWithChecks,
      plainText: formatSolutionPlainText(lines, theme),
    };
  }

  // Dense Mode: compute Luhn check digit BEFORE applying personal key (Finding #5 fix)
  const preKeyDigits = useCheckDigits
    ? cleanDigits + computeLuhnCheckDigit(cleanDigits)
    : cleanDigits;
  const targetDigits = cleanKey ? applyDigitKey(preKeyDigits, cleanKey, 'encode') : preKeyDigits;
  const index = buildDenseIndex(theme, tableShift);
  const n = targetDigits.length;
  const maxChunkLen = 6;

  // dpCost[i] = minimum cost to encode targetDigits[i..n]
  const dpCost = new Array<number>(n + 1).fill(Infinity);
  const dpNext = new Array<number>(n + 1).fill(-1);
  dpCost[n] = 0;

  for (let i = n - 1; i >= 0; i -= 1) {
    const maxLen = Math.min(maxChunkLen, n - i);
    for (let len = 1; len <= maxLen; len += 1) {
      const slice = targetDigits.slice(i, i + len);
      const candidates = index.get(slice);
      if (!candidates || candidates.length === 0) continue;

      const hasThemeWord = candidates.some((c) => c.inTheme);
      // Prefer 2-4 digit theme words; add small jitter so shuffling explores alternate partitions!
      let stepCost = hasThemeWord ? 10 : 28;
      if (len === 1) stepCost += hasThemeWord ? 7 : 18;
      else if (len === 2) stepCost += 1;
      else if (len === 3) stepCost += 0;
      else if (len === 4) stepCost += 0.5;
      else stepCost += 2;

      const jitter = rng() * 2.5;
      const total = stepCost + jitter + dpCost[i + len]!;
      if (total < dpCost[i]!) {
        dpCost[i] = total;
        dpNext[i] = i + len;
      }
    }
  }

  const allSlots: DisguiseWordSlot[] = [];
  let cursor = 0;
  let slotIdx = 0;
  while (cursor < n) {
    const next = dpNext[cursor]!;
    const end = next > cursor ? next : cursor + 1;
    const slice = targetDigits.slice(cursor, end);
    const candidates = index.get(slice) ?? [{ word: 'tea', inTheme: false }];
    const chosen = pickFromCandidates(candidates, usedWords, rng);
    usedWords.add(chosen.word);

    allSlots.push({
      id: `d-${slotIdx}`,
      word: chosen.word,
      digits: slice,
      isCheckDigitSlot: useCheckDigits && end === n,
      lineIndex: Math.floor(slotIdx / 4),
      alternatives: candidates.slice(0, 28),
    });
    cursor = end;
    slotIdx += 1;
  }

  // Group into tidy lines of up to 4 words for readability
  const lines: DisguiseWordSlot[][] = [];
  for (let i = 0; i < allSlots.length; i += 4) {
    lines.push(allSlots.slice(i, i + 4));
  }

  return {
    mode,
    theme,
    tableShift,
    slots: allSlots,
    lines,
    encodedDigitsWithChecks: targetDigits,
    plainText: formatSolutionPlainText(lines, theme),
  };
}

/**
 * Encodes a code for a printed sheet (no personal key,
 * two check digits per line that also cover the line's place, see paperFormat.ts).
 */
export function solveDigitBookBackup(
  rawDigits: string,
  format: BackupFormat,
  theme: DisguiseTheme,
  seed = 42,
  table: Table = STANDARD_TABLE,
): {
  groups: string[];
  lineTexts: string[];
  plainText: string;
} {
  const groups = buildCheckedLines(rawDigits, format, table);
  const lineTexts = groups.map((groupWithCheck, idx) => {
    const sol = solveDisguise({
      digits: groupWithCheck,
      mode: 'dense',
      theme,
      tableShift: tableLetters(table),
      useCheckDigits: false, // check digits are already appended to each line
      seed: seed + idx * 31,
    });
    return sol.slots
      .map((s, si) => formatSlotWord(s.word, si === 0, theme))
      .join(theme === 'grocery' ? ', ' : ' ');
  });

  return {
    groups,
    lineTexts,
    plainText: lineTexts.join('\n'),
  };
}
