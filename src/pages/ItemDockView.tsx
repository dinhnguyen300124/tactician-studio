import React, { useEffect, useMemo, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { ItemMiniIcon } from '../components/ChampionAvatar';
import { TIER_STYLES } from '../data/tftRules';
import { bridge } from '../lib/bridge';
import type { AppSettings, TeamComp, TftChampion, TftItem } from '../types/tft';

interface ItemDockViewProps {
  settings: AppSettings;
  items: TftItem[];
  champions: TftChampion[];
  pinnedComp: TeamComp | null;
}

export const ItemDockView: React.FC<ItemDockViewProps> = ({
  settings,
  items,
  champions,
  pinnedComp
}) => {
  const lang = settings.language;
  const [selectedCompId, setSelectedCompId] = useState<string | null>(null);

  const champMap = useMemo(() => new Map(champions.map((c) => [c.id, c])), [champions]);
  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  // All basic components (BF, Bow, Rod, Tear, Vest, Cloak, Belt, Glove, Spatula, Frying Pan)
  const components = useMemo(() => {
    const comps = items.filter((i) => i.category === 'component');
    return comps.slice(0, 10);
  }, [items]);

  // Map every craftable item used in the pinned comp -> holder champion name(s)
  const pinnedBisMap = useMemo(() => {
    const map = new Map<string, string[]>();
    if (!pinnedComp) return map;
    for (const u of pinnedComp.units) {
      const chName = champMap.get(u.championId)?.name || u.championId;
      for (const iid of u.items) {
        const list = map.get(iid) || [];
        if (!list.includes(chName)) list.push(chName);
        map.set(iid, list);
      }
    }
    return map;
  }, [pinnedComp, champMap]);

  // Highlight basic components that build into at least one BIS item for the pinned comp!
  const priorityComponentIds = useMemo(() => {
    const set = new Set<string>();
    for (const iid of pinnedBisMap.keys()) {
      const it = itemMap.get(iid);
      if (it?.composition) {
        set.add(it.composition[0]);
        set.add(it.composition[1]);
      }
    }
    return set;
  }, [pinnedBisMap, itemMap]);

  // Craftable recipes containing the currently hovered/selected component
  const recipesForSelected = useMemo(() => {
    if (!selectedCompId) return [];
    const results: Array<{
      item: TftItem;
      partner: TftItem | undefined;
      bisHolders: string[];
    }> = [];

    for (const it of items) {
      if (!it.composition || it.category === 'component') continue;
      const [c1, c2] = it.composition;
      if (c1 !== selectedCompId && c2 !== selectedCompId) continue;
      const partnerId = c1 === selectedCompId ? c2 : c1;
      results.push({
        item: it,
        partner: itemMap.get(partnerId),
        bisHolders: pinnedBisMap.get(it.id) || []
      });
    }

    return results.sort(
      (a, b) =>
        b.bisHolders.length - a.bisHolders.length ||
        (a.item.avgPlace ?? 9) - (b.item.avgPlace ?? 9)
    );
  }, [selectedCompId, items, itemMap, pinnedBisMap]);

  // Expand Electron window upward from Bottom-Left when a component is selected!
  useEffect(() => {
    void bridge.setItemDockExpanded(Boolean(selectedCompId));
  }, [selectedCompId]);

  const selectedItem = selectedCompId ? itemMap.get(selectedCompId) : null;
  const bgAlpha = Math.max(0.55, Math.min(0.98, settings.overlayOpacity));

  return (
    <div
      style={{ backgroundColor: `rgba(15, 18, 27, ${bgAlpha})` }}
      className="h-screen w-screen flex flex-col justify-end rounded-lg border border-slate-700/80 text-slate-100 overflow-hidden shadow-2xl select-none"
    >
      {/* Expanded Recipe List (grows cleanly upward above the component grid!) */}
      {selectedItem && (
        <div className="flex-1 overflow-y-auto p-2 border-b border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-800/80">
            <div className="flex items-center gap-1.5 min-w-0">
              <ItemMiniIcon item={selectedItem} size="sm" />
              <span className="text-[11px] font-extrabold text-amber-300 truncate">
                {lang === 'vi' ? selectedItem.nameVi : selectedItem.name}
              </span>
            </div>
            <button
              onClick={() => setSelectedCompId(null)}
              className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[9px] font-bold text-slate-300"
            >
              Đóng
            </button>
          </div>

          <div className="space-y-1">
            {recipesForSelected.map(({ item, partner, bisHolders }) => {
              const isBis = bisHolders.length > 0;
              return (
                <div
                  key={item.id}
                  className={`px-2 py-1 rounded-lg border flex items-center justify-between gap-2 ${
                    isBis
                      ? 'bg-amber-500/15 border-amber-400/70'
                      : 'bg-black/40 border-slate-800/90'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    {partner && <ItemMiniIcon item={partner} size="xs" />}
                    <span className="text-[9px] text-slate-500">=</span>
                    <ItemMiniIcon item={item} size="sm" />
                    <div className="min-w-0">
                      <div className="text-[10.5px] font-bold text-white truncate flex items-center gap-1">
                        {lang === 'vi' ? item.nameVi : item.name}
                        {isBis && (
                          <span className="px-1 rounded bg-amber-400 text-slate-950 text-[8px] font-black shrink-0">
                            ★ BIS
                          </span>
                        )}
                      </div>
                      <div className="text-[9px] text-slate-400 truncate">
                        {isBis
                          ? `Cho: ${bisHolders.join(', ')}`
                          : item.avgPlace
                          ? `Hạng TB ${item.avgPlace.toFixed(2)}`
                          : item.statsText || ''}
                      </div>
                    </div>
                  </div>
                  {item.tier && (
                    <span
                      className={`w-4 h-4 rounded flex items-center justify-center text-[9px] font-black shrink-0 ${
                        TIER_STYLES[item.tier]
                      }`}
                    >
                      {item.tier}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Compact Bottom-Left Component Grid (EXACTLY like TFTactics widget in user's screenshot!) */}
      <div className="p-2 shrink-0 space-y-1.5">
        <div className="app-drag flex items-center justify-between gap-1">
          <span className="text-[10px] font-extrabold text-slate-300 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-amber-400" />
            {lang === 'vi' ? 'Ghép đồ nhanh' : 'Item Recipes'}
          </span>
          <button
            onClick={() => bridge.toggleItemDock(false)}
            title={lang === 'vi' ? 'Ẩn bảng ghép đồ nhanh' : 'Hide Item Dock'}
            className="app-no-drag p-0.5 rounded hover:bg-rose-500/30 text-slate-400 hover:text-white"
          >
            <X className="w-3 h-3" />
          </button>
        </div>

        <div className="grid grid-cols-5 gap-1">
          {components.map((comp) => {
            const isSelected = selectedCompId === comp.id;
            const isPriority = priorityComponentIds.has(comp.id);
            return (
              <button
                key={comp.id}
                onClick={() => setSelectedCompId((cur) => (cur === comp.id ? null : comp.id))}
                title={`${lang === 'vi' ? comp.nameVi : comp.name}${isPriority ? ' ★ (Cần cho bài ghim!)' : ''}`}
                className={`relative p-0.5 rounded-md border transition-all flex items-center justify-center ${
                  isSelected
                    ? 'bg-rose-500/30 border-rose-400 scale-105'
                    : isPriority
                    ? 'bg-amber-500/15 border-amber-400/75 hover:border-amber-300'
                    : 'bg-slate-900/90 border-slate-700/80 hover:border-slate-500'
                }`}
              >
                <ItemMiniIcon item={comp} size="md" />
                {isPriority && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 border border-slate-950" />
                )}
              </button>
            );
          })}
        </div>

        <div className="text-[9px] text-slate-400 text-center">
          {selectedItem
            ? lang === 'vi'
              ? 'Bấm lại mảnh đồ để thu gọn'
              : 'Click again to collapse'
            : lang === 'vi'
            ? 'Bấm mảnh đồ để xem công thức + BIS'
            : 'Click component for recipes + BIS'}
        </div>
      </div>
    </div>
  );
};
