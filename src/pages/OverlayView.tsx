import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Dices,
  Lock,
  Minus,
  Plus,
  Sparkles,
  Star,
  Unlock,
  X
} from 'lucide-react';
import { ChampionAvatar, ItemMiniIcon } from '../components/ChampionAvatar';
import { HexBoard } from '../components/HexBoard';
import { calculateRollOdds, POOL_SIZE_BY_COST, SHOP_ODDS_BY_LEVEL } from '../data/tftRules';
import { t } from '../i18n/translations';
import { bridge } from '../lib/bridge';
import type {
  AppSettings,
  TeamComp,
  TftChampion,
  TftItem,
  TrackedUnitState
} from '../types/tft';

interface OverlayViewProps {
  settings: AppSettings;
  champions: TftChampion[];
  items: TftItem[];
  pinnedComp: TeamComp | null;
  trackedUnits: Record<string, TrackedUnitState>;
  playerLevel: number;
  onUpdateTracked: (tracked: Record<string, TrackedUnitState>, level: number) => void;
}

function playAlertTone(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(784, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1046.5, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.26);
  } catch {
    // Audio context might be blocked
  }
}

export const OverlayView: React.FC<OverlayViewProps> = ({
  settings,
  champions,
  items,
  pinnedComp,
  trackedUnits,
  playerLevel,
  onUpdateTracked
}) => {
  const lang = settings.language;
  const [tab, setTab] = useState<'comp' | 'pool' | 'odds'>('comp');
  const [addChampId, setAddChampId] = useState<string>('');
  const prevAlertKeysRef = useRef<Set<string>>(new Set());

  const champMap = useMemo(() => new Map(champions.map((c) => [c.id, c])), [champions]);
  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  // Combine explicitly tracked units + pinned comp units so Pool Tracker is immediately populated
  const trackedList = useMemo(() => {
    const ids = new Set<string>(Object.keys(trackedUnits));
    if (pinnedComp) {
      for (const u of pinnedComp.units) {
        ids.add(u.championId);
      }
    }
    return [...ids]
      .map((id) => {
        const champ = champMap.get(id);
        if (!champ) return null;
        const state: TrackedUnitState = trackedUnits[id] || {
          championId: id,
          owned: 0,
          opponents: 0,
          marked3Star: Boolean(pinnedComp?.units.find((u) => u.championId === id && u.stars === 3)),
          opponentNear3Star: false
        };
        return { champ, state };
      })
      .filter((x): x is { champ: TftChampion; state: TrackedUnitState } => Boolean(x))
      .sort((a, b) => Number(b.state.marked3Star) - Number(a.state.marked3Star) || b.champ.cost - a.champ.cost);
  }, [trackedUnits, pinnedComp, champMap]);

  // Trigger audio chime when a new 3-star alert fires
  const activeAlerts = useMemo(() => {
    if (!settings.alert3Star) return [];
    const alerts: Array<{ champ: TftChampion; type: 'opponent' | 'self' | 'blocked'; count: number }> = [];
    for (const { champ, state } of trackedList) {
      const pool = POOL_SIZE_BY_COST[champ.cost];
      const left = Math.max(0, pool - state.owned - state.opponents);
      if (state.opponents >= settings.alert3StarThreshold) {
        alerts.push({ champ, type: 'opponent', count: state.opponents });
      } else if (state.owned >= settings.alert3StarThreshold && state.owned < 9) {
        alerts.push({ champ, type: 'self', count: state.owned });
      }
      if (state.marked3Star && state.owned + left < 9) {
        alerts.push({ champ, type: 'blocked', count: left });
      }
    }
    return alerts;
  }, [trackedList, settings.alert3Star, settings.alert3StarThreshold]);

  useEffect(() => {
    const nextKeys = new Set(activeAlerts.map((a) => `${a.champ.id}:${a.type}`));
    let hasNew = false;
    for (const k of nextKeys) {
      if (!prevAlertKeysRef.current.has(k)) {
        hasNew = true;
        break;
      }
    }
    prevAlertKeysRef.current = nextKeys;
    if (hasNew && settings.alert3Star && settings.alert3StarSound) {
      playAlertTone();
    }
  }, [activeAlerts, settings.alert3Star, settings.alert3StarSound]);

  const mutateUnit = (champId: string, updater: (prev: TrackedUnitState) => TrackedUnitState) => {
    const existing: TrackedUnitState = trackedUnits[champId] || {
      championId: champId,
      owned: 0,
      opponents: 0,
      marked3Star: false,
      opponentNear3Star: false
    };
    const nextUnit = updater(existing);
    onUpdateTracked({ ...trackedUnits, [champId]: nextUnit }, playerLevel);
  };

  const handleAddTrack = () => {
    if (!addChampId) return;
    mutateUnit(addChampId, (u) => ({ ...u, marked3Star: true }));
    setAddChampId('');
  };

  const bgAlpha = Math.max(0.35, Math.min(1, settings.overlayOpacity));

  return (
    <div
      style={{ backgroundColor: `rgba(11, 13, 19, ${bgAlpha})` }}
      className="h-screen w-screen flex flex-col rounded-xl border border-slate-700/80 text-slate-100 overflow-hidden shadow-2xl select-none"
    >
      {/* Draggable Overlay Header */}
      <div className="app-drag px-3 py-2 bg-black/45 border-b border-slate-700/70 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow shadow-rose-500/70 shrink-0" />
          <span className="text-xs font-extrabold tracking-tight text-white truncate">
            {pinnedComp
              ? lang === 'vi'
                ? pinnedComp.nameVi
                : pinnedComp.name
              : 'Tactician Overlay'}
          </span>
        </div>

        <div className="app-no-drag flex items-center gap-1 shrink-0">
          <button
            onClick={() => bridge.setOverlayClickThrough(!settings.overlayClickThrough)}
            title={`${t(lang, 'hotkeyLockLabel')} (${settings.hotkeyToggleLock})`}
            className={`px-1.5 py-1 rounded text-[10px] font-bold flex items-center gap-1 border ${
              settings.overlayClickThrough
                ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                : 'bg-slate-800/80 border-slate-600 text-slate-300 hover:text-white'
            }`}
          >
            {settings.overlayClickThrough ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
            {settings.overlayClickThrough ? t(lang, 'overlayLocked') : t(lang, 'overlayUnlocked')}
          </button>
          <button
            onClick={() => bridge.toggleOverlay(false)}
            className="p-1 rounded hover:bg-rose-500/30 text-slate-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Live 3-Star Alerts Banner */}
      {activeAlerts.length > 0 && (
        <div
          className={`px-3 py-2 bg-rose-600/25 border-b border-rose-500/60 space-y-1 ${
            settings.inGameAnimations ? 'animate-alert-pulse' : ''
          }`}
        >
          {activeAlerts.slice(0, 2).map((al, i) => (
            <div key={i} className="flex items-center gap-1.5 text-[11px] font-bold text-rose-200">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              {al.type === 'opponent' && (
                <span>
                  {lang === 'vi'
                    ? `CẢNH BÁO 3★: Đối thủ đang giữ ${al.count} ${al.champ.name} — hãy chặn thẻ!`
                    : `3★ ALERT: Opponent holds ${al.count} ${al.champ.name} — contest now!`}
                </span>
              )}
              {al.type === 'self' && (
                <span>
                  {lang === 'vi'
                    ? `SẮP 3★: Bạn đã có ${al.count}/9 ${al.champ.name} (thiếu ${9 - al.count})!`
                    : `NEAR 3★: You have ${al.count}/9 ${al.champ.name} (${9 - al.count} left)!`}
                </span>
              )}
              {al.type === 'blocked' && (
                <span className="text-amber-300">
                  {lang === 'vi'
                    ? `HẾT BỂ 3★: ${al.champ.name} chỉ còn ${al.count} bản sao trong bể!`
                    : `CONTESTED: Only ${al.count} ${al.champ.name} left in pool!`}
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Overlay Tabs */}
      <div className="px-2 pt-2 pb-1.5 flex items-center gap-1 border-b border-slate-800">
        {(
          [
            ['comp', t(lang, 'overlayCompTab')],
            ['pool', t(lang, 'overlayPoolTab')],
            ['odds', t(lang, 'overlayOddsTab')]
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
              tab === k
                ? 'bg-rose-500 text-white shadow-sm shadow-rose-500/40'
                : 'bg-slate-900/70 text-slate-400 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Overlay Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {tab === 'comp' && (
          <>
            {pinnedComp ? (
              <>
                <div className="flex justify-center bg-black/30 rounded-xl p-2 border border-slate-800">
                  <HexBoard units={pinnedComp.units} champions={champions} items={items} compact />
                </div>

                {/* Shop Card Hint */}
                {settings.shopCardHint && (
                  <div className="bg-black/35 border border-slate-800 rounded-xl p-2.5 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-bold text-amber-300">
                      <span className="flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" />
                        {lang === 'vi' ? 'Gợi ý nhận thẻ (Ưu tiên mua)' : 'Shop Priority Targets'}
                      </span>
                      <span className="text-[10px] text-slate-400">{pinnedComp.playstyle}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[...pinnedComp.units]
                        .sort((a, b) => Number(Boolean(b.isCarry)) - Number(Boolean(a.isCarry)))
                        .map((u, i) => {
                          const ch = champMap.get(u.championId);
                          if (!ch) return null;
                          const uItems = u.items
                            .map((id) => itemMap.get(id))
                            .filter((x): x is TftItem => Boolean(x));
                          return (
                            <ChampionAvatar
                              key={`${u.championId}-${i}`}
                              champion={ch}
                              size="sm"
                              stars={u.stars}
                              items={uItems}
                              isCarry={u.isCarry}
                              showName
                            />
                          );
                        })}
                    </div>
                  </div>
                )}

                {/* Core Artifacts Strip */}
                {pinnedComp.coreArtifacts.length > 0 && (
                  <div className="bg-black/35 border border-slate-800 rounded-xl p-2.5">
                    <div className="text-[10px] font-bold uppercase text-amber-400 mb-1.5">
                      {lang === 'vi' ? 'Cổ Vật / Tạo Tác nên lấy' : 'Priority Artifacts'}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {pinnedComp.coreArtifacts.map((aid) => {
                        const it = itemMap.get(aid);
                        if (!it) return null;
                        return (
                          <span
                            key={aid}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-[10px] text-amber-200"
                          >
                            <ItemMiniIcon item={it} size="xs" />
                            {lang === 'vi' ? it.nameVi : it.name}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-10 text-xs text-slate-400 space-y-2">
                <p>
                  {lang === 'vi'
                    ? 'Chưa có đội hình nào được ghim.'
                    : 'No team composition pinned yet.'}
                </p>
                <p className="text-[11px] text-slate-500">
                  {lang === 'vi'
                    ? `Bấm "Ghim lên Overlay" ở tab Đội hình hoặc bấm ${settings.hotkeyShowMain} để mở cửa sổ chính.`
                    : `Click "Pin to Overlay" in Comps or press ${settings.hotkeyShowMain} to open the main app.`}
                </p>
              </div>
            )}
          </>
        )}

        {tab === 'pool' && (
          <div className="space-y-2.5">
            {/* Level Selector + Add Champion */}
            <div className="flex items-center justify-between gap-2 bg-black/40 border border-slate-800 rounded-xl p-2">
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-slate-400 font-semibold">Lv</span>
                <select
                  value={playerLevel}
                  onChange={(e) => onUpdateTracked(trackedUnits, Number(e.target.value))}
                  className="bg-slate-800 border border-slate-600 rounded px-1.5 py-0.5 text-xs font-bold text-amber-300"
                >
                  {[3, 4, 5, 6, 7, 8, 9, 10].map((lv) => (
                    <option key={lv} value={lv}>
                      {lv}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1 flex-1">
                <select
                  value={addChampId}
                  onChange={(e) => setAddChampId(e.target.value)}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-200 min-w-0"
                >
                  <option value="">
                    {lang === 'vi' ? '+ Thêm tướng theo dõi...' : '+ Add champion to track...'}
                  </option>
                  {champions.map((c) => (
                    <option key={c.id} value={c.id}>
                      [{c.cost}🟡] {c.name}
                    </option>
                  ))}
                </select>
                <button
                  onClick={handleAddTrack}
                  disabled={!addChampId}
                  className="px-2 py-1 rounded bg-rose-500 text-white text-[11px] font-bold disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>

            {/* Tracked Champions Pool List */}
            {trackedList.map(({ champ, state }) => {
              const odds = calculateRollOdds({
                cost: champ.cost,
                level: playerLevel,
                owned: state.owned,
                opponents: state.opponents
              });
              const pctLeft = Math.round((odds.copiesLeft / odds.poolSize) * 100);
              const isAlert =
                settings.alert3Star &&
                (state.opponents >= settings.alert3StarThreshold ||
                  (state.marked3Star && !odds.canStill3Star));

              return (
                <div
                  key={champ.id}
                  className={`rounded-xl p-2.5 border transition-all ${
                    isAlert
                      ? 'bg-rose-950/50 border-rose-500'
                      : state.marked3Star
                      ? 'bg-amber-950/25 border-amber-500/45'
                      : 'bg-black/40 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <ChampionAvatar champion={champ} size="xs" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-white truncate">{champ.name}</span>
                          {settings.mark3Star && (
                            <button
                              onClick={() =>
                                mutateUnit(champ.id, (u) => ({ ...u, marked3Star: !u.marked3Star }))
                              }
                              title={t(lang, 'settingsMark3Star')}
                              className={`p-0.5 rounded ${
                                state.marked3Star ? 'text-amber-300' : 'text-slate-600 hover:text-slate-300'
                              }`}
                            >
                              <Star
                                className={`w-3.5 h-3.5 ${state.marked3Star ? 'fill-amber-300' : ''}`}
                              />
                            </button>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {t(lang, 'remainingPool')}:{' '}
                          <strong className={odds.copiesLeft <= 3 ? 'text-rose-400' : 'text-emerald-400'}>
                            {odds.copiesLeft}/{odds.poolSize}
                          </strong>{' '}
                          • Roll: <strong className="text-sky-300">{odds.perShopAtLeastOne.toFixed(1)}%</strong>
                        </div>
                      </div>
                    </div>

                    {/* Counters: Yours & Opponents */}
                    <div className="flex items-center gap-2 shrink-0 text-[10px]">
                      <div className="flex flex-col items-center">
                        <span className="text-slate-400">{t(lang, 'yourCopies')}</span>
                        <div className="flex items-center gap-1 mt-0.5">
                          <button
                            onClick={() =>
                              mutateUnit(champ.id, (u) => ({ ...u, owned: Math.max(0, u.owned - 1) }))
                            }
                            className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 flex items-center justify-center"
                          >
                            <Minus className="w-2.5 h-2.5" />
                          </button>
                          <span className="w-4 text-center font-bold text-emerald-300">{state.owned}</span>
                          <button
                            onClick={() =>
                              mutateUnit(champ.id, (u) => ({
                                ...u,
                                owned: Math.min(9, u.owned + 1)
                              }))
                            }
                            className="w-4 h-4 rounded bg-slate-800 hover:bg-emerald-600 flex items-center justify-center"
                          >
                            <Plus className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-col items-center">
                        <span className="text-slate-400">{t(lang, 'opponentCopies')}</span>
                        <div className="flex items-center gap-1 mt-0.5">
                          <button
                            onClick={() =>
                              mutateUnit(champ.id, (u) => ({
                                ...u,
                                opponents: Math.max(0, u.opponents - 1)
                              }))
                            }
                            className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 flex items-center justify-center"
                          >
                            <Minus className="w-2.5 h-2.5" />
                          </button>
                          <span className="w-4 text-center font-bold text-rose-300">{state.opponents}</span>
                          <button
                            onClick={() =>
                              mutateUnit(champ.id, (u) => ({
                                ...u,
                                opponents: Math.min(odds.poolSize, u.opponents + 1)
                              }))
                            }
                            className="w-4 h-4 rounded bg-slate-800 hover:bg-rose-600 flex items-center justify-center"
                          >
                            <Plus className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Pool Progress Bar */}
                  <div className="mt-2 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      style={{ width: `${pctLeft}%` }}
                      className={`h-full transition-all ${
                        !odds.canStill3Star
                          ? 'bg-rose-500'
                          : pctLeft < 40
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'odds' && (
          <div className="space-y-3">
            <div className="bg-black/40 border border-slate-800 rounded-xl p-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300 mb-2">
                <Dices className="w-3.5 h-3.5" />
                {lang === 'vi' ? 'Bảng tỉ lệ cửa hàng theo cấp độ' : 'Shop Odds by Level'}
              </div>
              <table className="w-full text-[11px] text-center">
                <thead>
                  <tr className="text-slate-400 border-b border-slate-800">
                    <th className="py-1">Lv</th>
                    <th className="text-slate-300">1🟡</th>
                    <th className="text-emerald-400">2🟡</th>
                    <th className="text-sky-400">3🟡</th>
                    <th className="text-fuchsia-400">4🟡</th>
                    <th className="text-amber-300">5🟡</th>
                  </tr>
                </thead>
                <tbody>
                  {[3, 4, 5, 6, 7, 8, 9, 10].map((lv) => {
                    const row = SHOP_ODDS_BY_LEVEL[lv];
                    const isCur = lv === playerLevel;
                    return (
                      <tr
                        key={lv}
                        onClick={() => onUpdateTracked(trackedUnits, lv)}
                        className={`cursor-pointer border-b border-slate-800/50 ${
                          isCur ? 'bg-rose-500/25 font-bold text-white' : 'text-slate-300 hover:bg-white/5'
                        }`}
                      >
                        <td className="py-1.5">{lv}</td>
                        {row.map((pct, idx) => (
                          <td key={idx} className={pct === 0 ? 'text-slate-600' : ''}>
                            {pct}%
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="bg-black/40 border border-slate-800 rounded-xl p-2.5 text-[11px]">
              <div className="font-bold text-slate-300 mb-1.5">
                {lang === 'vi' ? 'Tổng số bản sao mỗi tướng trong bể:' : 'Total copies per champion in pool:'}
              </div>
              <div className="grid grid-cols-5 gap-1.5 text-center">
                {([1, 2, 3, 4, 5] as const).map((cost) => (
                  <div key={cost} className="bg-slate-900 rounded-lg py-1.5 border border-slate-800">
                    <div className="text-[10px] text-slate-400">{cost}🟡</div>
                    <div className="font-black text-amber-300">{POOL_SIZE_BY_COST[cost]}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Hotkey Hint */}
      <div className="px-3 py-1.5 bg-black/50 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-500">
        <span>Overlay: {settings.hotkeyToggleOverlay}</span>
        <span>Lock: {settings.hotkeyToggleLock}</span>
        <span>Matcher: {settings.hotkeyArtifactMatcher}</span>
      </div>
    </div>
  );
};
