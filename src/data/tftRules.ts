import type { ChampionCost } from '../types/tft';

// Official TFT Pool sizes & Level Shop Odds (modern TFT Set 19 rules incl. 7-cost Headliners)

export const POOL_SIZE_BY_COST: Record<ChampionCost, number> = {
  1: 30,
  2: 25,
  3: 18,
  4: 10,
  5: 9,
  7: 9
};

// Shop rolling probabilities (%) by Player Level (Level 2..10) -> [1-cost, 2-cost, 3-cost, 4-cost, 5-cost]
export const SHOP_ODDS_BY_LEVEL: Record<number, [number, number, number, number, number]> = {
  2: [100, 0, 0, 0, 0],
  3: [75, 25, 0, 0, 0],
  4: [55, 30, 15, 0, 0],
  5: [45, 33, 20, 2, 0],
  6: [30, 40, 25, 5, 0],
  7: [19, 30, 40, 10, 1],
  8: [17, 24, 32, 24, 3],
  9: [15, 18, 25, 30, 12],
  10: [5, 10, 20, 40, 25]
};

// Approximate number of distinct champions per cost tier in a standard TFT Set
export const DEFAULT_CHAMPS_PER_COST: Record<ChampionCost, number> = {
  1: 15,
  2: 18,
  3: 16,
  4: 22,
  5: 19,
  7: 4
};

export const BEST_ROLL_LEVEL_BY_COST: Record<ChampionCost, number> = {
  1: 5,
  2: 6,
  3: 7,
  4: 8,
  5: 9,
  7: 10
};

export interface RollProbabilityResult {
  poolSize: number;
  copiesLeft: number;
  tierShopOdd: number;       // 0..100%
  perSlotChance: number;     // 0..100% chance a single shop slot is this exact champion
  perShopAtLeastOne: number; // 0..100% chance of seeing >= 1 copy in 5 slots (1 roll / 2 gold)
  expectedGoldPerCopy: number; // expected gold to hit 1 copy
  expectedGoldTo3Star: number; // expected roll gold to hit remaining copies to 3★
  bestRollLevel: number;
  canStill3Star: boolean;    // whether owned + remaining >= 9
  copiesNeededFor3Star: number;
  is3StarCompleted: boolean;
}

export function calculateRollOdds(params: {
  cost: ChampionCost;
  level: number;
  owned: number;
  opponents: number;
  otherTierCopiesTaken?: number;
  distinctChampsInCost?: number;
}): RollProbabilityResult {
  const {
    cost,
    level,
    owned,
    opponents,
    otherTierCopiesTaken = 0,
    distinctChampsInCost = DEFAULT_CHAMPS_PER_COST[cost]
  } = params;

  const poolSize = POOL_SIZE_BY_COST[cost];
  const taken = Math.max(0, owned + opponents);
  const copiesLeft = Math.max(0, poolSize - taken);

  const clampedLevel = Math.max(2, Math.min(10, Math.round(level)));
  const costSlotIdx = cost === 7 ? 4 : cost - 1;
  const tierShopOdd = SHOP_ODDS_BY_LEVEL[clampedLevel][costSlotIdx];

  const totalPoolForTier = Math.max(
    1,
    distinctChampsInCost * poolSize - taken - Math.max(0, otherTierCopiesTaken)
  );

  const pTier = tierShopOdd / 100;
  const pExactGivenTier = copiesLeft / totalPoolForTier;
  const pSlot = Math.min(1, pTier * pExactGivenTier);
  const pAtLeastOneIn5 = 1 - Math.pow(1 - pSlot, 5);

  const expectedCopiesPerRoll = 5 * pSlot;
  const expectedGoldPerCopy = expectedCopiesPerRoll > 0 ? 2 / expectedCopiesPerRoll : Infinity;

  const copiesNeededFor3Star = Math.max(0, 9 - owned);
  const canStill3Star = owned + copiesLeft >= 9;
  const is3StarCompleted = owned >= 9;
  const bestRollLevel = BEST_ROLL_LEVEL_BY_COST[cost];

  // Expected roll gold for remaining copies up to 3★ (accounting for shrinking remaining copies)
  let expectedGoldTo3Star = 0;
  if (!is3StarCompleted && canStill3Star && pTier > 0) {
    for (let k = 0; k < copiesNeededFor3Star; k++) {
      const rem = copiesLeft - k;
      const tot = Math.max(1, totalPoolForTier - k);
      const pStep = Math.min(1, pTier * (rem / tot));
      if (pStep <= 0) {
        expectedGoldTo3Star = Infinity;
        break;
      }
      expectedGoldTo3Star += 2 / (5 * pStep);
    }
  } else if (!canStill3Star) {
    expectedGoldTo3Star = Infinity;
  }

  return {
    poolSize,
    copiesLeft,
    tierShopOdd,
    perSlotChance: pSlot * 100,
    perShopAtLeastOne: pAtLeastOneIn5 * 100,
    expectedGoldPerCopy,
    expectedGoldTo3Star,
    bestRollLevel,
    canStill3Star,
    copiesNeededFor3Star,
    is3StarCompleted
  };
}

export const COST_COLORS: Record<ChampionCost, { border: string; bg: string; text: string; badge: string }> = {
  1: { border: 'border-slate-500', bg: 'from-slate-700/80 to-slate-900', text: 'text-slate-300', badge: 'bg-slate-600' },
  2: { border: 'border-emerald-500', bg: 'from-emerald-800/70 to-slate-900', text: 'text-emerald-300', badge: 'bg-emerald-600' },
  3: { border: 'border-sky-500', bg: 'from-sky-800/70 to-slate-900', text: 'text-sky-300', badge: 'bg-sky-600' },
  4: { border: 'border-fuchsia-500', bg: 'from-fuchsia-800/70 to-slate-900', text: 'text-fuchsia-300', badge: 'bg-fuchsia-600' },
  5: { border: 'border-amber-400', bg: 'from-amber-700/75 to-slate-900', text: 'text-amber-300', badge: 'bg-amber-500' },
  7: { border: 'border-rose-400', bg: 'from-rose-700/80 via-fuchsia-800/75 to-amber-700/75', text: 'text-amber-200', badge: 'bg-gradient-to-r from-rose-500 to-amber-500' }
};

export const TIER_STYLES: Record<'S' | 'A' | 'B' | 'C', string> = {
  S: 'bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-rose-500/30',
  A: 'bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-amber-500/30',
  B: 'bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-sky-500/30',
  C: 'bg-gradient-to-br from-slate-500 to-slate-600 text-white shadow-slate-500/20'
};
