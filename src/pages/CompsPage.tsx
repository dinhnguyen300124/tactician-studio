import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Hammer, Pin, Search, Sparkles, Trash2 } from 'lucide-react';
import { ChampionAvatar, ItemMiniIcon } from '../components/ChampionAvatar';
import { HexBoard } from '../components/HexBoard';
import { TIER_STYLES } from '../data/tftRules';
import { t } from '../i18n/translations';
import type { Language, TeamComp, TftChampion, TftItem, TftTrait, Tier } from '../types/tft';

interface CompsPageProps {
  comps: TeamComp[];
  champions: TftChampion[];
  items: TftItem[];
  traits: TftTrait[];
  pinnedCompId: string | null;
  lang: Language;
  onPinComp: (comp: TeamComp) => void;
  onOpenInBuilder: (comp: TeamComp) => void;
  onDeleteCustomComp: (id: string) => void;
}

export const CompsPage: React.FC<CompsPageProps> = ({
  comps,
  champions,
  items,
  traits,
  pinnedCompId,
  lang,
  onPinComp,
  onOpenInBuilder,
  onDeleteCustomComp
}) => {
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<'ALL' | Tier | 'CUSTOM'>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(comps[0]?.id ?? null);

  const champMap = useMemo(() => new Map(champions.map((c) => [c.id, c])), [champions]);
  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const traitMap = useMemo(() => new Map(traits.map((tr) => [tr.id, tr])), [traits]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return comps.filter((c) => {
      if (tierFilter === 'CUSTOM' && !c.isCustom) return false;
      if (tierFilter !== 'ALL' && tierFilter !== 'CUSTOM' && c.tier !== tierFilter) return false;
      if (!q) return true;
      const inName = c.name.toLowerCase().includes(q) || c.nameVi.toLowerCase().includes(q);
      const inUnit = c.units.some((u) => champMap.get(u.championId)?.name.toLowerCase().includes(q));
      const inPlay = c.playstyle.toLowerCase().includes(q);
      return inName || inUnit || inPlay;
    });
  }, [comps, search, tierFilter, champMap]);

  const computeCompTraits = (comp: TeamComp) => {
    const counts = new Map<string, number>();
    const seen = new Set<string>();
    for (const u of comp.units) {
      if (seen.has(u.championId)) continue;
      seen.add(u.championId);
      const ch = champMap.get(u.championId);
      if (!ch) continue;
      for (const tr of ch.traits) {
        counts.set(tr, (counts.get(tr) || 0) + 1);
      }
    }
    return [...counts.entries()]
      .map(([id, count]) => ({ id, count, trait: traitMap.get(id) }))
      .filter((x) => x.count >= (x.trait?.breakpoints?.[0] ?? 2))
      .sort((a, b) => b.count - a.count);
  };

  return (
    <div className="space-y-4">
      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 bg-panel border border-borderSubtle rounded-xl p-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t(lang, 'searchCompPlaceholder')}
            className="w-full bg-canvas border border-borderSubtle rounded-lg pl-9 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {(['ALL', 'S', 'A', 'B', 'CUSTOM'] as const).map((tier) => (
            <button
              key={tier}
              onClick={() => setTierFilter(tier)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                tierFilter === tier
                  ? 'bg-rose-500 text-white shadow-sm shadow-rose-500/40'
                  : 'bg-card text-slate-300 hover:bg-cardHover border border-borderSubtle'
              }`}
            >
              {tier === 'ALL'
                ? t(lang, 'allTiers')
                : tier === 'CUSTOM'
                ? t(lang, 'customComps')
                : `Tier ${tier}`}
            </button>
          ))}
        </div>
      </div>

      {/* Comps List */}
      <div className="space-y-3">
        {filtered.map((comp) => {
          const isExpanded = expandedId === comp.id;
          const isPinned = pinnedCompId === comp.id;
          const activeTraits = computeCompTraits(comp);
          const compTitle = lang === 'vi' ? comp.nameVi : comp.name;

          return (
            <div
              key={comp.id}
              className={`bg-panel border rounded-xl overflow-hidden transition-all ${
                isPinned ? 'border-rose-500/70 shadow-lg shadow-rose-500/10' : 'border-borderSubtle hover:border-slate-600'
              }`}
            >
              {/* Summary Row */}
              <div
                onClick={() => setExpandedId(isExpanded ? null : comp.id)}
                className="p-4 flex flex-wrap items-center justify-between gap-4 cursor-pointer hover:bg-card/40 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-[260px]">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center font-black text-base shadow ${TIER_STYLES[comp.tier]}`}
                  >
                    {comp.tier}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-slate-100 text-[15px]">{compTitle}</h3>
                      {comp.isCustom && (
                        <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-violet-500/20 text-violet-300 border border-violet-500/40">
                          CUSTOM
                        </span>
                      )}
                      {isPinned && (
                        <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-rose-500/20 text-rose-300 border border-rose-500/40">
                          OVERLAY
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-xs text-slate-400">
                      <span className="px-2 py-0.5 rounded bg-card border border-borderSubtle text-slate-200">
                        {comp.playstyle}
                      </span>
                      <span>• {comp.difficulty}</span>
                      <div className="hidden md:flex items-center gap-1 ml-1">
                        {activeTraits.slice(0, 4).map((tr) => (
                          <span
                            key={tr.id}
                            className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[11px]"
                          >
                            {tr.count} {lang === 'vi' ? tr.trait?.nameVi || tr.id : tr.trait?.name || tr.id}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Champion Roster Strip */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {comp.units.map((u, idx) => {
                    const ch = champMap.get(u.championId);
                    if (!ch) return null;
                    const uItems = u.items
                      .map((id) => itemMap.get(id))
                      .filter((x): x is TftItem => Boolean(x));
                    return (
                      <ChampionAvatar
                        key={`${u.championId}-${idx}`}
                        champion={ch}
                        size="sm"
                        stars={u.stars}
                        items={uItems}
                        isCarry={u.isCarry}
                      />
                    );
                  })}
                </div>

                {/* Stats & Quick Actions */}
                <div className="flex items-center gap-4 ml-auto">
                  <div className="grid grid-cols-3 gap-3 text-center text-xs">
                    <div>
                      <div className="text-slate-400 text-[10px]">{t(lang, 'avgPlace')}</div>
                      <div className="font-bold text-amber-300">{comp.avgPlace.toFixed(2)}</div>
                    </div>
                    <div>
                      <div className="text-slate-400 text-[10px]">{t(lang, 'top4')}</div>
                      <div className="font-bold text-emerald-400">{comp.top4Rate.toFixed(1)}%</div>
                    </div>
                    <div>
                      <div className="text-slate-400 text-[10px]">{t(lang, 'winRate')}</div>
                      <div className="font-bold text-rose-400">{comp.winRate.toFixed(1)}%</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => onPinComp(comp)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all ${
                        isPinned
                          ? 'bg-rose-500 text-white'
                          : 'bg-card hover:bg-rose-500/20 text-slate-200 hover:text-rose-300 border border-borderSubtle'
                      }`}
                    >
                      <Pin className="w-3.5 h-3.5" />
                      {isPinned ? t(lang, 'pinned') : t(lang, 'pinToOverlay')}
                    </button>
                    <button
                      onClick={() => onOpenInBuilder(comp)}
                      title={t(lang, 'openInBuilder')}
                      className="p-1.5 rounded-lg bg-card hover:bg-cardHover border border-borderSubtle text-slate-300 hover:text-white"
                    >
                      <Hammer className="w-3.5 h-3.5" />
                    </button>
                    {comp.isCustom && (
                      <button
                        onClick={() => onDeleteCustomComp(comp.id)}
                        className="p-1.5 rounded-lg bg-card hover:bg-red-500/20 border border-borderSubtle text-slate-400 hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <div className="text-slate-500 pl-1">
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </div>
                </div>
              </div>

              {/* Expanded Detail Panel */}
              {isExpanded && (
                <div className="border-t border-borderSubtle bg-canvas/60 p-4 grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-7 flex flex-col items-center justify-center bg-panel/70 border border-borderSubtle rounded-xl p-3 overflow-x-auto">
                    <div className="w-full flex items-center justify-between mb-2 px-1">
                      <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                        {lang === 'vi' ? 'Vị trí xếp bài chuẩn (4×7)' : 'Recommended Positioning (4×7)'}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {comp.units.length} {lang === 'vi' ? 'tướng' : 'units'}
                      </span>
                    </div>
                    <HexBoard units={comp.units} champions={champions} items={items} />
                  </div>

                  <div className="lg:col-span-5 space-y-4">
                    {/* Gameplan */}
                    <div className="bg-panel border border-borderSubtle rounded-xl p-3.5">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-rose-400 mb-2">
                        {t(lang, 'gameplan')}
                      </h4>
                      <ul className="space-y-2 text-xs text-slate-300 leading-relaxed">
                        {(lang === 'vi' ? comp.gameplanVi : comp.gameplanEn).map((step, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="w-4 h-4 rounded-full bg-rose-500/20 text-rose-300 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                              {i + 1}
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Core Artifacts & Priority Components */}
                    <div className="bg-panel border border-borderSubtle rounded-xl p-3.5 space-y-3">
                      <div>
                        <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300 mb-2">
                          <Sparkles className="w-3.5 h-3.5" />
                          {lang === 'vi' ? 'Cổ Vật / Tạo Tác cực mạnh cho bài này' : 'Best Power-Spike Artifacts'}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {comp.coreArtifacts.map((artId) => {
                            const it = itemMap.get(artId);
                            if (!it) return null;
                            return (
                              <span
                                key={artId}
                                className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200"
                              >
                                <ItemMiniIcon item={it} size="xs" />
                                {lang === 'vi' ? it.nameVi : it.name}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <div className="text-xs font-semibold text-slate-400 mb-1.5">
                          {lang === 'vi' ? 'Mảnh trang bị ưu tiên (Vòng đi chợ)' : 'Carousel Priority Components'}
                        </div>
                        <div className="flex items-center gap-2">
                          {comp.coreComponents.map((cid, idx) => {
                            const it = itemMap.get(cid);
                            if (!it) return null;
                            return (
                              <React.Fragment key={cid}>
                                <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-card border border-borderSubtle text-xs text-slate-200">
                                  <ItemMiniIcon item={it} size="xs" />
                                  {lang === 'vi' ? it.nameVi : it.name}
                                </div>
                                {idx < comp.coreComponents.length - 1 && (
                                  <span className="text-slate-500 text-xs">&gt;</span>
                                )}
                              </React.Fragment>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="text-center py-12 text-slate-400 bg-panel border border-borderSubtle rounded-xl">
            {lang === 'vi' ? 'Không tìm thấy đội hình phù hợp.' : 'No matching team compositions found.'}
          </div>
        )}
      </div>
    </div>
  );
};
