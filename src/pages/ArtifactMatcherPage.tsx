import React, { useMemo, useState } from 'react';
import { CheckCircle2, Pin, Sparkles, X } from 'lucide-react';
import { ChampionAvatar, ItemMiniIcon } from '../components/ChampionAvatar';
import { matchCompsSmart } from '../data/smartMatcher';
import { TIER_STYLES } from '../data/tftRules';
import { t } from '../i18n/translations';
import type { Language, TeamComp, TftAugment, TftChampion, TftItem } from '../types/tft';

interface ArtifactMatcherPageProps {
  items: TftItem[];
  augments: TftAugment[];
  comps: TeamComp[];
  champions: TftChampion[];
  lang: Language;
  pinnedCompId: string | null;
  selectedItemIds: string[];
  selectedAugmentIds: string[];
  onToggleItem: (id: string) => void;
  onToggleAugment: (id: string) => void;
  onClearAll: () => void;
  onPinComp: (comp: TeamComp) => void;
}

export const ArtifactMatcherPage: React.FC<ArtifactMatcherPageProps> = ({
  items,
  augments,
  comps,
  champions,
  lang,
  pinnedCompId,
  selectedItemIds,
  selectedAugmentIds,
  onToggleItem,
  onToggleAugment,
  onClearAll,
  onPinComp
}) => {
  const [pickerTab, setPickerTab] = useState<'artifact' | 'emblem' | 'radiant' | 'component' | 'augment'>('artifact');

  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const augMap = useMemo(() => new Map(augments.map((a) => [a.id, a])), [augments]);
  const champMap = useMemo(() => new Map(champions.map((c) => [c.id, c])), [champions]);

  const results = useMemo(
    () =>
      matchCompsSmart({
        selectedItemIds,
        selectedAugmentIds,
        comps,
        items,
        champions,
        augments,
        lang
      }),
    [selectedItemIds, selectedAugmentIds, comps, items, champions, augments, lang]
  );

  const visibleItems = useMemo(() => {
    if (pickerTab === 'augment') return [];
    return items.filter((i) => i.category === pickerTab);
  }, [items, pickerTab]);

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-rose-500/15 via-amber-500/10 to-panel border border-rose-500/30 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <h2 className="font-extrabold text-base text-white">{t(lang, 'matcherTitle')}</h2>
            <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
              FREE • SMART AI SCORING
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-1">{t(lang, 'matcherSubtitle')}</p>
        </div>

        {(selectedItemIds.length > 0 || selectedAugmentIds.length > 0) && (
          <button
            onClick={onClearAll}
            className="px-3 py-1.5 rounded-lg bg-card hover:bg-rose-500/20 border border-borderSubtle text-xs text-rose-300 font-semibold flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" />
            {t(lang, 'clearAll')} ({selectedItemIds.length + selectedAugmentIds.length})
          </button>
        )}
      </div>

      {/* Selected Chips Strip */}
      {(selectedItemIds.length > 0 || selectedAugmentIds.length > 0) && (
        <div className="flex flex-wrap items-center gap-2 bg-panel border border-borderSubtle rounded-xl p-3">
          <span className="text-xs font-bold text-slate-400">{t(lang, 'selectedItems')}:</span>
          {selectedItemIds.map((id) => {
            const it = itemMap.get(id);
            if (!it) return null;
            return (
              <button
                key={id}
                onClick={() => onToggleItem(id)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-xs text-amber-200 hover:bg-rose-500/20"
              >
                <ItemMiniIcon item={it} size="xs" />
                <span>{lang === 'vi' ? it.nameVi : it.name}</span>
                <X className="w-3 h-3 opacity-70" />
              </button>
            );
          })}
          {selectedAugmentIds.map((id) => {
            const aug = augMap.get(id);
            if (!aug) return null;
            return (
              <button
                key={id}
                onClick={() => onToggleAugment(id)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-fuchsia-500/15 border border-fuchsia-500/40 text-xs text-fuchsia-200 hover:bg-rose-500/20"
              >
                <span>{lang === 'vi' ? aug.nameVi : aug.name}</span>
                <X className="w-3 h-3 opacity-70" />
              </button>
            );
          })}
        </div>
      )}

      {/* Picker Grid */}
      <div className="bg-panel border border-borderSubtle rounded-xl p-3.5 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['artifact', lang === 'vi' ? 'Tạo Tác / Cổ Vật' : 'Artifacts'],
              ['emblem', lang === 'vi' ? 'Ấn Tộc/Hệ' : 'Emblems'],
              ['radiant', lang === 'vi' ? 'Trang bị Ánh Sáng' : 'Radiants'],
              ['component', lang === 'vi' ? 'Mảnh trang bị' : 'Components'],
              ['augment', lang === 'vi' ? 'Lõi Nâng Cấp' : 'Augments']
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setPickerTab(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                pickerTab === key
                  ? 'bg-rose-500 text-white'
                  : 'bg-card border border-borderSubtle text-slate-300 hover:bg-cardHover'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {pickerTab !== 'augment' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 max-h-[210px] overflow-y-auto pr-1">
            {visibleItems.map((item) => {
              const active = selectedItemIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  onClick={() => onToggleItem(item.id)}
                  className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-all ${
                    active
                      ? 'bg-rose-500/20 border-rose-500 text-white'
                      : 'bg-canvas border-borderSubtle text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <ItemMiniIcon item={item} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-semibold truncate">
                      {lang === 'vi' ? item.nameVi : item.name}
                    </div>
                    {item.tier && (
                      <div className="text-[9px] text-amber-400 font-bold">Tier {item.tier}</div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 max-h-[210px] overflow-y-auto pr-1">
            {augments.map((aug) => {
              const active = selectedAugmentIds.includes(aug.id);
              return (
                <button
                  key={aug.id}
                  onClick={() => onToggleAugment(aug.id)}
                  className={`p-2 rounded-lg border text-left transition-all ${
                    active
                      ? 'bg-fuchsia-500/20 border-fuchsia-400 text-white'
                      : 'bg-canvas border-borderSubtle text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <div className="text-xs font-bold truncate">{lang === 'vi' ? aug.nameVi : aug.name}</div>
                  <div className="text-[10px] text-slate-400 truncate mt-0.5">{aug.rarity.toUpperCase()}</div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Ranked Recommendations */}
      <div className="space-y-3">
        {results.map((res, idx) => {
          const isPinned = pinnedCompId === res.comp.id;
          return (
            <div
              key={res.comp.id}
              className={`bg-panel border rounded-xl p-4 flex flex-col gap-3 transition-all ${
                idx === 0 && res.totalSelected > 0
                  ? 'border-amber-400/70 shadow-lg shadow-amber-500/10'
                  : 'border-borderSubtle'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`px-2.5 py-1.5 rounded-lg text-center min-w-[66px] ${
                      res.score >= 85
                        ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300'
                        : res.score >= 65
                        ? 'bg-amber-500/20 border border-amber-500/40 text-amber-300'
                        : 'bg-slate-700/40 border border-slate-600 text-slate-300'
                    }`}
                  >
                    <div className="text-[9px] uppercase font-semibold">{t(lang, 'matchScore')}</div>
                    <div className="text-base font-black leading-tight">{res.score}%</div>
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`px-1.5 py-0.5 rounded text-[11px] font-black ${TIER_STYLES[res.comp.tier]}`}>
                        {res.comp.tier}
                      </span>
                      <h3 className="font-bold text-slate-100">
                        {lang === 'vi' ? res.comp.nameVi : res.comp.name}
                      </h3>
                      <span className="text-xs text-slate-400">({res.comp.playstyle})</span>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-1.5">
                      {res.reasons.map((r, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1 text-[11px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          {r}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => onPinComp(res.comp)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                    isPinned
                      ? 'bg-rose-500 text-white'
                      : 'bg-card hover:bg-rose-500 text-slate-200 hover:text-white border border-borderSubtle'
                  }`}
                >
                  <Pin className="w-3.5 h-3.5" />
                  {isPinned ? t(lang, 'pinned') : t(lang, 'pinToOverlay')}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-borderSubtle/70">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {res.comp.units.map((u, i) => {
                    const ch = champMap.get(u.championId);
                    if (!ch) return null;
                    return <ChampionAvatar key={`${u.championId}-${i}`} champion={ch} size="sm" stars={u.stars} />;
                  })}
                </div>

                {res.holderRecommendations.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold text-amber-300">{t(lang, 'recommendedHolder')}:</span>
                    {res.holderRecommendations.map((h) => {
                      const it = itemMap.get(h.itemId);
                      return (
                        <span
                          key={h.itemId}
                          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-canvas border border-amber-500/30 text-xs text-slate-200"
                        >
                          {it && <ItemMiniIcon item={it} size="xs" />}
                          <span>→</span>
                          <strong className="text-amber-300">{h.championName}</strong>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
