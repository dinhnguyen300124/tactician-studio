import type {
  Language,
  TeamComp,
  TftAugment,
  TftChampion,
  TftItem,
  TftTrait,
  Tier
} from '../types/tft';

export interface OcrLineBox {
  text: string;
  xRatio: number;
  yRatio: number;
}

export interface AdvisorOption {
  kind: 'augment' | 'item';
  id: string;
  name: string;
  nameVi: string;
  tier: Tier;
  avgPlace?: number;
  top4Rate?: number;
  winRate?: number;
  rarity?: 'silver' | 'gold' | 'prismatic';
  category?: TftItem['category'];
  icon?: string;
  description: string;
  pinnedSynergyScore: number; // 0..100 how well it fits the pinned comp
  pinnedReason: string;
  bestComps: Array<{
    comp: TeamComp;
    score: number;
    holderName?: string;
    reason: string;
  }>;
  overallScore: number; // combined power + pinned synergy score used to pick #1 BEST
  isRecommendedPick?: boolean;
  slotPosition?: 'left' | 'center' | 'right';
}

export interface ShopMatchHit {
  champion: TftChampion;
  inPinnedComp: boolean;
  marked3Star: boolean;
  xRatio: number;
  slotIndex: number; // 0..4 left-to-right TFT shop card slot
}

export interface HudTelemetry {
  detectedLevel?: number; // 3..10 read from "Cấp X" / "Lvl X"
  stageText?: string;     // e.g. "3-2"
  stageMajor?: number;    // 1..7
  stageMinor?: number;    // 1..7
}

export function normalizeVi(text: string): string {
  return text
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.includes(b) || b.includes(a)) {
    const shorter = Math.min(a.length, b.length);
    const longer = Math.max(a.length, b.length);
    const ratio = shorter / longer;
    // Prevent short trait words from falsely matching longer augment/item names
    if (shorter >= 6 && ratio >= 0.62) {
      return Math.max(0.82, ratio);
    }
    if (shorter >= 4 && ratio >= 0.72) {
      return ratio;
    }
    return ratio * 0.7;
  }
  const ta = a.split(' ').filter((w) => w.length >= 2);
  const tb = b.split(' ').filter((w) => w.length >= 2);
  if (ta.length === 0 || tb.length === 0) return 0;
  let hits = 0;
  for (const w of tb) {
    if (ta.some((x) => x === w || (w.length >= 4 && (x.includes(w) || w.includes(x))))) {
      hits++;
    }
  }
  return (2 * hits) / (ta.length + tb.length);
}

