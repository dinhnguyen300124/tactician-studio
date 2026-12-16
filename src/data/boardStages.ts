import type { BoardUnit, Language, TeamComp, TftChampion } from '../types/tft';

export type BoardStage = 'early' | 'mid' | 'late';

export interface StageTransitionBoard {
  stage: BoardStage;
  levelLabel: string;
  units: BoardUnit[];
  itemHolderName?: string;
  tip: string;
}

// Dynamically generates clean Early (Lv 4–5) & Mid (Lv 6–7) transition boards for ANY live MetaTFT comp!
export function buildStageTransition(
  comp: TeamComp,
  champions: TftChampion[],
  stage: BoardStage,
  lang: Language
): StageTransitionBoard {
  if (stage === 'late') {
    const carries = comp.units
      .filter((u) => u.isCarry)
      .map((u) => champions.find((c) => c.id === u.championId)?.name)
      .filter(Boolean);
    return {
      stage: 'late',
      levelLabel: comp.playstyle === 'Fast 9' ? 'Lv 9' : 'Lv 8',
      units: comp.units,
      itemHolderName: carries[0],
      tip:
        lang === 'vi'
          ? `Khung hoàn chỉnh (${comp.units.length} tướng) • Lối chơi ${comp.playstyle}.`
          : `Final capped board (${comp.units.length} units) • ${comp.playstyle}.`
    };
  }

  const champMap = new Map(champions.map((c) => [c.id, c]));
  const compWithChamps = comp.units
    .map((u) => ({ u, ch: champMap.get(u.championId) }))
    .filter((x): x is { u: BoardUnit; ch: TftChampion } => Boolean(x.ch));

  const mainCarry =
    compWithChamps.find((x) => x.u.isCarry && x.u.items.length > 0) ||
    compWithChamps.find((x) => x.u.items.length > 0) ||
    compWithChamps[0];

  const compTraitFreq = new Map<string, number>();
  for (const { ch } of compWithChamps) {
    for (const tr of ch.traits) {
      compTraitFreq.set(tr, (compTraitFreq.get(tr) || 0) + 1);
    }
  }
  const coreTraits = [...compTraitFreq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([tid]) => tid);

  const targetCount = stage === 'early' ? 5 : 7;
  const maxCost = stage === 'early' ? 3 : 4;

  // 1. Keep units already in the final comp whose cost <= maxCost (cheapest first!)
  const kept = compWithChamps
    .filter((x) => x.ch.cost <= maxCost)
    .sort((a, b) => a.ch.cost - b.ch.cost || b.u.items.length - a.u.items.length)
    .slice(0, targetCount)
    .map((x) => ({ ...x.u, stars: (stage === 'early' ? 2 : x.u.stars) as 1 | 2 | 3 }));

  const usedIds = new Set(kept.map((u) => u.championId));

  // 2. If we still need filler units for Early/Mid board, pick low-cost champions sharing core traits!
  if (kept.length < targetCount) {
    const fillers = champions
      .filter((ch) => !usedIds.has(ch.id) && ch.cost <= (stage === 'early' ? 2 : 3))
      .map((ch) => ({
        ch,
        overlap: ch.traits.filter((tr) => coreTraits.includes(tr)).length,
        sameRole: mainCarry ? Number(ch.role === mainCarry.ch.role) : 0
      }))
      .filter((x) => x.overlap > 0)
      .sort((a, b) => b.overlap - a.overlap || b.sameRole - a.sameRole || a.ch.cost - b.ch.cost);

    const occupied = new Set(kept.map((u) => `${u.row}-${u.col}`));
    const findFreeHex = (isFront: boolean): { row: number; col: number } => {
      const rows = isFront ? [0, 1] : [3, 2];
      const cols = isFront ? [3, 2, 4, 1, 5, 0, 6] : [6, 5, 0, 1, 4, 2, 3];
      for (const r of rows) {
        for (const c of cols) {
          if (!occupied.has(`${r}-${c}`)) {
            occupied.add(`${r}-${c}`);
            return { row: r, col: c };
          }
        }
      }
      return { row: isFront ? 0 : 3, col: 0 };
    };

    for (const f of fillers) {
      if (kept.length >= targetCount) break;
      const isFront = f.ch.stats.range <= 1 || f.ch.role === 'Tank' || f.ch.role === 'Fighter';
      const pos = findFreeHex(isFront);
      kept.push({
        championId: f.ch.id,
        row: pos.row,
        col: pos.col,
        stars: 2,
        items: [],
        isCarry: false
      });
      usedIds.add(f.ch.id);
    }
  }

  // 3. Assign carry's items to an early/mid item holder if mainCarry isn't on board yet
  let itemHolderName: string | undefined = mainCarry?.ch.name;
  if (mainCarry && !kept.some((u) => u.championId === mainCarry.ch.id) && mainCarry.u.items.length > 0) {
    const holderIdx = kept.findIndex((u) => champMap.get(u.championId)?.role === mainCarry.ch.role);
    const targetIdx = holderIdx >= 0 ? holderIdx : kept.length - 1;
    if (targetIdx >= 0 && kept[targetIdx]) {
      kept[targetIdx] = {
        ...kept[targetIdx],
        items: mainCarry.u.items.slice(0, 3),
        isCarry: true
      };
      itemHolderName = champMap.get(kept[targetIdx].championId)?.name;
    }
  }

  const tip =
    stage === 'early'
      ? lang === 'vi'
        ? `Đầu trận (Stage 2–3): Giữ máu với ${kept.length} tướng rẻ tiền${
            itemHolderName && mainCarry && itemHolderName !== mainCarry.ch.name
              ? `, cho ${itemHolderName} cầm đồ hộ ${mainCarry.ch.name}`
              : ''
          }.`
        : `Early (Stage 2–3): Stabilize with ${kept.length} low-cost units${
            itemHolderName && mainCarry && itemHolderName !== mainCarry.ch.name
              ? `, ${itemHolderName} holds items for ${mainCarry.ch.name}`
              : ''
          }.`
      : lang === 'vi'
      ? `Giữa trận (Stage 3–4): Giữ 50 vàng, roll nhẹ giữ máu hoặc slow-roll nếu là bài ${comp.playstyle}.`
      : `Mid (Stage 3–4): Manage 50g econ and transition smoothly toward ${comp.playstyle}.`;

  return {
    stage,
    levelLabel: stage === 'early' ? 'Lv 4–5' : 'Lv 6–7',
    units: kept,
    itemHolderName,
    tip
  };
}
