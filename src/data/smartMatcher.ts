import type { Language, TeamComp, TftAugment, TftChampion, TftItem } from '../types/tft';

export interface HolderRecommendation {
  itemId: string;
  itemName: string;
  championId: string;
  championName: string;
  reason: string;
}

export interface CompMatchResult {
  comp: TeamComp;
  score: number;       // 0..100
  matchedCount: number;
  totalSelected: number;
  reasons: string[];
  holderRecommendations: HolderRecommendation[];
}

export function matchCompsSmart(params: {
  selectedItemIds: string[];
  selectedAugmentIds: string[];
  comps: TeamComp[];
  items: TftItem[];
  champions: TftChampion[];
  augments: TftAugment[];
  lang: Language;
}): CompMatchResult[] {
  const { selectedItemIds, selectedAugmentIds, comps, items, champions, augments, lang } = params;
  const totalSelected = selectedItemIds.length + selectedAugmentIds.length;
  const itemMap = new Map(items.map((i) => [i.id, i]));
  const champMap = new Map(champions.map((c) => [c.id, c]));
  const augMap = new Map(augments.map((a) => [a.id, a]));

  if (totalSelected === 0) {
    return comps
      .map((comp) => ({
        comp,
        score: comp.tier === 'S' ? 92 : comp.tier === 'A' ? 84 : 75,
        matchedCount: 0,
        totalSelected: 0,
        reasons: [
          lang === 'vi'
            ? `Đội hình bậc ${comp.tier} — Hạng TB ${comp.avgPlace.toFixed(2)}`
            : `Tier ${comp.tier} Meta Comp — Avg ${comp.avgPlace.toFixed(2)}`
        ],
        holderRecommendations: []
      }))
      .sort((a, b) => a.comp.avgPlace - b.comp.avgPlace);
  }

  const results: CompMatchResult[] = comps.map((comp) => {
    let rawPoints = 0;
    let maxPoints = 0;
    let matchedCount = 0;
    const reasons: string[] = [];
    const holderRecommendations: HolderRecommendation[] = [];
    const compUnitIds = new Set(comp.units.map((u) => u.championId));
    const compUnits = comp.units
      .map((u) => ({ unit: u, champ: champMap.get(u.championId) }))
      .filter((x): x is { unit: typeof x.unit; champ: TftChampion } => Boolean(x.champ));

    const compCraftedItems = new Set(comp.units.flatMap((u) => u.items));

    for (const itemId of selectedItemIds) {
      const item = itemMap.get(itemId);
      if (!item) continue;
      const itemLabel = lang === 'vi' ? item.nameVi : item.name;

      // Weight Artifacts & Emblems highest (35 pts), Radiants (30 pts), Craftables (22 pts), Components (15 pts)
      const weight =
        item.category === 'artifact'
          ? 35
          : item.category === 'emblem'
          ? 35
          : item.category === 'radiant'
          ? 30
          : item.category === 'craftable'
          ? 22
          : 15;
      maxPoints += weight;

      // 1. Direct comp core match
      if (item.category === 'artifact' && comp.coreArtifacts.includes(itemId)) {
        rawPoints += weight;
        matchedCount++;
        const bestUnit =
          compUnits.find((x) => item.bestHolders?.includes(x.champ.id) && x.unit.isCarry) ||
          compUnits.find((x) => item.bestHolders?.includes(x.champ.id)) ||
          compUnits.find((x) => x.unit.isCarry) ||
          compUnits[0];
        if (bestUnit) {
          holderRecommendations.push({
            itemId,
            itemName: itemLabel,
            championId: bestUnit.champ.id,
            championName: bestUnit.champ.name,
            reason: lang === 'vi' ? 'Tạo Tác đột biến sức mạnh (S+)' : 'Core Power-Spike Artifact (S+)'
          });
        }
        reasons.push(
          lang === 'vi'
            ? `Cực hợp Tạo Tác ${itemLabel} (bật ngưỡng sức mạnh)`
            : `Core Artifact synergy: ${itemLabel}`
        );
        continue;
      }

      if (item.category === 'emblem' && comp.coreEmblems.includes(itemId)) {
        rawPoints += weight;
        matchedCount++;
        reasons.push(
          lang === 'vi'
            ? `Kích mốc tộc/hệ chủ lực với ${itemLabel}`
            : `Unlocks core trait breakpoint with ${itemLabel}`
        );
        continue;
      }

      // 2. Best holder champion is in this comp
      const holderInComp = compUnits.find((x) => item.bestHolders?.includes(x.champ.id));
      if (holderInComp) {
        const carryBonus = holderInComp.unit.isCarry ? 1.0 : 0.78;
        rawPoints += weight * carryBonus;
        matchedCount++;
        holderRecommendations.push({
          itemId,
          itemName: itemLabel,
          championId: holderInComp.champ.id,
          championName: holderInComp.champ.name,
          reason: holderInComp.unit.isCarry
            ? lang === 'vi'
              ? 'Trang bị tối ưu (BIS) cho chủ lực'
              : 'Best-in-Slot for primary carry'
            : lang === 'vi'
            ? 'Rất hợp tướng trong đội hình'
            : 'Strong holder in comp'
        });
        reasons.push(
          lang === 'vi'
            ? `${holderInComp.champ.name} cầm ${itemLabel} rất hiệu quả`
            : `${holderInComp.champ.name} uses ${itemLabel} effectively`
        );
        continue;
      }

      // 3. Direct craftable or component match
      if (compCraftedItems.has(itemId)) {
        rawPoints += weight;
        matchedCount++;
        const owner = compUnits.find((x) => x.unit.items.includes(itemId));
        if (owner) {
          holderRecommendations.push({
            itemId,
            itemName: itemLabel,
            championId: owner.champ.id,
            championName: owner.champ.name,
            reason: lang === 'vi' ? 'Đúng trang bị chuẩn đội hình' : 'Exact comp BIS item'
          });
        }
        reasons.push(lang === 'vi' ? `Trùng khớp trang bị chuẩn: ${itemLabel}` : `Exact BIS match: ${itemLabel}`);
        continue;
      }

      if (item.category === 'component') {
        if (comp.coreComponents.includes(itemId)) {
          rawPoints += weight;
          matchedCount++;
          reasons.push(lang === 'vi' ? `Mảnh ưu tiên hàng đầu: ${itemLabel}` : `Priority component: ${itemLabel}`);
          continue;
        }
        // Check if component builds any craftable item used in comp
        const builds = items.filter(
          (it) =>
            it.category === 'craftable' &&
            it.composition?.includes(itemId) &&
            compCraftedItems.has(it.id)
        );
        if (builds.length > 0) {
          rawPoints += weight * 0.8;
          matchedCount++;
          const targetName = lang === 'vi' ? builds[0].nameVi : builds[0].name;
          reasons.push(
            lang === 'vi'
              ? `${itemLabel} ghép thành ${targetName}`
              : `${itemLabel} builds into ${targetName}`
          );
          continue;
        }
      }

      // 4. Emblem trait overlap (supports both short trait tags & live MetaTFT apiName traits)
      if (item.category === 'emblem') {
        const traitTag = item.synergyTags?.[0] || item.apiName.replace(/_Emblem$/i, '').toLowerCase();
        const hasTraitUnits = compUnits.filter(
          (x) => x.champ.traits.includes(traitTag) || x.champ.traits.some((tr) => tr.includes(traitTag))
        ).length;
        if (hasTraitUnits >= 2) {
          rawPoints += weight * 0.85;
          matchedCount++;
          reasons.push(
            lang === 'vi'
              ? `Đội hình có ${hasTraitUnits} tướng cùng tộc/hệ với ${itemLabel}`
              : `Comp already runs ${hasTraitUnits} units matching ${itemLabel}`
          );
          continue;
        }
      }

      // 5. General role/tag synergy fallback
      if (item.synergyTags?.length) {
        const matchingCarry = compUnits.find((x) => {
          if (item.synergyTags!.includes('Tank') && x.champ.role === 'Tank') return true;
          if (item.synergyTags!.includes('AD') && x.champ.role === 'AD Carry') return true;
          if (item.synergyTags!.includes('AP') && x.champ.role === 'AP Carry') return true;
          if (item.synergyTags!.includes('Fighter') && x.champ.role === 'Fighter') return true;
          return false;
        });
        if (matchingCarry) {
          rawPoints += weight * 0.45;
        }
      }
    }

    for (const augId of selectedAugmentIds) {
      const aug = augMap.get(augId);
      if (!aug) continue;
      const augLabel = lang === 'vi' ? aug.nameVi : aug.name;
      const weight = 28;
      maxPoints += weight;

      const augText = `${aug.nameVi} ${aug.name} ${aug.descriptionVi}`.toLowerCase();
      if (comp.coreAugments.includes(augId)) {
        rawPoints += weight;
        matchedCount++;
        reasons.push(lang === 'vi' ? `Lõi cực chuẩn cho bài: ${augLabel}` : `Core Augment match: ${augLabel}`);
      } else if (
        (aug.tags.some((tg) => /reroll|3-star/i.test(tg)) || /đổi cửa hàng|reroll|vé kim cương|pandora/i.test(augText)) &&
        (comp.playstyle === 'Slow Roll 6' || comp.playstyle === 'Slow Roll 7' || comp.playstyle === 'Hyper Roll 5')
      ) {
        rawPoints += weight * 0.88;
        matchedCount++;
        reasons.push(lang === 'vi' ? `${augLabel} tối ưu lối chơi ${comp.playstyle}` : `${augLabel} fits ${comp.playstyle}`);
      } else if (
        (aug.tags.some((tg) => /econ|fast/i.test(tg)) || /kinh nghiệm|vàng|lợi tức|cấp độ/i.test(augText)) &&
        (comp.playstyle === 'Fast 8' || comp.playstyle === 'Fast 9')
      ) {
        rawPoints += weight * 0.82;
        matchedCount++;
        reasons.push(lang === 'vi' ? `${augLabel} giúp đẩy cấp ${comp.playstyle}` : `${augLabel} accelerates ${comp.playstyle}`);
      } else if (aug.tags.some((tg) => /flex|combat|artifact|item/i.test(tg))) {
        rawPoints += weight * 0.62;
      }
    }

    // Small meta strength tie-breaker (up to +6 pts)
    const metaBonus = comp.tier === 'S' ? 6 : comp.tier === 'A' ? 3 : 0;
    const normalized = maxPoints > 0 ? Math.min(99, Math.round((rawPoints / maxPoints) * 94 + metaBonus)) : 50;

    // Ensure unique champion-item recommendations
    const dedupHolders = holderRecommendations.filter(
      (h, idx, arr) => arr.findIndex((x) => x.itemId === h.itemId) === idx
    );

    // Avoid unused warning
    void compUnitIds;

    return {
      comp,
      score: normalized,
      matchedCount,
      totalSelected,
      reasons: reasons.length > 0 ? reasons.slice(0, 4) : [lang === 'vi' ? 'Tương thích cơ bản theo vai trò tướng' : 'General role synergy'],
      holderRecommendations: dedupHolders
    };
  });

  return results.sort((a, b) => b.score - a.score || a.comp.avgPlace - b.comp.avgPlace);
}