function scoreSingleOptionForComp(params: {
  kind: 'augment' | 'item';
  item?: TftItem;
  augment?: TftAugment;
  comp: TeamComp;
  champMap: Map<string, TftChampion>;
  traitMap: Map<string, TftTrait>;
  lang: Language;
}): { score: number; holderName?: string; reason: string } {
  const { kind, item, augment, comp, champMap, traitMap, lang } = params;
  const units = comp.units
    .map((u) => ({ u, ch: champMap.get(u.championId) }))
    .filter((x): x is { u: typeof x.u; ch: TftChampion } => Boolean(x.ch));
  const compTraitIds = new Set(units.flatMap((x) => x.ch.traits));
  const compTraitNamesNorm = [...compTraitIds].map((tid) =>
    normalizeVi(traitMap.get(tid)?.nameVi || traitMap.get(tid)?.name || tid)
  );
  const compItems = new Set(comp.units.flatMap((u) => u.items));

  const metaBonus = comp.tier === 'S' ? 12 : comp.tier === 'A' ? 7 : 3;

  if (kind === 'item' && item) {
    // 1. Exact item in comp's live BIS builds
    if (compItems.has(item.id)) {
      const owner = units.find((x) => x.u.items.includes(item.id));
      return {
        score: Math.min(99, 86 + metaBonus),
        holderName: owner?.ch.name,
        reason: lang === 'vi' ? `Đồ chuẩn BIS cho ${owner?.ch.name || 'chủ lực'}` : `Exact BIS on ${owner?.ch.name || 'carry'}`
      };
    }

    // 2. Emblem matches a trait in this comp
    if (item.category === 'emblem') {
      const embNorm = normalizeVi(item.nameVi || item.name);
      const matchedTrait = compTraitNamesNorm.find((tn) => tn.length >= 3 && embNorm.includes(tn));
      const directTag = item.synergyTags?.some((tg) => compTraitIds.has(tg));
      if (matchedTrait || directTag || comp.coreEmblems.includes(item.id)) {
        return {
          score: Math.min(99, 88 + metaBonus),
          reason: lang === 'vi' ? 'Kích mốc Tộc/Hệ chủ lực cực mạnh' : 'Unlocks core trait breakpoint'
        };
      }
      return {
        score: 30 + metaBonus,
        reason: lang === 'vi' ? 'Không trùng Tộc/Hệ chính' : 'Off-trait emblem'
      };
    }

    // 3. Best holder (from MetaTFT live holder frequency or curated bestHolders) is in comp
    const holder = units.find((x) => item.bestHolders?.includes(x.ch.id) && x.u.isCarry) ||
      units.find((x) => item.bestHolders?.includes(x.ch.id));
    if (holder) {
      return {
        score: Math.min(98, (holder.u.isCarry ? 84 : 72) + metaBonus),
        holderName: holder.ch.name,
        reason:
          lang === 'vi'
            ? `${holder.ch.name} cầm trang bị này cực khỏe`
            : `Strong holder: ${holder.ch.name}`
      };
    }

    // 4. Core artifact match
    if (comp.coreArtifacts.includes(item.id)) {
      const carry = units.find((x) => x.u.isCarry) || units[0];
      return {
        score: Math.min(97, 82 + metaBonus),
        holderName: carry?.ch.name,
        reason: lang === 'vi' ? 'Tạo Tác đột biến sức mạnh bài này' : 'Core spike Artifact'
      };
    }

    // 5. Role / synergy tags heuristic
    const tags = item.synergyTags || [];
    const matchedUnit = units.find((x) => {
      if (tags.includes('Tank') && x.ch.role === 'Tank') return true;
      if ((tags.includes('AD') || tags.includes('AS')) && x.ch.role === 'AD Carry') return true;
      if ((tags.includes('AP') || tags.includes('Mana')) && x.ch.role === 'AP Carry') return true;
      if (tags.includes('Fighter') && x.ch.role === 'Fighter') return true;
      return false;
    });
    if (matchedUnit) {
      return {
        score: 62 + metaBonus,
        holderName: matchedUnit.ch.name,
        reason: lang === 'vi' ? `Hợp vai trò của ${matchedUnit.ch.name}` : `Fits ${matchedUnit.ch.name}'s role`
      };
    }

    return {
      score: 42 + metaBonus,
      reason: lang === 'vi' ? 'Dùng linh hoạt cho đội hình' : 'Flexible slam'
    };
  }

  if (kind === 'augment' && augment) {
    const augText = normalizeVi(`${augment.nameVi} ${augment.name} ${augment.descriptionVi}`);
    const tags = augment.tags.map((t) => t.toLowerCase());

    // 1. Trait-specific crest / crown / augment
    const traitHit = compTraitNamesNorm.find((tn) => tn.length >= 3 && augText.includes(tn));
    if (traitHit) {
      return {
        score: Math.min(99, 88 + metaBonus),
        reason: lang === 'vi' ? 'Hỗ trợ trực tiếp Tộc/Hệ chính của bài' : 'Direct trait synergy'
      };
    }

    // 2. Playstyle match (Reroll vs Fast 8/9 Econ)
    const isRerollComp =
      comp.playstyle === 'Slow Roll 6' || comp.playstyle === 'Slow Roll 7' || comp.playstyle === 'Hyper Roll 5';
    const isFastComp = comp.playstyle === 'Fast 8' || comp.playstyle === 'Fast 9';
    const isRerollAug =
      tags.some((t) => t.includes('reroll') || t.includes('3-star')) ||
      /doi cua hang|reroll|ve kim cuong|pandora|sao chep|2 vang|1 vang|cap 6/.test(augText);
    const isEconAug =
      tags.some((t) => t.includes('econ') || t.includes('fast')) ||
      /vang|kinh nghiem|cap do|loi tuc|quy phong ho|xp/.test(augText);
    const isArtifactAug =
      tags.some((t) => t.includes('artifact') || t.includes('radiant')) ||
      /tao tac|lo ren|anh sang/.test(augText);

    if (isRerollComp && isRerollAug) {
      return {
        score: Math.min(96, 82 + metaBonus),
        reason: lang === 'vi' ? `Siêu hợp lối chơi ${comp.playstyle} dát vàng 3★` : `Ideal for ${comp.playstyle} 3★ reroll`
      };
    }
    if (isFastComp && isEconAug) {
      return {
        score: Math.min(95, 80 + metaBonus),
        reason: lang === 'vi' ? `Đẩy nhanh kinh tế lên ${comp.playstyle}` : `Accelerates ${comp.playstyle} econ`
      };
    }
    if (isArtifactAug) {
      return {
        score: Math.min(92, 76 + metaBonus),
        reason: lang === 'vi' ? 'Bổ sung trang bị đột biến sức mạnh' : 'High-value Artifact/Radiant spike'
      };
    }

    // Combat / Items flex augments fit well everywhere
    return {
      score: Math.min(86, 66 + metaBonus),
      reason: lang === 'vi' ? 'Lõi giao tranh / linh hoạt đa dụng' : 'Strong universal combat/flex augment'
    };
  }

  return { score: 50, reason: '' };
}

