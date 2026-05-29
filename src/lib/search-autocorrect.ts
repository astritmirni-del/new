/**
 * Search autocorrection utilities
 * Provides spell-check and typo correction for search queries
 */

// Common business/service categories in Albanian
const CATEGORY_ALIASES: Record<string, string[]> = {
  berber: ["berberier", "berberit", "barbershop"],
  doktor: ["doktori", "lekari", "mjek"],
  dentist: ["dentisti", "stomatoleg", "zëshum"],
  restoran: ["restaurant", "restorant", "pica", "ushqim"],
  hotel: ["hoteli", "strehim", "qendrimi"],
  spa: ["terapi", "masazh", "bukuri"],
  gym: ["fitnes", "fitnesscenter", "kulturizem"],
  kafe: ["kafene", "kaffe", "kafe"],
  sallon: ["salon", "sallone", "bukuri"],
  frizerie: ["frizer", "flokë"],
  taksi: ["transport", "makinë"],
  farmaci: ["farmacia", "ilaçe", "medikamente"],
};

/**
 * Calculate Levenshtein distance between two strings
 * (edit distance - number of single-character edits needed)
 */
export function levenshteinDistance(a: string, b: string): number {
  const aLen = a.length;
  const bLen = b.length;

  if (aLen === 0) return bLen;
  if (bLen === 0) return aLen;

  const matrix: number[][] = Array(aLen + 1)
    .fill(null)
    .map(() => Array(bLen + 1).fill(0));

  for (let i = 0; i <= aLen; i++) matrix[i][0] = i;
  for (let j = 0; j <= bLen; j++) matrix[0][j] = j;

  for (let i = 1; i <= aLen; i++) {
    for (let j = 1; j <= bLen; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1, // deletion
        matrix[i][j - 1] + 1, // insertion
        matrix[i - 1][j - 1] + cost, // substitution
      );
    }
  }

  return matrix[aLen][bLen];
}

/**
 * Suggest corrections for a misspelled word
 * Returns the most similar word or null if no good match found
 */
export function suggestCorrection(word: string, threshold: number = 2): string | null {
  if (!word || word.length < 2) return null;

  const lower = word.toLowerCase();
  const allWords: [string, number][] = [];

  // Check category aliases
  for (const [category, aliases] of Object.entries(CATEGORY_ALIASES)) {
    for (const alias of aliases) {
      const distance = levenshteinDistance(lower, alias);
      if (distance <= threshold) {
        allWords.push([category, distance]);
      }
    }
    const distance = levenshteinDistance(lower, category);
    if (distance <= threshold) {
      allWords.push([category, distance]);
    }
  }

  if (allWords.length === 0) return null;

  // Return the word with smallest distance
  allWords.sort((a, b) => a[1] - b[1]);
  return allWords[0][0];
}

/**
 * Check if a query contains likely typos and suggest corrections
 * Returns array of suggestions
 */
export function suggestQueries(query: string): string[] {
  if (!query || query.length < 2) return [];

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const suggestions: string[] = [];

  // Try correcting each word
  for (let i = 0; i < words.length; i++) {
    const correction = suggestCorrection(words[i]);
    if (correction && correction !== words[i]) {
      const correctedWords = [...words];
      correctedWords[i] = correction;
      suggestions.push(correctedWords.join(" "));
    }
  }

  return [...new Set(suggestions)]; // Remove duplicates
}

/**
 * Get popular search terms to suggest when query is empty or partial
 */
export const POPULAR_SEARCHES = [
  "berber",
  "doktor",
  "restoran",
  "hotel",
  "spa",
  "dentist",
  "fitnes",
  "salon",
  "kafe",
  "farmaci",
];
