import React, { useMemo, useState } from 'react';
import { Radio, Search } from 'lucide-react';
import { ChampionAvatar } from '../components/ChampionAvatar';
import { TIER_STYLES } from '../data/tftRules';
import type { Language, TftChampion, TftTrait, TftTraitStat, Tier } from '../types/tft';

interface TraitsPageProps {
  traits: TftTrait[];
  traitStats: TftTraitStat[];
  champions: TftChampion[];
  patch: string;
  isLive: boolean;
  lang: Language;
}

export const TraitsPage: React.FC<TraitsPageProps> = ({
  traits,
  traitStats,
  champions,
  patch,
  isLive,
  lang
}) => {
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<'ALL' | Tier>('ALL');
  const [sortBy, setSortBy] = useState<'avg' | 'top4' | 'win' | 'games'>('avg');

  const traitMap = useMemo(() => new Map(traits.map((tr) => [tr.id, tr])), [traits]);

  const champsByTrait = useMemo(() => {
    const map = new Map<string, TftChampion[]>();
    for (const ch of champions) {
      for (const tid of ch.traits) {
        if (!map.has(tid)) map.set(tid, []);
        map.get(tid)!.push(ch);
      }
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.cost - b.cost);
    }
    return map;
  }, [champions]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sourceList: TftTraitStat[] =
      traitStats.length > 0
        ? traitStats
        : traits.map((tr) => ({
            id: tr.id,
            traitId: tr.id,
            traitName: lang === 'vi' ? tr.nameVi || tr.name : tr.name,
            numUnits: tr.breakpoints[0] || 2,
            tier: tr.tier || 'A',
            avgPlace: tr.avgPlace || 4.35,
            top4Rate: tr.top4Rate || 52.5,
            winRate: tr.winRate || 13.0,
            pickRate: tr.pickRate || 5.0,
            games: 0,
            icon: tr.icon
          }));

    return sourceList
      .filter((r) => {
        if (tierFilter !== 'ALL' && r.tier !== tierFilter) return false;
        if (!q) return true;
        const tr = traitMap.get(r.traitId);
        return (
          r.traitName.toLowerCase().includes(q) ||
          (tr?.description || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'top4') return b.top4Rate - a.top4Rate;
        if (sortBy === 'win') return b.winRate - a.winRate;
        if (sortBy === 'games') return b.games - a.games;
        return a.avgPlace - b.avgPlace;
      });
  }, [traitStats, traits, search, tierFilter, sortBy, traitMap, lang]);

  return (
    <div className="space-y-4">
      {/* Header & Filters */}
      <div className="bg-panel border border-borderSubtle rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold">
            <Radio className={`w-3.5 h-3.5 ${isLive ? 'animate-pulse' : ''}`} />
            {lang === 'vi'
              ? `Xếp hạng Tộc / Hệ MetaTFT • Bản ${patch}`
              : `MetaTFT Live Trait Rankings • Patch ${patch}`}
          </span>
          <span className="text-xs text-slate-400">
            ({rows.length} {lang === 'vi' ? 'mốc kích hoạt' : 'breakpoints'})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={lang === 'vi' ? 'Tìm Tộc / Hệ...' : 'Search traits...'}
              className="w-full bg-canvas border border-borderSubtle rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
            />
          </div>

          <div className="flex items-center gap-1">
            {(['ALL', 'S', 'A', 'B', 'C'] as const).map((tier) => (
              <button
                key={tier}
                onClick={() => setTierFilter(tier)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                  tierFilter === tier
                    ? 'bg-rose-500 text-white'
                    : 'bg-card border border-borderSubtle text-slate-300 hover:bg-cardHover'
                }`}
              >
                {tier === 'ALL' ? (lang === 'vi' ? 'Tất cả' : 'All') : tier}
              </button>
            ))}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'avg' | 'top4' | 'win' | 'games')}
            className="bg-canvas border border-borderSubtle rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-200"
          >
            <option value="avg">{lang === 'vi' ? 'Sắp xếp: Hạng TB' : 'Sort: Avg Place'}</option>
            <option value="top4">{lang === 'vi' ? 'Sắp xếp: Top 4' : 'Sort: Top 4'}</option>
            <option value="win">{lang === 'vi' ? 'Sắp xếp: Tỉ lệ thắng' : 'Sort: Win Rate'}</option>
            <option value="games">{lang === 'vi' ? 'Sắp xếp: Phổ biến' : 'Sort: Popularity'}</option>
          </select>
        </div>
      </div>

      {/* Trait Ranking Rows */}
      <div className="space-y-2.5">
        {rows.map((row) => {
          const traitObj = traitMap.get(row.traitId);
          const unitList = champsByTrait.get(row.traitId) || [];
          return (
            <div
              key={row.id}
              className="bg-panel border border-borderSubtle hover:border-slate-600 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-4 transition-all"
            >
              <div className="flex items-center gap-3 min-w-[240px] flex-1">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-sm shadow shrink-0 ${TIER_STYLES[row.tier]}`}
                >
                  {row.tier}
                </div>

                {row.icon && (
                  <div className="w-8 h-8 rounded-lg bg-canvas border border-borderSubtle p-1 flex items-center justify-center shrink-0">
                    <img src={row.icon} alt={row.traitName} className="w-full h-full object-contain" />
                  </div>
                )}

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300 font-black text-xs">
                      {row.numUnits}
                    </span>
                    <h4 className="font-bold text-slate-100 text-sm">{row.traitName}</h4>
                    {traitObj?.breakpoints && (
                      <span className="text-[11px] text-slate-500">
                        ({traitObj.breakpoints.join(' / ')})
                      </span>
                    )}
                  </div>
                  {traitObj?.description && (
                    <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                      {traitObj.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Champions in Trait */}
              <div className="flex items-center gap-1 flex-wrap">
                {unitList.slice(0, 8).map((ch) => (
                  <ChampionAvatar key={ch.id} champion={ch} size="xs" />
                ))}
              </div>

              {/* Live Metrics */}
              <div className="grid grid-cols-4 gap-3 text-center text-xs shrink-0 min-w-[230px]">
                <div>
                  <div className="text-[10px] text-slate-400">{lang === 'vi' ? 'Hạng TB' : 'Avg'}</div>
                  <div className="font-bold text-amber-300">{row.avgPlace.toFixed(2)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">Top 4</div>
                  <div className="font-bold text-emerald-400">{row.top4Rate.toFixed(1)}%</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">{lang === 'vi' ? 'Thắng' : 'Win'}</div>
                  <div className="font-bold text-rose-400">{row.winRate.toFixed(1)}%</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">{lang === 'vi' ? 'Số trận' : 'Games'}</div>
                  <div className="font-bold text-sky-300">
                    {row.games > 0 ? row.games.toLocaleString() : '—'}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
