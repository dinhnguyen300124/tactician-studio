import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, FlipHorizontal2, Hammer, Pin, Radio, RefreshCw, Search, Sparkles, Trash2 } from 'lucide-react';
import { ChampionAvatar, ItemMiniIcon } from '../components/ChampionAvatar';
import { HexBoard } from '../components/HexBoard';
import { buildStageTransition } from '../data/boardStages';
import type { BoardStage } from '../data/boardStages';
import { TIER_STYLES } from '../data/tftRules';
import { t } from '../i18n/translations';
import { bridge } from '../lib/bridge';
import type { CompDeepDetails, Language, LiveDataState, TeamComp, TftChampion, TftItem, TftTrait, Tier } from '../types/tft';

interface CompsPageProps {
  comps: TeamComp[];
  champions: TftChampion[];
  items: TftItem[];
  traits: TftTrait[];
  datasetMeta: Pick<
    LiveDataState,
    'source' | 'setNumber' | 'patch' | 'ddragonVersion' | 'metaUpdatedAt' | 'gamesAnalyzed' | 'lastUpdated'
  >;
  rankTier: 'diamond_plus' | 'all';
  syncing: boolean;
  autoSyncEnabled: boolean;
  syncIntervalMin: number;
  pinnedCompId: string | null;
  lang: Language;
  onPinComp: (comp: TeamComp) => void;
  onOpenInBuilder: (comp: TeamComp) => void;
  onDeleteCustomComp: (id: string) => void;
  onSyncNow: () => void;
  onChangeRankTier: (tier: 'diamond_plus' | 'all') => void;
}