export function evaluateAdvisorOption(params: {
  kind: 'augment' | 'item';
  item?: TftItem;
  augment?: TftAugment;
  pinnedComp: TeamComp | null;
  comps: TeamComp[];
  champions: TftChampion[];
  traits: TftTrait[];
  lang: Language;
}): AdvisorOption {
  const { kind, item, augment, pinnedComp, comps, champions, traits, lang } = params;
  const champMap = new Map(champions.map((c) => [c.id, c]));
  const traitMap = new Map(traits.map((tr) => [tr.id, tr]));

  const rankedComps = comps
    .map((comp) => {
      const res = scoreSingleOptionForComp({ kind, item, augment, comp, champMap, traitMap, lang });
      return { comp, ...res };
    })
    .sort((a, b) => b.score - a.score || a.comp.avgPlace - b.comp.avgPlace);

  const pinnedRes = pinnedComp
    ? scoreSingleOptionForComp({ kind, item, augment, comp: pinnedComp, champMap, traitMap, lang })
    : { score: rankedComps[0]?.score ?? 65, reason: lang === 'vi' ? 'Chưa ghim đội hình' : 'No pinned comp' };

  const tier: Tier = (kind === 'item' ? item?.tier : augment?.tier) || 'A';
  const tierBase = tier === 'S' ? 92 : tier === 'A' ? 78 : tier === 'B' ? 64 : 50;
  const avgBonus =
    kind === 'item' && item?.avgPlace ? Math.max(-15, Math.min(20, (4.35 - item.avgPlace) * 28)) : 0;

  // Weighted final score: 55% intrinsic meta tier/avg + 45% synergy with pinned comp
  const overallScore = Math.round((tierBase + avgBonus) * 0.55 + pinnedRes.score * 0.45);

  if (kind === 'item' && item) {
    return {
      kind: 'item',
      id: item.id,
      name: item.name,
      nameVi: item.nameVi,
      tier,
      avgPlace: item.avgPlace,
      top4Rate: item.top4Rate,
      winRate: item.winRate,
      category: item.category,
      icon: item.icon,
      description: lang === 'vi' ? item.descriptionVi : item.description,
      pinnedSynergyScore: pinnedRes.score,
      pinnedReason: pinnedRes.reason,
      bestComps: rankedComps.slice(0, 3),
      overallScore
    };
  }

  const aug = augment!;
  return {
    kind: 'augment',
    id: aug.id,
    name: aug.name,
    nameVi: aug.nameVi,
    tier,
    rarity: aug.rarity,
    icon: aug.icon,
    description: lang === 'vi' ? aug.descriptionVi : aug.description,
    pinnedSynergyScore: pinnedRes.score,
    pinnedReason: pinnedRes.reason,
    bestComps: rankedComps.slice(0, 3),
    overallScore
  };
}

