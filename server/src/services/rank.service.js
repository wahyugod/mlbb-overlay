/**
 * MLBB Rank Parser Service
 *
 * Centralized mapping from Rone Arena / Moonton numeric rank codes to
 * human-readable rank tier, division, star count, and rank category.
 *
 * Verified anchor points:
 * - 97  -> Epic II, 3 stars (Epic II range: 94..99, 0..5 stars)
 * - 136 -> Mythic, 0 stars (Mythic base offset = 136)
 * - 207 -> Mythical Glory, 71 stars (136 + 71 = 207)
 */

const MYTHIC_BASE_CODE = 136;
const MAX_REASONABLE_RANK_CODE = 50000;

/**
 * Pre-Mythic divisions ordered from lowest to highest.
 * Each division entry specifies the inclusive [minCode, maxCode] range
 * where `stars = code - minCode`.
 */
const PRE_MYTHIC_DIVISIONS = [
  // Warrior (3 divisions, 0..3 stars = 4 states each)
  { category: 'Warrior', division: 'III', minCode: 2, maxCode: 5 },
  { category: 'Warrior', division: 'II', minCode: 6, maxCode: 9 },
  { category: 'Warrior', division: 'I', minCode: 10, maxCode: 13 },

  // Elite (3 divisions, 0..3 stars = 4 states each)
  { category: 'Elite', division: 'III', minCode: 14, maxCode: 17 },
  { category: 'Elite', division: 'II', minCode: 18, maxCode: 21 },
  { category: 'Elite', division: 'I', minCode: 22, maxCode: 25 },

  // Master (4 divisions, 0..4 stars = 5 states each)
  { category: 'Master', division: 'IV', minCode: 26, maxCode: 30 },
  { category: 'Master', division: 'III', minCode: 31, maxCode: 35 },
  { category: 'Master', division: 'II', minCode: 36, maxCode: 40 },
  { category: 'Master', division: 'I', minCode: 41, maxCode: 45 },

  // Grandmaster (5 divisions, 0..5 stars = 6 states each)
  { category: 'Grandmaster', division: 'V', minCode: 46, maxCode: 51 },
  { category: 'Grandmaster', division: 'IV', minCode: 52, maxCode: 57 },
  { category: 'Grandmaster', division: 'III', minCode: 58, maxCode: 63 },
  { category: 'Grandmaster', division: 'II', minCode: 64, maxCode: 69 },
  { category: 'Grandmaster', division: 'I', minCode: 70, maxCode: 75 },

  // Epic (5 divisions, 0..5 stars = 6 states each)
  { category: 'Epic', division: 'V', minCode: 76, maxCode: 81 },
  { category: 'Epic', division: 'IV', minCode: 82, maxCode: 87 },
  { category: 'Epic', division: 'III', minCode: 88, maxCode: 93 },
  { category: 'Epic', division: 'II', minCode: 94, maxCode: 99 },
  { category: 'Epic', division: 'I', minCode: 100, maxCode: 105 },

  // Legend (5 divisions, 0..5 stars = 6 states each)
  { category: 'Legend', division: 'V', minCode: 106, maxCode: 111 },
  { category: 'Legend', division: 'IV', minCode: 112, maxCode: 117 },
  { category: 'Legend', division: 'III', minCode: 118, maxCode: 123 },
  { category: 'Legend', division: 'II', minCode: 124, maxCode: 129 },
  { category: 'Legend', division: 'I', minCode: 130, maxCode: 135 },
];

const MYTHIC_TIERS = [
  { minStars: 100, tier: 'Mythical Immortal', category: 'Mythical Immortal' },
  { minStars: 50, tier: 'Mythical Glory', category: 'Mythical Glory' },
  { minStars: 25, tier: 'Mythical Honor', category: 'Mythical Honor' },
  { minStars: 0, tier: 'Mythic', category: 'Mythic' },
];

function createUnknownRank(rawCode) {
  return {
    code: Number.isInteger(rawCode) ? rawCode : null,
    tier: 'Unknown Rank',
    division: null,
    stars: null,
    category: 'Unknown',
    isUnknown: true,
  };
}

/**
 * Parse a numeric MLBB rank code into structured rank details.
 * @param {number|string|null|undefined} rawCode
 * @returns {{ code: number|null, tier: string, division: string|null, stars: number|null, category: string, isUnknown: boolean }}
 */
function parseRank(rawCode) {
  if (rawCode === null || rawCode === undefined || rawCode === '') {
    return createUnknownRank(null);
  }

  const code = Number(rawCode);
  if (!Number.isInteger(code) || code < 0 || code > MAX_REASONABLE_RANK_CODE) {
    return createUnknownRank(null);
  }

  if (code >= MYTHIC_BASE_CODE) {
    const stars = code - MYTHIC_BASE_CODE;
    const mythicMatch = MYTHIC_TIERS.find((entry) => stars >= entry.minStars);
    return {
      code,
      tier: mythicMatch.tier,
      division: null,
      stars,
      category: mythicMatch.category,
      isUnknown: false,
    };
  }

  const divisionMatch = PRE_MYTHIC_DIVISIONS.find(
    (entry) => code >= entry.minCode && code <= entry.maxCode
  );

  if (!divisionMatch) {
    return createUnknownRank(code);
  }

  return {
    code,
    tier: `${divisionMatch.category} ${divisionMatch.division}`,
    division: divisionMatch.division,
    stars: code - divisionMatch.minCode,
    category: divisionMatch.category,
    isUnknown: false,
  };
}

module.exports = {
  parseRank,
  MYTHIC_BASE_CODE,
  PRE_MYTHIC_DIVISIONS,
  MYTHIC_TIERS,
};
