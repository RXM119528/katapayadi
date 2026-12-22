export interface SanskritSyllableStep {
  index: number;
  devanagari: string;
  iast: string;
  effectiveConsonant: string;
  group: 'ka-varga' | 'ta-varga' | 'pa-varga' | 'ya-varga';
  digit: number;
  conjunctNote?: string;
}

/**
 * Authentic Kerala School (Sadratnamala, Sankara Varman, summarizing Madhava's pi)
 * Katapayadi chronogram encoding pi to 17 decimal places:
 *   भद्राम्बुधिसिद्धजन्मगणितश्रद्धास्मयद्भूपगीः
 *   bhadrāmbudhisiddhajanmagaṇitaśraddhāsmayadbhūpagīḥ
 *
 * Historical rules demonstrated:
 * 1. Vowels carry no numeric value (only consonants count).
 * 2. In a conjunct consonant cluster (e.g. "drā", "mbu", "nma"), ONLY the final
 *    consonant attached to the vowel counts.
 * 3. "Aṅkānāṁ vāmato gatiḥ" — digits are reversed right-to-left to read the number:
 *    423979853562951413  -->  3.14159265358979324
 */
export const SADRATNAMALA_PI_STEPS: SanskritSyllableStep[] = [
  { index: 1, devanagari: 'भ', iast: 'bha', effectiveConsonant: 'bha (भ)', group: 'pa-varga', digit: 4 },
  {
    index: 2,
    devanagari: 'द्रा',
    iast: 'drā',
    effectiveConsonant: 'ra (र)',
    group: 'ya-varga',
    digit: 2,
    conjunctNote: 'Conjunct d+r → only final consonant r counts',
  },
  {
    index: 3,
    devanagari: 'म्बु',
    iast: 'mbu',
    effectiveConsonant: 'ba (ब)',
    group: 'pa-varga',
    digit: 3,
    conjunctNote: 'Conjunct m+b → only final consonant b counts',
  },
  { index: 4, devanagari: 'धि', iast: 'dhi', effectiveConsonant: 'dha (ध)', group: 'ta-varga', digit: 9 },
  { index: 5, devanagari: 'सि', iast: 'si', effectiveConsonant: 'sa (स)', group: 'ya-varga', digit: 7 },
  {
    index: 6,
    devanagari: 'द्ध',
    iast: 'ddha',
    effectiveConsonant: 'dha (ध)',
    group: 'ta-varga',
    digit: 9,
    conjunctNote: 'Conjunct d+dh → only final consonant dh counts',
  },
  { index: 7, devanagari: 'ज', iast: 'ja', effectiveConsonant: 'ja (ज)', group: 'ka-varga', digit: 8 },
  {
    index: 8,
    devanagari: 'न्म',
    iast: 'nma',
    effectiveConsonant: 'ma (म)',
    group: 'pa-varga',
    digit: 5,
    conjunctNote: 'Conjunct n+m → only final consonant m counts',
  },
  { index: 9, devanagari: 'ग', iast: 'ga', effectiveConsonant: 'ga (ग)', group: 'ka-varga', digit: 3 },
  { index: 10, devanagari: 'णि', iast: 'ṇi', effectiveConsonant: 'ṇa (ण)', group: 'ta-varga', digit: 5 },
  { index: 11, devanagari: 'त', iast: 'ta', effectiveConsonant: 'ta (त)', group: 'ta-varga', digit: 6 },
  {
    index: 12,
    devanagari: 'श्र',
    iast: 'śra',
    effectiveConsonant: 'ra (र)',
    group: 'ya-varga',
    digit: 2,
    conjunctNote: 'Conjunct ś+r → only final consonant r counts',
  },
  {
    index: 13,
    devanagari: 'द्धा',
    iast: 'ddhā',
    effectiveConsonant: 'dha (ध)',
    group: 'ta-varga',
    digit: 9,
    conjunctNote: 'Conjunct d+dh → only final consonant dh counts',
  },
  {
    index: 14,
    devanagari: 'स्म',
    iast: 'sma',
    effectiveConsonant: 'ma (म)',
    group: 'pa-varga',
    digit: 5,
    conjunctNote: 'Conjunct s+m → only final consonant m counts',
  },
  { index: 15, devanagari: 'य', iast: 'ya', effectiveConsonant: 'ya (य)', group: 'ya-varga', digit: 1 },
  {
    index: 16,
    devanagari: 'द्भू',
    iast: 'dbhū',
    effectiveConsonant: 'bha (भ)',
    group: 'pa-varga',
    digit: 4,
    conjunctNote: 'Conjunct d+bh → only final consonant bh counts',
  },
  { index: 17, devanagari: 'प', iast: 'pa', effectiveConsonant: 'pa (प)', group: 'pa-varga', digit: 1 },
  { index: 18, devanagari: 'गीः', iast: 'gīḥ', effectiveConsonant: 'ga (ग)', group: 'ka-varga', digit: 3 },
];

export const SANSKRIT_KATAPAYADI_ROWS = [
  {
    name: 'ka-ādi (क-आदि)',
    items: ['क ka=1', 'ख kha=2', 'ग ga=3', 'घ gha=4', 'ङ ṅa=5', 'च ca=6', 'छ cha=7', 'ज ja=8', 'झ jha=9', 'ञ ña=0'],
  },
  {
    name: 'ṭa-ādi (ट-आदि)',
    items: ['ट ṭa=1', 'ठ ṭha=2', 'ड ḍa=3', 'ढ ḍha=4', 'ण ṇa=5', 'त ta=6', 'थ tha=7', 'द da=8', 'ध dha=9', 'न na=0'],
  },
  {
    name: 'pa-ādi (प-आदि)',
    items: ['प pa=1', 'फ pha=2', 'ब ba=3', 'भ bha=4', 'म ma=5'],
  },
  {
    name: 'ya-ādi (य-आदि)',
    items: ['य ya=1', 'र ra=2', 'ल la=3', 'व va=4', 'श śa=5', 'ष ṣa=6', 'स sa=7', 'ह ha=8'],
  },
];

export function decodeSadratnamalaPi(): {
  forwardDigits: string;
  reversedDigits: string;
  formattedPi: string;
} {
  const forwardDigits = SADRATNAMALA_PI_STEPS.map((s) => String(s.digit)).join('');
  const reversedDigits = forwardDigits.split('').reverse().join('');
  const formattedPi = `${reversedDigits[0]}.${reversedDigits.slice(1)}`;
  return { forwardDigits, reversedDigits, formattedPi };
}