function xRatioToSlot(xRatio: number): 'left' | 'center' | 'right' {
  if (xRatio < 0.39) return 'left';
  if (xRatio > 0.61) return 'right';
  return 'center';
}

function xRatioToShopSlot(xRatio: number): number {
  if (xRatio < 0.33) return 0;
  if (xRatio < 0.44) return 1;
  if (xRatio < 0.55) return 2;
  if (xRatio < 0.66) return 3;
  return 4;
}

export function extractHudTelemetry(lines: OcrLineBox[]): HudTelemetry {
  let detectedLevel: number | undefined;
  let stageText: string | undefined;
  let stageMajor: number | undefined;
  let stageMinor: number | undefined;

  for (const line of lines) {
    const norm = normalizeVi(line.text);
    if (!norm) continue;

    // 1. Player Level in bottom-left TFT HUD ("Cấp 7", "Cap 7", "Lvl. 7", "Lv 7")
    if (detectedLevel === undefined && line.yRatio >= 0.76 && line.yRatio <= 0.96 && line.xRatio <= 0.32) {
      const lvMatch = norm.match(/\b(?:cap do|cap|lvl|lv|level)\s*(10|[3-9])\b/);
      if (lvMatch) {
        const parsed = Number(lvMatch[1]);
        if (parsed >= 3 && parsed <= 10) {
          detectedLevel = parsed;
        }
      }
    }

    // 2. Stage number in top-center TFT HUD ("2-1", "3-2", "4-2", "5-1")
    if (stageText === undefined && line.yRatio <= 0.14 && line.xRatio >= 0.28 && line.xRatio <= 0.72) {
      const stMatch = line.text.match(/\b([1-7])\s*[-–]\s*([1-7])\b/);
      if (stMatch) {
        stageMajor = Number(stMatch[1]);
        stageMinor = Number(stMatch[2]);
        stageText = `${stageMajor}-${stageMinor}`;
      }
    }
  }

  return { detectedLevel, stageText, stageMajor, stageMinor };
}

export interface ShopDiffEvent {
  purchased: Array<{ slotIndex: number; championId: string }>;
  reappeared: Array<{ slotIndex: number; championId: string }>;
}

/**
 * Compares two consecutive 5-slot Shop OCR snapshots to infer purchases safely without RAM reading:
 * - If >=2 other slots remained identical AND zero brand-new champions appeared, any vanished slot was bought!
 * - If a previously vanished slot reappears while other slots are still unchanged (brief mouse occlusion), revert it.
 */
export function detectShopPurchaseDiff(
  prevSlots: Map<number, string>,
  currSlots: Map<number, string>,
  recentVanished: Map<number, string>
): ShopDiffEvent {
  const purchased: Array<{ slotIndex: number; championId: string }> = [];
  const reappeared: Array<{ slotIndex: number; championId: string }> = [];

  if (prevSlots.size < 2 || currSlots.size === 0) {
    return { purchased, reappeared };
  }

  let anchored = 0;
  let brandNew = 0;

  for (const [slot, currId] of currSlots.entries()) {
    const prevId = prevSlots.get(slot);
    if (prevId && prevId === currId) {
      anchored++;
    } else if (prevId && prevId !== currId) {
      brandNew++;
    } else if (!prevId) {
      // Slot was empty in prev frame: check if it was a brief OCR occlusion of a recently vanished card
      if (recentVanished.get(slot) === currId) {
        reappeared.push({ slotIndex: slot, championId: currId });
      } else {
        brandNew++;
      }
    }
  }

  // Only confirm purchases if the shop was NOT rerolled (zero brand-new cards) and >=2 anchor cards stayed put
  if (brandNew === 0 && anchored >= 2) {
    for (const [slot, prevId] of prevSlots.entries()) {
      if (!currSlots.has(slot)) {
        purchased.push({ slotIndex: slot, championId: prevId });
      }
    }
  }

  // Only revert occlusion if the shop itself didn't reroll
  return {
    purchased: purchased.length <= 3 ? purchased : [],
    reappeared: brandNew === 0 && anchored >= 1 ? reappeared : []
  };
}

