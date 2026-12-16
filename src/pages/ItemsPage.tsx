import React, { useMemo, useState } from 'react';
import { ArrowRight, Search, Sparkles } from 'lucide-react';
import { ChampionAvatar, ItemMiniIcon } from '../components/ChampionAvatar';
import { TIER_STYLES } from '../data/tftRules';
import { t } from '../i18n/translations';
import type { Language, TftChampion, TftItem } from '../types/tft';

interface ItemsPageProps {
  items: TftItem[];
  champions: TftChampion[];
  lang: Language;
  showArtifactRankings: boolean;
  onSendItemToMatcher: (itemId: string) => void;
}

type ItemSubTab = 'recipes' | 'artifacts' | 'radiants' | 'emblems' | 'champ-bis';

export const ItemsPage: React.FC<ItemsPageProps> = ({
  items,
  champions,
  lang,
  showArtifactRankings,
  onSendItemToMatcher
}) => {
  const [subTab, setSubTab] = useState<ItemSubTab>('artifacts');
  const [search, setSearch] = useState('');
  const [selectedComponents, setSelectedComponents] = useState<string[]>([]);

  const champMap = useMemo(() => new Map(champions.map((c) => [c.id, c])), [champions]);
  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  const components = useMemo(() => items.filter((i) => i.category === 'component'), [items]);
  const craftables = useMemo(
    () =>
      items
        .filter((i) => i.category === 'craftable')
        .sort((a, b) => (a.avgPlace ?? 9) - (b.avgPlace ?? 9)),
    [items]
  );
  const artifacts = useMemo(
    () =>
      items
        .filter((i) => i.category === 'artifact')
        .sort((a, b) => (a.avgPlace ?? 9) - (b.avgPlace ?? 9)),
    [items]
  );
  const radiants = useMemo(
    () =>
      items
        .filter((i) => i.category === 'radiant')
        .sort((a, b) => (a.avgPlace ?? 9) - (b.avgPlace ?? 9)),
    [items]
  );
  const emblems = useMemo(
    () =>
      items
        .filter((i) => i.category === 'emblem')
        .sort((a, b) => (a.avgPlace ?? 9) - (b.avgPlace ?? 9)),
    [items]
  );

  const toggleComponent = (id: string) => {
    setSelectedComponents((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const craftableFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return craftables.filter((it) => {
      if (selectedComponents.length > 0 && it.composition) {
        const hasMatch = selectedComponents.some((cid) => it.composition!.includes(cid));
        if (!hasMatch) return false;
      }
      if (!q) return true;
      return it.name.toLowerCase().includes(q) || it.nameVi.toLowerCase().includes(q);
    });
  }, [craftables, selectedComponents, search]);

  const renderRankedList = (list: TftItem[], accentBadge: string) => {
    const q = search.trim().toLowerCase();
    const filtered = list.filter(
      (i) => !q || i.name.toLowerCase().includes(q) || i.nameVi.toLowerCase().includes(q)
    );

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filtered.map((item) => {
          const holders = (item.bestHolders || [])
            .map((cid) => champMap.get(cid))
            .filter((x): x is TftChampion => Boolean(x));

          return (
            <div
              key={item.id}
              className="bg-panel border border-borderSubtle hover:border-slate-600 rounded-xl p-4 flex flex-col justify-between gap-3 transition-all"
            >
              <div className="flex items-start gap-3">
                <ItemMiniIcon item={item} size="md" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {showArtifactRankings && item.tier && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[11px] font-black ${TIER_STYLES[item.tier]}`}
                      >
                        {item.tier}
                      </span>
                    )}
                    <h4 className="font-bold text-slate-100 text-sm truncate">
                      {lang === 'vi' ? item.nameVi : item.name}
                    </h4>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded ${accentBadge}`}>
                      {item.statsText || item.category.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                    {lang === 'vi' ? item.descriptionVi : item.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-borderSubtle/70 gap-2">
                <div className="flex items-center gap-3 text-xs">
                  {item.avgPlace && (
                    <div>
                      <span className="text-slate-500 mr-1">{t(lang, 'avgPlace')}:</span>
                      <span className="font-bold text-amber-300">{item.avgPlace.toFixed(2)}</span>
                    </div>
                  )}
                  {item.top4Rate && (
                    <div>
                      <span className="text-slate-500 mr-1">Top 4:</span>
                      <span className="font-bold text-emerald-400">{item.top4Rate.toFixed(1)}%</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {holders.length > 0 && (
                    <div className="flex items-center gap-1">
                      {holders.slice(0, 4).map((ch) => (
                        <ChampionAvatar key={ch.id} champion={ch} size="xs" />
                      ))}
                    </div>
                  )}
                  <button
                    onClick={() => onSendItemToMatcher(item.id)}
                    className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500 text-rose-300 hover:text-white border border-rose-500/30 text-[11px] font-semibold flex items-center gap-1 transition-all"
                  >
                    <Sparkles className="w-3 h-3" />
                    {t(lang, 'sendToMatcher')}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-panel border border-borderSubtle rounded-xl p-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              ['artifacts', t(lang, 'tabArtifacts')],
              ['radiants', t(lang, 'tabRadiants')],
              ['emblems', lang === 'vi' ? 'Xếp hạng Ấn' : 'Emblems Tier List'],
              ['recipes', t(lang, 'tabRecipes')],
              ['champ-bis', t(lang, 'tabChampBis')]
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setSubTab(key)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                subTab === key
                  ? 'bg-rose-500 text-white shadow-sm shadow-rose-500/40'
                  : 'bg-card text-slate-300 hover:bg-cardHover border border-borderSubtle'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={lang === 'vi' ? 'Tìm trang bị hoặc tướng...' : 'Search item or champion...'}
            className="w-full bg-canvas border border-borderSubtle rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
          />
        </div>
      </div>

      {subTab === 'artifacts' &&
        renderRankedList(artifacts, 'bg-amber-500/15 text-amber-300 border border-amber-500/30')}

      {subTab === 'radiants' &&
        renderRankedList(radiants, 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30')}

      {subTab === 'emblems' &&
        renderRankedList(emblems, 'bg-fuchsia-500/15 text-fuchsia-300 border border-fuchsia-500/30')}

      {subTab === 'recipes' && (
        <div className="space-y-4">
          <div className="bg-panel border border-borderSubtle rounded-xl p-3.5">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-bold text-slate-300">
                {lang === 'vi'
                  ? 'Chọn mảnh trang bị bạn đang có để lọc công thức ghép:'
                  : 'Click components you hold to filter craftable items:'}
              </span>
              {selectedComponents.length > 0 && (
                <button
                  onClick={() => setSelectedComponents([])}
                  className="text-xs text-rose-400 hover:underline"
                >
                  {t(lang, 'clearAll')}
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {components.map((comp) => {
                const active = selectedComponents.includes(comp.id);
                return (
                  <button
                    key={comp.id}
                    onClick={() => toggleComponent(comp.id)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all ${
                      active
                        ? 'bg-rose-500/20 border-rose-500 text-rose-200'
                        : 'bg-card border-borderSubtle text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <ItemMiniIcon item={comp} size="sm" />
                    <span>{lang === 'vi' ? comp.nameVi : comp.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {craftableFiltered.map((item) => {
              const c1 = item.composition ? itemMap.get(item.composition[0]) : undefined;
              const c2 = item.composition ? itemMap.get(item.composition[1]) : undefined;
              return (
                <div
                  key={item.id}
                  className="bg-panel border border-borderSubtle rounded-xl p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ItemMiniIcon item={item} size="md" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {item.tier && (
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-black ${TIER_STYLES[item.tier]}`}
                            >
                              {item.tier}
                            </span>
                          )}
                          <h4 className="font-bold text-xs text-slate-100 truncate">
                            {lang === 'vi' ? item.nameVi : item.name}
                          </h4>
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-slate-400">
                          {item.avgPlace && (
                            <span className="text-amber-300 font-bold">TB {item.avgPlace.toFixed(2)}</span>
                          )}
                          {item.top4Rate && (
                            <span className="text-emerald-400 font-semibold">Top4 {item.top4Rate.toFixed(1)}%</span>
                          )}
                          {item.statsText && <span>• {item.statsText}</span>}
                        </div>
                      </div>
                    </div>

                    {c1 && c2 && (
                      <div className="flex items-center gap-1 shrink-0 bg-canvas px-2 py-1 rounded-lg border border-borderSubtle">
                        <ItemMiniIcon item={c1} size="xs" />
                        <span className="text-[10px] text-slate-500">+</span>
                        <ItemMiniIcon item={c2} size="xs" />
                      </div>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {lang === 'vi' ? item.descriptionVi : item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'champ-bis' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {champions
            .filter(
              (c) =>
                !search.trim() || c.name.toLowerCase().includes(search.trim().toLowerCase())
            )
            .map((champ) => {
              const bis = champ.bisItems
                .map((id) => itemMap.get(id))
                .filter((x): x is TftItem => Boolean(x));
              const arts = (champ.bestArtifacts || [])
                .map((id) => itemMap.get(id))
                .filter((x): x is TftItem => Boolean(x));
              return (
                <div
                  key={champ.id}
                  className="bg-panel border border-borderSubtle rounded-xl p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ChampionAvatar champion={champ} size="md" />
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-slate-100">{champ.name}</div>
                      <div className="text-[11px] text-slate-400">{champ.role}</div>
                      {arts.length > 0 && (
                        <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                          <span className="text-[10px] text-amber-400 font-semibold">
                            {lang === 'vi' ? 'Tạo Tác:' : 'Artifacts:'}
                          </span>
                          {arts.map((a) => (
                            <span
                              key={a.id}
                              onClick={() => onSendItemToMatcher(a.id)}
                              className="cursor-pointer inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-[10px] text-amber-200 hover:bg-amber-500/20"
                            >
                              {lang === 'vi' ? a.nameVi : a.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <ArrowRight className="w-3.5 h-3.5 text-slate-600" />
                    {bis.map((it) => (
                      <div
                        key={it.id}
                        className="flex flex-col items-center gap-1 bg-card border border-borderSubtle rounded-lg p-1.5 w-[68px]"
                      >
                        <ItemMiniIcon item={it} size="sm" />
                        <span className="text-[9px] text-slate-300 truncate w-full text-center">
                          {lang === 'vi' ? it.nameVi : it.name}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
};
