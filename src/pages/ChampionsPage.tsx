import React, { useMemo, useState } from 'react';
import { Dices, Search, Shield, Sparkles, Swords, Zap } from 'lucide-react';
import { ChampionAvatar, ItemMiniIcon } from '../components/ChampionAvatar';
import { calculateRollOdds, POOL_SIZE_BY_COST, TIER_STYLES } from '../data/tftRules';
import type { Language, TftChampion, TftItem, TftTrait } from '../types/tft';

interface ChampionsPageProps {
  champions: TftChampion[];
  traits: TftTrait[];
  items: TftItem[];
  lang: Language;
  onTrackChampion3Star: (championId: string) => void;
}

export const ChampionsPage: React.FC<ChampionsPageProps> = ({
  champions,
  traits,
  items,
  lang,
  onTrackChampion3Star
}) => {
  const [search, setSearch] = useState('');
  const [costFilter, setCostFilter] = useState<number>(0);
  const [sortBy, setSortBy] = useState<'avg' | 'cost' | 'top4' | 'win'>('avg');
  const [selectedId, setSelectedId] = useState<string>(champions[0]?.id ?? '');
  const [simLevel, setSimLevel] = useState<number>(8);

  const traitMap = useMemo(() => new Map(traits.map((tr) => [tr.id, tr])), [traits]);
  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = champions.filter((c) => {
      if (costFilter > 0 && c.cost !== costFilter) return false;
      if (!q) return true;
      const inName = c.name.toLowerCase().includes(q);
      const inTrait = c.traits.some((tid) => {
        const tr = traitMap.get(tid);
        return (
          tid.toLowerCase().includes(q) ||
          tr?.name.toLowerCase().includes(q) ||
          tr?.nameVi?.toLowerCase().includes(q)
        );
      });
      return inName || inTrait;
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'cost') return b.cost - a.cost || (a.avgPlace ?? 9) - (b.avgPlace ?? 9);
      if (sortBy === 'top4') return (b.top4Rate ?? 0) - (a.top4Rate ?? 0);
      if (sortBy === 'win') return (b.winRate ?? 0) - (a.winRate ?? 0);
      return (a.avgPlace ?? 9) - (b.avgPlace ?? 9) || b.cost - a.cost;
    });
  }, [champions, search, costFilter, sortBy, traitMap]);

  const selected = useMemo(
    () => champions.find((c) => c.id === selectedId) || filtered[0] || null,
    [champions, selectedId, filtered]
  );

  const rollStats = useMemo(() => {
    if (!selected) return null;
    return calculateRollOdds({ cost: selected.cost, level: simLevel, owned: 0, opponents: 0 });
  }, [selected, simLevel]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-full">
      {/* Left Roster Grid */}
      <div className="lg:col-span-8 space-y-3">
        <div className="flex flex-wrap items-center gap-2.5 bg-panel border border-borderSubtle rounded-xl p-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={lang === 'vi' ? 'Tìm tướng hoặc tộc/hệ...' : 'Search champion or trait...'}
              className="w-full bg-canvas border border-borderSubtle rounded-lg pl-9 pr-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
            />
          </div>

          <div className="flex items-center gap-1 flex-wrap">
            {[0, 1, 2, 3, 4, 5, 7].map((cost) => (
              <button
                key={cost}
                onClick={() => setCostFilter(cost)}
                className={`px-2 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  costFilter === cost
                    ? 'bg-rose-500 text-white'
                    : 'bg-card border border-borderSubtle text-slate-300 hover:bg-cardHover'
                }`}
              >
                {cost === 0 ? (lang === 'vi' ? 'Tất cả' : 'All') : `${cost}🟡`}
              </button>
            ))}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'avg' | 'cost' | 'top4' | 'win')}
              className="bg-canvas border border-borderSubtle rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-200 ml-1"
            >
              <option value="avg">{lang === 'vi' ? 'Xếp hạng MetaTFT (TB)' : 'MetaTFT Rank (Avg)'}</option>
              <option value="top4">{lang === 'vi' ? 'Tỉ lệ Top 4' : 'Top 4 Rate'}</option>
              <option value="win">{lang === 'vi' ? 'Tỉ lệ thắng' : 'Win Rate'}</option>
              <option value="cost">{lang === 'vi' ? 'Giá vàng' : 'Gold Cost'}</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6 gap-2.5">
          {filtered.map((ch) => (
            <div
              key={ch.id}
              onClick={() => setSelectedId(ch.id)}
              className={`relative bg-panel border rounded-xl p-2.5 flex flex-col items-center cursor-pointer transition-all ${
                selected?.id === ch.id
                  ? 'border-rose-500 bg-rose-500/10'
                  : 'border-borderSubtle hover:border-slate-600 hover:bg-card'
              }`}
            >
              {ch.tier && (
                <span
                  className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-black z-10 ${TIER_STYLES[ch.tier]}`}
                >
                  {ch.tier}
                </span>
              )}
              <ChampionAvatar champion={ch} size="md" showName />
              {ch.avgPlace && (
                <div className="text-[10px] font-bold text-amber-300 mt-0.5">
                  TB {ch.avgPlace.toFixed(2)}
                </div>
              )}
              <div className="flex flex-wrap justify-center gap-1 mt-1">
                {ch.traits.slice(0, 2).map((tid) => (
                  <span
                    key={tid}
                    className="text-[9px] px-1.5 py-0.5 rounded bg-canvas text-slate-400 truncate max-w-[74px]"
                  >
                    {lang === 'vi' ? traitMap.get(tid)?.nameVi || tid : traitMap.get(tid)?.name || tid}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Champion Inspector */}
      <div className="lg:col-span-4">
        {selected ? (
          <div className="bg-panel border border-borderSubtle rounded-xl p-4 space-y-4 sticky top-0">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <ChampionAvatar champion={selected} size="lg" />
                <div>
                  <h3 className="text-lg font-extrabold text-white">{selected.name}</h3>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {selected.cost} {lang === 'vi' ? 'Vàng' : 'Gold'} • {selected.role}
                  </div>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {selected.traits.map((tid) => (
                      <span
                        key={tid}
                        className="px-2 py-0.5 rounded bg-card border border-borderSubtle text-[11px] text-slate-200"
                      >
                        {lang === 'vi' ? traitMap.get(tid)?.nameVi || tid : traitMap.get(tid)?.name || tid}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <button
                onClick={() => onTrackChampion3Star(selected.id)}
                className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/30 text-[11px] font-bold transition-all"
              >
                ★ {lang === 'vi' ? 'Theo dõi 3★' : 'Track 3★'}
              </button>
            </div>

            {/* Live MetaTFT Ranking Strip for Selected Champion */}
            {selected.avgPlace && (
              <div className="grid grid-cols-3 gap-2 text-center bg-canvas border border-amber-500/30 rounded-xl p-2.5 text-xs">
                <div>
                  <div className="text-[10px] text-slate-400">{lang === 'vi' ? 'Hạng TB Live' : 'Live Avg'}</div>
                  <div className="font-black text-amber-300">{selected.avgPlace.toFixed(2)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">Top 4</div>
                  <div className="font-black text-emerald-400">{selected.top4Rate?.toFixed(1)}%</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">{lang === 'vi' ? 'Tỉ lệ thắng' : 'Win Rate'}</div>
                  <div className="font-black text-rose-400">{selected.winRate?.toFixed(1)}%</div>
                </div>
              </div>
            )}

            {/* Ability */}
            <div className="bg-canvas border border-borderSubtle rounded-lg p-3">
              <div className="flex items-center justify-between text-xs font-bold text-rose-400 mb-1">
                <span>{selected.abilityName || (lang === 'vi' ? 'Kỹ năng' : 'Ability')}</span>
                <span className="text-sky-400">
                  Mana: {selected.stats.initialMana}/{selected.stats.mana}
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{selected.abilityDesc}</p>
            </div>

            {/* Base Stats */}
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="bg-card rounded-lg p-2 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-emerald-400" />
                <div>
                  <div className="text-[10px] text-slate-400">HP</div>
                  <div className="font-bold">{selected.stats.hp}</div>
                </div>
              </div>
              <div className="bg-card rounded-lg p-2 flex items-center gap-1.5">
                <Swords className="w-3.5 h-3.5 text-rose-400" />
                <div>
                  <div className="text-[10px] text-slate-400">AD / AS</div>
                  <div className="font-bold">
                    {selected.stats.ad} / {selected.stats.as}
                  </div>
                </div>
              </div>
              <div className="bg-card rounded-lg p-2 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-sky-400" />
                <div>
                  <div className="text-[10px] text-slate-400">AR / MR</div>
                  <div className="font-bold">
                    {selected.stats.armor} / {selected.stats.mr}
                  </div>
                </div>
              </div>
            </div>

            {/* BIS Items & Artifacts */}
            {selected.bisItems.length > 0 && (
              <div>
                <div className="text-xs font-bold text-slate-300 mb-2">
                  {lang === 'vi' ? 'Trang bị tối ưu (BIS)' : 'Best-in-Slot Items'}
                </div>
                <div className="flex flex-wrap gap-2">
                  {selected.bisItems.map((id) => {
                    const it = itemMap.get(id);
                    if (!it) return null;
                    return (
                      <div
                        key={id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-card border border-borderSubtle text-xs"
                      >
                        <ItemMiniIcon item={it} size="xs" />
                        <span>{lang === 'vi' ? it.nameVi : it.name}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {selected.bestArtifacts && selected.bestArtifacts.length > 0 && (
              <div>
                <div className="text-xs font-bold text-amber-300 mb-2 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  {lang === 'vi' ? 'Tạo Tác mạnh nhất' : 'Best Artifacts'}
                </div>
                <div className="flex flex-wrap gap-2">
                  {selected.bestArtifacts.map((id) => {
                    const it = itemMap.get(id);
                    if (!it) return null;
                    return (
                      <div
                        key={id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200"
                      >
                        <ItemMiniIcon item={it} size="xs" />
                        <span>{lang === 'vi' ? it.nameVi : it.name}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Roll Odds & Pool Size Quick Widget */}
            {rollStats && (
              <div className="bg-canvas border border-borderSubtle rounded-xl p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                    <Dices className="w-3.5 h-3.5 text-rose-400" />
                    {lang === 'vi' ? 'Bể tướng & Xác suất Roll' : 'Pool & Roll Odds'}
                  </div>
                  <div className="flex items-center gap-1 text-xs">
                    <span className="text-slate-400">Lv</span>
                    <select
                      value={simLevel}
                      onChange={(e) => setSimLevel(Number(e.target.value))}
                      className="bg-card border border-borderSubtle rounded px-1.5 py-0.5 text-xs text-white"
                    >
                      {[3, 4, 5, 6, 7, 8, 9, 10].map((lv) => (
                        <option key={lv} value={lv}>
                          {lv}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="bg-panel rounded-lg p-2">
                    <div className="text-[10px] text-slate-400">
                      {lang === 'vi' ? 'Tổng bể' : 'Pool Size'}
                    </div>
                    <div className="font-bold text-amber-300">{POOL_SIZE_BY_COST[selected.cost]}</div>
                  </div>
                  <div className="bg-panel rounded-lg p-2">
                    <div className="text-[10px] text-slate-400">
                      {lang === 'vi' ? 'Ra 1+ / Lượt' : 'Hit / Shop'}
                    </div>
                    <div className="font-bold text-emerald-400">
                      {rollStats.perShopAtLeastOne.toFixed(1)}%
                    </div>
                  </div>
                  <div className="bg-panel rounded-lg p-2">
                    <div className="text-[10px] text-slate-400">
                      {lang === 'vi' ? 'Vàng TB / 1 con' : 'Avg Gold'}
                    </div>
                    <div className="font-bold text-sky-300">
                      {Number.isFinite(rollStats.expectedGoldPerCopy)
                        ? `${rollStats.expectedGoldPerCopy.toFixed(1)}g`
                        : '—'}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
};