export function matchOcrLinesToGameElements(params: {
  lines: OcrLineBox[];
  mode: 'auto' | 'augment' | 'item' | 'shop';
  isAutoWatch?: boolean;
  augments: TftAugment[];
  items: TftItem[];
  champions: TftChampion[];
  pinnedComp: TeamComp | null;
  marked3StarIds: Set<string>;
  comps: TeamComp[];
  traits: TftTrait[];
  lang: Language;
}): {
  detectedKind: 'augment' | 'item' | 'shop' | 'none';
  options: AdvisorOption[];
  shopHits: ShopMatchHit[];
  telemetry: HudTelemetry;
} {
  const { lines, mode, isAutoWatch, augments, items, champions, pinnedComp, marked3StarIds, comps, traits, lang } = params;
  const telemetry = extractHudTelemetry(lines);

  // Center modal region excludes left trait bar (x < 0.13) and right player list (x > 0.87)
  const centerLines = lines.filter(
    (l) =>
      l.yRatio >= 0.14 &&
      l.yRatio <= 0.78 &&
      l.xRatio >= 0.12 &&
      l.xRatio <= 0.88 &&
      l.text.trim().length >= 3
  );
  const bottomLines = lines.filter(
    (l) => l.yRatio >= 0.78 && l.xRatio >= 0.15 && l.xRatio <= 0.86 && l.text.trim().length >= 2
  );

  // Detect TFT Augment / Armory selection UI headers or reroll prompts
  const hasSelectionCue = centerLines.some((l) =>
    /chon mot|choose one|nang cap|doi lai|reroll|lo ren|tao tac|anvil|armory|kho vu khi|chon trang bi|chon loi/.test(
      normalizeVi(l.text)
    )
  );

  // 1. Match Shop Cards at bottom of screen
  const pinnedUnitIds = new Set((pinnedComp?.units || []).map((u) => u.championId));
  const shopHits: ShopMatchHit[] = [];
  const seenShop = new Set<string>();
  const shopThreshold = isAutoWatch ? 0.84 : 0.78;

  for (const line of bottomLines) {
    const norm = normalizeVi(line.text);
    if (!norm || norm.length < 2) continue;
    let bestChamp: TftChampion | null = null;
    let bestSim = 0;
    for (const ch of champions) {
      const cNorm = normalizeVi(ch.name);
      if (cNorm.length < 2) continue;
      const sim =
        norm === cNorm
          ? 1
          : norm.includes(cNorm) && cNorm.length >= 4 && cNorm.length / norm.length >= 0.55
          ? 0.92
          : tokenSimilarity(norm, cNorm);
      if (sim > bestSim && sim >= shopThreshold) {
        bestSim = sim;
        bestChamp = ch;
      }
    }
    if (bestChamp) {
      const slotIndex = xRatioToShopSlot(line.xRatio);
      if (!seenShop.has(`slot_${slotIndex}`)) {
        seenShop.add(`slot_${slotIndex}`);
        shopHits.push({
          champion: bestChamp,
          inPinnedComp: pinnedUnitIds.has(bestChamp.id),
          marked3Star: marked3StarIds.has(bestChamp.id),
          xRatio: line.xRatio,
          slotIndex
        });
      }
    }
  }
  shopHits.sort((a, b) => a.slotIndex - b.slotIndex || a.xRatio - b.xRatio);

  if (mode === 'shop') {
    return { detectedKind: 'shop', options: [], shopHits, telemetry };
  }

  // 2. Match Augments in center region
  const augHits: Array<{ aug: TftAugment; score: number; xRatio: number }> = [];
  const seenAug = new Set<string>();
  const augThreshold = isAutoWatch ? 0.78 : 0.72;
  if (mode === 'auto' || mode === 'augment') {
    for (const line of centerLines) {
      const norm = normalizeVi(line.text);
      if (norm.length < 4) continue;
      let best: TftAugment | null = null;
      let bestSim = 0;
      for (const a of augments) {
        const s1 = tokenSimilarity(norm, normalizeVi(a.nameVi));
        const s2 = tokenSimilarity(norm, normalizeVi(a.name));
        const sim = Math.max(s1, s2);
        if (sim > bestSim && sim >= augThreshold) {
          bestSim = sim;
          best = a;
        }
      }
      if (best && !seenAug.has(best.id)) {
        seenAug.add(best.id);
        augHits.push({ aug: best, score: bestSim, xRatio: line.xRatio });
      }
    }
  }

  // 3. Match Items (Artifacts / Radiants / Emblems / Craftables) in center region
  const itemHits: Array<{ item: TftItem; score: number; xRatio: number }> = [];
  const seenItem = new Set<string>();
  const selectableItems = items.filter((i) => i.category !== 'component');
  const itemThreshold = isAutoWatch ? 0.80 : 0.72;
  if (mode === 'auto' || mode === 'item') {
    for (const line of centerLines) {
      const norm = normalizeVi(line.text);
      if (norm.length < 4) continue;
      let best: TftItem | null = null;
      let bestSim = 0;
      for (const it of selectableItems) {
        const s1 = tokenSimilarity(norm, normalizeVi(it.nameVi));
        const s2 = tokenSimilarity(norm, normalizeVi(it.name));
        const sim = Math.max(s1, s2);
        if (sim > bestSim && sim >= itemThreshold) {
          bestSim = sim;
          best = it;
        }
      }
      if (best && !seenItem.has(best.id)) {
        seenItem.add(best.id);
        itemHits.push({ item: best, score: bestSim, xRatio: line.xRatio });
      }
    }
  }

  // In background Auto-Watch mode, require >=2 horizontally spread hits (or >=1 hit + selection modal cue)
  // so normal gameplay text never triggers false popups!
  const isSpreadHorizontally = (arr: Array<{ xRatio: number }>): boolean => {
    if (arr.length < 2) return false;
    const xs = arr.map((h) => h.xRatio);
    return Math.max(...xs) - Math.min(...xs) >= 0.14;
  };

  const validAugForAuto = !isAutoWatch || isSpreadHorizontally(augHits) || (augHits.length >= 1 && hasSelectionCue);
  const validItemForAuto = !isAutoWatch || isSpreadHorizontally(itemHits) || (itemHits.length >= 1 && hasSelectionCue);

  const effAugHits = validAugForAuto ? augHits : [];
  const effItemHits = validItemForAuto ? itemHits : [];

  // Pick whichever category had stronger matches
  const useItems =
    mode === 'item' ||
    (mode === 'auto' && effItemHits.length > effAugHits.length && effItemHits.length > 0);

  if (useItems && effItemHits.length > 0) {
    const picked = effItemHits
      .sort((a, b) => a.xRatio - b.xRatio)
      .slice(0, 4)
      .map((h) => ({
        ...evaluateAdvisorOption({
          kind: 'item',
          item: h.item,
          pinnedComp,
          comps,
          champions,
          traits,
          lang
        }),
        slotPosition: xRatioToSlot(h.xRatio)
      }));
    markBestPick(picked);
    return { detectedKind: 'item', options: picked, shopHits, telemetry };
  }

  if (effAugHits.length > 0) {
    const picked = effAugHits
      .sort((a, b) => a.xRatio - b.xRatio)
      .slice(0, 3)
      .map((h) => ({
        ...evaluateAdvisorOption({
          kind: 'augment',
          augment: h.aug,
          pinnedComp,
          comps,
          champions,
          traits,
          lang
        }),
        slotPosition: xRatioToSlot(h.xRatio)
      }));
    markBestPick(picked);
    return { detectedKind: 'augment', options: picked, shopHits, telemetry };
  }

  return { detectedKind: shopHits.length > 0 ? 'shop' : 'none', options: [], shopHits, telemetry };
}

export function markBestPick(options: AdvisorOption[]): void {
  if (options.length === 0) return;
  let bestIdx = 0;
  for (let i = 1; i < options.length; i++) {
    if (options[i].overallScore > options[bestIdx].overallScore) {
      bestIdx = i;
    }
  }
  options.forEach((o, i) => {
    o.isRecommendedPick = i === bestIdx;
  });
}