export const CompsPage: React.FC<CompsPageProps> = ({
  comps,
  champions,
  items,
  traits,
  datasetMeta,
  rankTier,
  syncing,
  autoSyncEnabled,
  syncIntervalMin,
  pinnedCompId,
  lang,
  onPinComp,
  onOpenInBuilder,
  onDeleteCustomComp,
  onSyncNow,
  onChangeRankTier
}) => {
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<'ALL' | Tier | 'CUSTOM'>('ALL');
  const [sortBy, setSortBy] = useState<'avg' | 'top4' | 'win' | 'pick'>('avg');
  const [expandedId, setExpandedId] = useState<string | null>(comps[0]?.id ?? null);
  const [detailStage, setDetailStage] = useState<BoardStage>('late');
  const [detailMirrored, setDetailMirrored] = useState<boolean>(false);
  const [deepDetailsMap, setDeepDetailsMap] = useState<Record<string, CompDeepDetails>>({});

  // Fetch real MetaTFT Lv 4–10 early boards + real statistical hex positioning when expanding a comp!
  useEffect(() => {
    if (!expandedId) return;
    const comp = comps.find((c) => c.id === expandedId);
    if (!comp?.clusterCode || !comp?.clusterId || deepDetailsMap[comp.id]) return;
    let active = true;
    void bridge.getCompDetails(comp.clusterCode, comp.clusterId).then((res) => {
      if (active && res) {
        setDeepDetailsMap((prev) => ({ ...prev, [comp.id]: res }));
      }
    });
    return () => {
      active = false;
    };
  }, [expandedId, comps]);

  const champMap = useMemo(() => new Map(champions.map((c) => [c.id, c])), [champions]);
  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const traitMap = useMemo(() => new Map(traits.map((tr) => [tr.id, tr])), [traits]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = comps.filter((c) => {
      if (tierFilter === 'CUSTOM' && !c.isCustom) return false;
      if (tierFilter !== 'ALL' && tierFilter !== 'CUSTOM' && c.tier !== tierFilter) return false;
      if (!q) return true;
      const inName = c.name.toLowerCase().includes(q) || c.nameVi.toLowerCase().includes(q);
      const inUnit = c.units.some((u) => champMap.get(u.championId)?.name.toLowerCase().includes(q));
      const inPlay = c.playstyle.toLowerCase().includes(q);
      return inName || inUnit || inPlay;
    });

    return [...list].sort((a, b) => {
      if (a.isCustom && !b.isCustom) return -1;
      if (!a.isCustom && b.isCustom) return 1;
      if (sortBy === 'top4') return b.top4Rate - a.top4Rate;
      if (sortBy === 'win') return b.winRate - a.winRate;
      if (sortBy === 'pick') return b.pickRate - a.pickRate;
      return a.avgPlace - b.avgPlace;
    });
  }, [comps, search, tierFilter, sortBy, champMap]);

  const isLiveMeta = datasetMeta.source === 'metatft-live';
  const lastSyncTimeStr = new Date(datasetMeta.metaUpdatedAt || datasetMeta.lastUpdated).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit'
  });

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
      {/* Live MetaTFT Patch Status Banner */}
      <div className="bg-gradient-to-r from-panel via-card to-panel border border-amber-500/35 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-lg shadow-black/20">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-300 font-black text-sm tracking-tight">
              MÙA {datasetMeta.setNumber} • META {datasetMeta.patch}
            </span>

            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                isLiveMeta
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-sky-500/15 border-sky-500/40 text-sky-300'
              }`}
            >
              <Radio className={`w-3.5 h-3.5 ${isLiveMeta ? 'animate-pulse text-emerald-400' : ''}`} />
              {isLiveMeta
                ? lang === 'vi'
                  ? 'ĐỒNG BỘ TRỰC TIẾP METATFT'
                  : 'METATFT REAL-TIME SYNC'
                : lang === 'vi'
                ? 'DỮ LIỆU MÙA 19 (CHỜ ĐỒNG BỘ)'
                : 'SET 19 BUILT-IN (SYNCING)'}
            </span>

            {autoSyncEnabled && (
              <span className="text-[11px] text-slate-400">
                • {lang === 'vi' ? `Tự cập nhật mỗi ${syncIntervalMin} phút` : `Auto-refresh every ${syncIntervalMin}m`}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
            <span>
              {lang === 'vi' ? 'Cập nhật lúc:' : 'Updated:'}{' '}
              <strong className="text-white">{lastSyncTimeStr}</strong>
            </span>
            <span>•</span>
            <span>
              <strong className="text-amber-300">{comps.length}</strong>{' '}
              {lang === 'vi' ? 'đội hình đang xếp hạng' : 'ranked comps'}
            </span>
            {datasetMeta.gamesAnalyzed && datasetMeta.gamesAnalyzed > 0 ? (
              <>
                <span>•</span>
                <span>
                  {lang === 'vi' ? 'Phân tích:' : 'Analyzed:'}{' '}
                  <strong className="text-emerald-300">
                    {datasetMeta.gamesAnalyzed.toLocaleString()}
                  </strong>{' '}
                  {lang === 'vi' ? 'trận xếp hạng' : 'ranked games'}
                </span>
              </>
            ) : null}
            {datasetMeta.ddragonVersion && (
              <>
                <span>•</span>
                <span className="text-slate-400">Riot CDN {datasetMeta.ddragonVersion}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={rankTier}
            onChange={(e) => onChangeRankTier(e.target.value as 'diamond_plus' | 'all')}
            className="bg-canvas border border-borderSubtle rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-200 focus:outline-none focus:border-rose-500"
          >
            <option value="diamond_plus">{lang === 'vi' ? 'Bậc: Kim Cương+' : 'Rank: Diamond+'}</option>
            <option value="all">{lang === 'vi' ? 'Bậc: Tất cả xếp hạng' : 'Rank: All Ranks'}</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'avg' | 'top4' | 'win' | 'pick')}
            className="bg-canvas border border-borderSubtle rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-200 focus:outline-none focus:border-rose-500"
          >
            <option value="avg">{lang === 'vi' ? 'Sắp xếp: Hạng TB' : 'Sort: Avg Place'}</option>
            <option value="top4">{lang === 'vi' ? 'Sắp xếp: Tỉ lệ Top 4' : 'Sort: Top 4 Rate'}</option>
            <option value="win">{lang === 'vi' ? 'Sắp xếp: Tỉ lệ Thắng' : 'Sort: Win Rate'}</option>
            <option value="pick">{lang === 'vi' ? 'Sắp xếp: Tỉ lệ Chọn' : 'Sort: Pick Rate'}</option>
          </select>

          <button
            onClick={onSyncNow}
            disabled={syncing}
            className="px-3.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 transition-all shadow-sm shadow-rose-500/30"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing
              ? lang === 'vi'
                ? 'Đang đồng bộ...'
                : 'Syncing...'
              : lang === 'vi'
              ? 'Cập nhật MetaTFT ngay'
              : 'Sync MetaTFT Now'}
          </button>
        </div>
      </div>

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
                  <div className="grid grid-cols-4 gap-2.5 text-center text-xs">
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
                    <div>
                      <div className="text-slate-400 text-[10px]">{lang === 'vi' ? 'Chọn' : 'Pick'}</div>
                      <div className="font-bold text-sky-300">{comp.pickRate.toFixed(2)}</div>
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
              {isExpanded && (() => {
                const deep = deepDetailsMap[comp.id];
                const baseBoard = buildStageTransition(comp, champions, detailStage, lang);
                let displayUnits = baseBoard.units;
                let displayTip = baseBoard.tip;

                if (deep) {
                  if (detailStage === 'late' && Object.keys(deep.positioning).length > 0) {
                    displayUnits = comp.units.map((u) => {
                      const p = deep.positioning[u.championId];
                      return p ? { ...u, row: p.row, col: p.col } : u;
                    });
                    displayTip =
                      lang === 'vi'
                        ? 'Vị trí xếp bài chuẩn thống kê thực tế từ MetaTFT (có thể bấm Đảo gương Trái ↔ Phải).'
                        : 'Real MetaTFT statistical hex positioning (click Flip for Left ↔ Right mirror).';
                  } else if (detailStage !== 'late') {
                    const lv = detailStage === 'early' ? 5 : 6;
                    const realEarly = deep.earlyOptions[lv]?.[0];
                    if (realEarly && realEarly.units.length > 0) {
                      const baseById = new Map(comp.units.map((u) => [u.championId, u]));
                      displayUnits = realEarly.units.map((cid, idx) => {
                        const existing = baseById.get(cid);
                        const p = deep.positioning[cid];
                        return {
                          championId: cid,
                          row: p?.row ?? existing?.row ?? (idx < 3 ? 0 : 3),
                          col: p?.col ?? existing?.col ?? (idx % 7),
                          stars: existing?.stars || 2,
                          items: existing?.items || [],
                          isCarry: existing?.isCarry
                        };
                      });
                      displayTip =
                        lang === 'vi'
                          ? `Đội hình thực tế MetaTFT Cấp ${lv}: Tỉ lệ thắng vòng đấu ${realEarly.winRate}% (${realEarly.count.toLocaleString()} trận).`
                          : `MetaTFT Live Lv ${lv}: ${realEarly.winRate}% round winrate (${realEarly.count.toLocaleString()} games).`;
                    }
                  }
                }

                return (
                <div className="border-t border-borderSubtle bg-canvas/60 p-4 grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-7 flex flex-col items-center justify-center bg-panel/70 border border-borderSubtle rounded-xl p-3 overflow-x-auto space-y-2">
                    <div className="w-full flex flex-wrap items-center justify-between gap-2 px-1">
                      <div className="flex items-center gap-1.5">
                        {(
                          [
                            ['early', lang === 'vi' ? 'Đầu trận (Lv 4-5)' : 'Early (Lv 4-5)'],
                            ['mid', lang === 'vi' ? 'Giữa trận (Lv 6-7)' : 'Mid (Lv 6-7)'],
                            ['late', lang === 'vi' ? 'Cuối trận (Full)' : 'Final Board']
                          ] as const
                        ).map(([st, label]) => (
                          <button
                            key={st}
                            onClick={() => setDetailStage(st)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all border ${
                              detailStage === st
                                ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                                : 'bg-canvas border-borderSubtle text-slate-400 hover:text-white'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>

                      <button
                        onClick={() => setDetailMirrored((m) => !m)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1.5 border transition-all ${
                          detailMirrored
                            ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                            : 'bg-canvas border-borderSubtle text-slate-300 hover:text-white'
                        }`}
                      >
                        <FlipHorizontal2 className="w-3.5 h-3.5" />
                        {lang === 'vi' ? 'Đảo gương Trái ↔ Phải' : 'Flip Left ↔ Right'}
                      </button>
                    </div>
                    <HexBoard
                      units={displayUnits}
                      champions={champions}
                      items={items}
                      mirrored={detailMirrored}
                    />
                    <div className="w-full text-xs text-slate-300 bg-canvas/80 border border-borderSubtle rounded-lg px-3 py-2">
                      {displayTip}
                    </div>
                  </div>

                  <div className="lg:col-span-5 space-y-4">
                    {/* Gameplan + Real MetaTFT Lv 4–7 Early Winrate Table */}
                    {deep && Object.keys(deep.earlyOptions).length > 0 && (
                      <div className="bg-panel border border-emerald-500/35 rounded-xl p-3.5 space-y-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                          {lang === 'vi' ? 'Đầu trận chuẩn MetaTFT (Cấp 4 → 7)' : 'Live MetaTFT Early Boards (Lv 4 → 7)'}
                        </h4>
                        <div className="space-y-1.5">
                          {([4, 5, 6, 7] as const).map((lv) => {
                            const row = deep.earlyOptions[lv]?.[0];
                            if (!row) return null;
                            return (
                              <div
                                key={lv}
                                className="flex items-center justify-between gap-2 bg-canvas/80 border border-borderSubtle rounded-lg px-2.5 py-1.5"
                              >
                                <span className="text-xs font-extrabold text-slate-300 w-12 shrink-0">Cấp {lv}</span>
                                <div className="flex items-center gap-1 flex-wrap flex-1">
                                  {row.units.map((cid, idx) => {
                                    const ch = champMap.get(cid);
                                    if (!ch) return null;
                                    return <ChampionAvatar key={`${cid}-${idx}`} champion={ch} size="xs" />;
                                  })}
                                </div>
                                <span className="text-xs font-black text-emerald-300 shrink-0">
                                  {row.winRate}% thắng vòng
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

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
                );
              })()}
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
