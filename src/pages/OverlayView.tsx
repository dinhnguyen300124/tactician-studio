import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Dices,
  Eye,
  EyeOff,
  FlipHorizontal2,
  Lock,
  Minus,
  Pin,
  Plus,
  RotateCcw,
  ScanSearch,
  Search,
  Sparkles,
  Star,
  Unlock,
  X,
  Zap
} from 'lucide-react';
import { ChampionAvatar, ItemMiniIcon } from '../components/ChampionAvatar';
import { HexBoard } from '../components/HexBoard';
import { buildStageTransition } from '../data/boardStages';
import type { BoardStage } from '../data/boardStages';
import {
  detectShopPurchaseDiff,
  evaluateAdvisorOption,
  markBestPick,
  matchOcrLinesToGameElements,
  normalizeVi
} from '../data/advisor';
import type { AdvisorOption, ShopMatchHit } from '../data/advisor';
import { calculateRollOdds, POOL_SIZE_BY_COST, SHOP_ODDS_BY_LEVEL, TIER_STYLES } from '../data/tftRules';
import { t } from '../i18n/translations';
import { bridge } from '../lib/bridge';
import type { ScreenScanResult } from '../lib/bridge';
import type {
  AppSettings,
  TeamComp,
  TftAugment,
  TftChampion,
  TftItem,
  TftTrait,
  TrackedUnitState
} from '../types/tft';

interface OverlayViewProps {
  settings: AppSettings;
  champions: TftChampion[];
  items: TftItem[];
  traits: TftTrait[];
  augments: TftAugment[];
  comps: TeamComp[];
  patch: string;
  pinnedComp: TeamComp | null;
  trackedUnits: Record<string, TrackedUnitState>;
  playerLevel: number;
  onUpdateTracked: (tracked: Record<string, TrackedUnitState>, level: number) => void;
  onPinComp: (comp: TeamComp) => void;
}

function playAlertTone(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
  traits,
  augments,
  comps,
  patch,
  pinnedComp,
  trackedUnits,
  playerLevel,
  onUpdateTracked,
  onPinComp
}) => {
  const lang = settings.language;
  const [tab, setTab] = useState<'comp' | 'advisor' | 'pool' | 'odds'>('comp');
  const [boardStage, setBoardStage] = useState<BoardStage>('late');
  const [mirrored, setMirrored] = useState<boolean>(false);
  const [addChampId, setAddChampId] = useState<string>('');
  const prevAlertKeysRef = useRef<Set<string>>(new Set());

  // Advisor & Screen OCR state (manual + real-time Auto-Watch)
  const [scanMode, setScanMode] = useState<'auto' | 'augment' | 'item' | 'shop'>('auto');
  const [scanning, setScanning] = useState(false);
  const [scanNotice, setScanNotice] = useState<string>('');
  const [advisorOptions, setAdvisorOptions] = useState<AdvisorOption[]>([]);
  const [autoDetectedOptions, setAutoDetectedOptions] = useState<AdvisorOption[]>([]);
  const [autoDismissedKey, setAutoDismissedKey] = useState<string>('');
  const [lastAutoMs, setLastAutoMs] = useState<number>(0);
  const [detectedStage, setDetectedStage] = useState<string>('');
  const [autoBuyToast, setAutoBuyToast] = useState<string>('');
  const [shopHits, setShopHits] = useState<ShopMatchHit[]>([]);
  const [manualQuery, setManualQuery] = useState('');
  const autoMissCountRef = useRef<number>(0);
  const shopMissCountRef = useRef<number>(0);
  const lastAutoKeyRef = useRef<string>('');
  const prevShopSlotsRef = useRef<Map<number, string>>(new Map());
  const recentVanishedShopRef = useRef<Map<number, string>>(new Map());
  const lastAutoStageBucketRef = useRef<BoardStage | null>(null);
  const lastShop3StarSoundKeyRef = useRef<string>('');
  const toastTimerRef = useRef<number | null>(null);

  const champMap = useMemo(() => new Map(champions.map((c) => [c.id, c])), [champions]);
  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  const marked3StarIds = useMemo(() => {
    const set = new Set<string>();
    for (const [id, st] of Object.entries(trackedUnits)) {
      if (st.marked3Star) set.add(id);
    }
    for (const u of pinnedComp?.units || []) {
      if (u.stars === 3) set.add(u.championId);
    }
    return set;
  }, [trackedUnits, pinnedComp]);

  // Apply OCR scan result from Auto-Watch background monitor OR manual Alt+S scan
  const applyScanResult = (res: ScreenScanResult, forcedMode?: 'auto' | 'augment' | 'item' | 'shop') => {
    const isAuto = res.source === 'auto';
    const useMode = isAuto ? 'auto' : forcedMode || scanMode;

    if (!res.ok) {
      if (!isAuto) {
        setScanNotice(
          lang === 'vi'
            ? `Không quét được màn hình (${res.error || 'lỗi OCR'}). Bạn vẫn có thể gõ tên bên dưới để so sánh ngay.`
            : `Scan failed (${res.error || 'OCR error'}). You can type names below to compare instantly.`
        );
      }
      return;
    }

    const matched = matchOcrLinesToGameElements({
      lines: res.lines,
      mode: useMode,
      isAutoWatch: isAuto,
      augments,
      items,
      champions,
      pinnedComp,
      marked3StarIds,
      comps,
      traits,
      lang
    });

    if (isAuto) {
      setLastAutoMs(res.durationMs);

      // 1. Auto-detect Player Level ("Cấp X" / "Lvl X") & Stage ("2-1", "3-2", "4-2") from HUD
      let nextLevel = playerLevel;
      let nextTracked = trackedUnits;
      let sharedDirty = false;

      if (matched.telemetry.detectedLevel && matched.telemetry.detectedLevel !== playerLevel) {
        nextLevel = matched.telemetry.detectedLevel;
        sharedDirty = true;
      }

      if (matched.telemetry.stageText && matched.telemetry.stageMajor) {
        setDetectedStage(matched.telemetry.stageText);
        const major = matched.telemetry.stageMajor;
        const minor = matched.telemetry.stageMinor || 1;
        const targetStage: BoardStage =
          major <= 2 ? 'early' : major === 3 || (major === 4 && minor <= 1) ? 'mid' : 'late';
        if (lastAutoStageBucketRef.current !== targetStage) {
          lastAutoStageBucketRef.current = targetStage;
          setBoardStage(targetStage);
        }
      }

      // 2. Auto-detect Shop cards & automatically increment "Của bạn" when user buys a tracked/comp champion!
      if (matched.shopHits.length > 0) {
        shopMissCountRef.current = 0;
        setShopHits(matched.shopHits);

        const currSlots = new Map<number, string>();
        for (const h of matched.shopHits) {
          currSlots.set(h.slotIndex, h.champion.id);
        }

        // Play soft chime when a 3★ recruitment target appears in a fresh Shop!
        const shop3StarHits = matched.shopHits.filter(
          (h) => h.marked3Star && (trackedUnits[h.champion.id]?.owned ?? 0) < 9
        );
        const soundSig = shop3StarHits.map((h) => `${h.slotIndex}:${h.champion.id}`).join('|');
        if (
          shop3StarHits.length > 0 &&
          soundSig !== lastShop3StarSoundKeyRef.current &&
          settings.alert3Star &&
          settings.alert3StarSound
        ) {
          lastShop3StarSoundKeyRef.current = soundSig;
          playAlertTone();
        } else if (shop3StarHits.length === 0) {
          lastShop3StarSoundKeyRef.current = '';
        }

        const diff = detectShopPurchaseDiff(
          prevShopSlotsRef.current,
          currSlots,
          recentVanishedShopRef.current
        );

        const relevantIds = new Set<string>([
          ...Object.keys(trackedUnits),
          ...(pinnedComp?.units.map((u) => u.championId) || [])
        ]);

        const boughtNames: string[] = [];
        if (diff.purchased.length > 0 || diff.reappeared.length > 0) {
          const updatedMap: Record<string, TrackedUnitState> = { ...nextTracked };
          let mapChanged = false;

          for (const p of diff.purchased) {
            if (!relevantIds.has(p.championId)) continue;
            const cur = updatedMap[p.championId] || {
              championId: p.championId,
              owned: 0,
              opponents: 0,
              marked3Star: Boolean(pinnedComp?.units.find((u) => u.championId === p.championId && u.stars === 3)),
              opponentNear3Star: false
            };
            if (cur.owned < 9) {
              updatedMap[p.championId] = { ...cur, owned: cur.owned + 1 };
              mapChanged = true;
              const nm = champMap.get(p.championId)?.name;
              if (nm) boughtNames.push(nm);
            }
          }

          for (const r of diff.reappeared) {
            const cur = updatedMap[r.championId];
            if (cur && cur.owned > 0) {
              updatedMap[r.championId] = { ...cur, owned: Math.max(0, cur.owned - 1) };
              mapChanged = true;
            }
          }

          if (mapChanged) {
            nextTracked = updatedMap;
            sharedDirty = true;
          }
        }

        if (boughtNames.length > 0) {
          setAutoBuyToast(
            lang === 'vi'
              ? `⚡ Tự đếm +1 mua Shop: ${boughtNames.join(', ')}`
              : `⚡ Auto +1 bought: ${boughtNames.join(', ')}`
          );
          if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
          toastTimerRef.current = window.setTimeout(() => setAutoBuyToast(''), 3500);
        }

        const nextVanished = new Map<number, string>();
        for (const p of diff.purchased) {
          nextVanished.set(p.slotIndex, p.championId);
        }
        recentVanishedShopRef.current = nextVanished;
        prevShopSlotsRef.current = currSlots;
      } else {
        shopMissCountRef.current += 1;
        if (shopMissCountRef.current >= 2) {
          setShopHits([]);
          prevShopSlotsRef.current = new Map();
          recentVanishedShopRef.current = new Map();
        }
      }

      if (sharedDirty) {
        onUpdateTracked(nextTracked, nextLevel);
      }

      if (matched.options.length > 0) {
        autoMissCountRef.current = 0;
        const sigKey = matched.options.map((o) => o.id).join('|');
        setAutoDetectedOptions(matched.options);
        if (sigKey !== lastAutoKeyRef.current) {
          lastAutoKeyRef.current = sigKey;
          setAdvisorOptions(matched.options);
          setScanNotice(
            lang === 'vi'
              ? `⚡ Tự động phát hiện (${res.durationMs}ms): ${matched.options.length} ${
                  matched.detectedKind === 'item' ? 'Trang bị / Tạo Tác' : 'Lõi Nâng Cấp'
                }.`
              : `⚡ Auto-detected (${res.durationMs}ms): ${matched.options.length} ${
                  matched.detectedKind === 'item' ? 'Items' : 'Augments'
                }.`
          );
        }
      } else {
        autoMissCountRef.current += 1;
        if (autoMissCountRef.current >= 2) {
          setAutoDetectedOptions([]);
          lastAutoKeyRef.current = '';
        }
      }
      return;
    }

    // Manual scan path (Alt+S or button click)
    setShopHits(matched.shopHits);
    if (matched.options.length > 0) {
      setAdvisorOptions(matched.options);
      setScanNotice(
        lang === 'vi'
          ? `Quét xong (${res.durationMs}ms): nhận diện ${matched.options.length} ${
              matched.detectedKind === 'item' ? 'Trang bị / Tạo Tác' : 'Lõi Nâng Cấp'
            }${matched.shopHits.length > 0 ? ` & ${matched.shopHits.length} thẻ Shop` : ''}.`
          : `Scanned (${res.durationMs}ms): detected ${matched.options.length} ${
              matched.detectedKind === 'item' ? 'Items' : 'Augments'
            }.`
      );
    } else if (matched.shopHits.length > 0) {
      setScanNotice(
        lang === 'vi'
          ? `Quét Shop xong (${res.durationMs}ms): tìm thấy ${matched.shopHits.length} tướng trên cửa hàng.`
          : `Shop scanned (${res.durationMs}ms): found ${matched.shopHits.length} champions.`
      );
    } else {
      setScanNotice(
        lang === 'vi'
          ? `Đã quét (${res.durationMs}ms) nhưng chưa thấy tên Lõi/Đồ rõ trên màn hình — hãy mở bảng chọn Lõi/Tạo Tác hoặc gõ nhanh 2–3 chữ bên dưới.`
          : `Scanned (${res.durationMs}ms) — no Augment/Item screen detected. Open selection or type below.`
      );
    }
  };

  // Keep latest callback ref for Electron IPC listener
  const applyScanRef = useRef(applyScanResult);
  applyScanRef.current = applyScanResult;

  useEffect(() => {
    return bridge.onScreenScanResult((res) => {
      if (res.source !== 'auto') {
        setTab('advisor');
      }
      applyScanRef.current(res);
    });
  }, []);

  // Re-score manual/auto options automatically whenever user changes pinned comp!
  useEffect(() => {
    const rescoreList = (prev: AdvisorOption[]): AdvisorOption[] => {
      if (prev.length === 0) return prev;
      const rescored = prev.map((opt) => ({
        ...evaluateAdvisorOption({
          kind: opt.kind,
          item: opt.kind === 'item' ? itemMap.get(opt.id) : undefined,
          augment: opt.kind === 'augment' ? augments.find((a) => a.id === opt.id) : undefined,
          pinnedComp,
          comps,
          champions,
          traits,
          lang
        }),
        slotPosition: opt.slotPosition
      }));
      markBestPick(rescored);
      return rescored;
    };
    setAdvisorOptions(rescoreList);
    setAutoDetectedOptions(rescoreList);
  }, [pinnedComp, comps, champions, traits, augments, itemMap, lang]);

  const handleManualScanClick = async () => {
    setScanning(true);
    setScanNotice(lang === 'vi' ? 'Đang quét màn hình game (Windows OCR)...' : 'Scanning screen (Windows OCR)...');
    const res = await bridge.scanScreenOcr();
    setScanning(false);
    applyScanResult(res);
  };

  // Manual quick-search dropdown suggestions (both Augments & Items/Artifacts/Radiants/Emblems)
  const manualSuggestions = useMemo(() => {
    const q = normalizeVi(manualQuery);
    if (q.length < 2) return [];
    const results: Array<{ kind: 'augment' | 'item'; id: string; label: string; sub: string; item?: TftItem; aug?: TftAugment }> = [];

    if (scanMode !== 'item') {
      for (const a of augments) {
        if (normalizeVi(a.nameVi).includes(q) || normalizeVi(a.name).includes(q)) {
          results.push({
            kind: 'augment',
            id: a.id,
            label: lang === 'vi' ? a.nameVi : a.name,
            sub: `Lõi • ${a.rarity.toUpperCase()}`,
            aug: a
          });
          if (results.length >= 6) break;
        }
      }
    }

    if (scanMode !== 'augment') {
      for (const it of items) {
        if (it.category === 'component') continue;
        if (normalizeVi(it.nameVi).includes(q) || normalizeVi(it.name).includes(q)) {
          results.push({
            kind: 'item',
            id: it.id,
            label: lang === 'vi' ? it.nameVi : it.name,
            sub: `${it.category.toUpperCase()}${it.avgPlace ? ` • TB ${it.avgPlace.toFixed(2)}` : ''}`,
            item: it
          });
          if (results.length >= 10) break;
        }
      }
    }

    return results.slice(0, 8);
  }, [manualQuery, scanMode, augments, items, lang]);

  const handleAddManualOption = (entry: (typeof manualSuggestions)[number]) => {
    const opt = evaluateAdvisorOption({
      kind: entry.kind,
      item: entry.item,
      augment: entry.aug,
      pinnedComp,
      comps,
      champions,
      traits,
      lang
    });
    setAdvisorOptions((prev) => {
      if (prev.some((x) => x.id === opt.id)) return prev;
      const next = [...prev.slice(-3), opt];
      markBestPick(next);
      return next;
    });
    setManualQuery('');
  };

  const handleRemoveAdvisorOption = (id: string) => {
    setAdvisorOptions((prev) => {
      const next = prev.filter((x) => x.id !== id);
      markBestPick(next);
      return next;
    });
  };

  const stageView = useMemo(() => {
    if (!pinnedComp) return null;
    return buildStageTransition(pinnedComp, champions, boardStage, lang);
  }, [pinnedComp, champions, boardStage, lang]);

  // Pool tracker list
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
    mutateUnit(addChampId, (u) => ({ ...u, marked3Star: settings.mark3Star }));
    setAddChampId('');
  };

  // Switch away from pool tab if user disables poolTracker in Settings
  useEffect(() => {
    if (!settings.poolTracker && tab === 'pool') {
      setTab('comp');
    }
  }, [settings.poolTracker, tab]);

  const bgAlpha = Math.max(0.35, Math.min(1, settings.overlayOpacity));

  const autoPopupKey = useMemo(() => autoDetectedOptions.map((o) => o.id).join('|'), [autoDetectedOptions]);
  const showAutoPopup =
    settings.autoWatchScreen &&
    autoDetectedOptions.length > 0 &&
    tab !== 'advisor' &&
    autoPopupKey !== autoDismissedKey;

  const priorityShopHits = useMemo(
    () => shopHits.filter((h) => h.inPinnedComp || h.marked3Star),
    [shopHits]
  );

  const slotLabel = (slot?: 'left' | 'center' | 'right') => {
    if (!slot) return '';
    if (lang === 'vi') return slot === 'left' ? 'Trái' : slot === 'right' ? 'Phải' : 'Giữa';
    return slot === 'left' ? 'Left' : slot === 'right' ? 'Right' : 'Mid';
  };

  const overlayTabs: Array<{ id: 'comp' | 'advisor' | 'pool' | 'odds'; label: string; hidden?: boolean }> = [
    { id: 'comp', label: t(lang, 'overlayCompTab') },
    { id: 'advisor', label: lang === 'vi' ? 'Chọn Lõi/Đồ' : 'Advisor' },
    { id: 'pool', label: t(lang, 'overlayPoolTab'), hidden: !settings.poolTracker },
    { id: 'odds', label: t(lang, 'overlayOddsTab') }
  ];

  return (
    <div
      style={{ backgroundColor: `rgba(11, 13, 19, ${bgAlpha})` }}
      className="h-screen w-screen flex flex-col rounded-xl border border-slate-700/80 text-slate-100 overflow-hidden shadow-2xl select-none"
    >
      {/* Draggable Overlay Header */}
      <div className="app-drag px-3 py-2 bg-black/50 border-b border-slate-700/70 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow shadow-emerald-500/70 shrink-0" />
          <span className="text-xs font-extrabold tracking-tight text-white truncate">
            {pinnedComp
              ? lang === 'vi'
                ? pinnedComp.nameVi
                : pinnedComp.name
              : 'Tactician Overlay'}
          </span>
          <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-bold shrink-0">
            {detectedStage ? `${detectedStage} • ${patch}` : patch}
          </span>
        </div>

        <div className="app-no-drag flex items-center gap-1 shrink-0">
          <button
            onClick={() => bridge.updateSettings({ autoWatchScreen: !settings.autoWatchScreen })}
            title={
              lang === 'vi'
                ? 'Tự động phát hiện Lõi / Cổ Vật / Shop theo thời gian thực (không cần bấm Alt+S)'
                : 'Real-time Auto-Watch for Augments / Items / Shop'
            }
            className={`px-1.5 py-1 rounded text-[10px] font-bold flex items-center gap-1 border transition-all ${
              settings.autoWatchScreen
                ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                : 'bg-slate-800/80 border-slate-700 text-slate-400 hover:text-white'
            }`}
          >
            {settings.autoWatchScreen ? (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            ) : (
              <EyeOff className="w-3 h-3" />
            )}
            AUTO
          </button>
          <button
            onClick={() => {
              setTab('advisor');
              void handleManualScanClick();
            }}
            title={`${lang === 'vi' ? 'Quét ngay bằng tay' : 'Manual Scan'} (${settings.hotkeyScanScreen})`}
            className="px-1.5 py-1 rounded text-[10px] font-bold flex items-center gap-1 bg-rose-500/25 hover:bg-rose-500 text-rose-200 hover:text-white border border-rose-500/40 transition-all"
          >
            <ScanSearch className="w-3 h-3" />
            OCR
          </button>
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
                    ? `CẢNH BÁO 3★: Đối thủ giữ ${al.count} ${al.champ.name} — chặn thẻ ngay!`
                    : `3★ ALERT: Opponent holds ${al.count} ${al.champ.name}!`}
                </span>
              )}
              {al.type === 'self' && (
                <span>
                  {lang === 'vi'
                    ? `SẮP 3★: Bạn có ${al.count}/9 ${al.champ.name} (thiếu ${9 - al.count})!`
                    : `NEAR 3★: You have ${al.count}/9 ${al.champ.name}!`}
                </span>
              )}
              {al.type === 'blocked' && (
                <span className="text-amber-300">
                  {lang === 'vi'
                    ? `HẾT BỂ 3★: ${al.champ.name} chỉ còn ${al.count} con trong bể!`
                    : `CONTESTED: Only ${al.count} ${al.champ.name} left in pool!`}
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Overlay Tabs */}
      <div className="px-2 pt-2 pb-1.5 flex items-center gap-1 border-b border-slate-800">
        {overlayTabs
          .filter((tb) => !tb.hidden)
          .map((tb) => (
            <button
              key={tb.id}
              onClick={() => setTab(tb.id)}
              className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold transition-all whitespace-nowrap px-1 ${
                tab === tb.id
                  ? 'bg-rose-500 text-white shadow-sm shadow-rose-500/40'
                  : 'bg-slate-900/70 text-slate-400 hover:text-white'
              }`}
            >
              {tb.label}
            </button>
          ))}
      </div>

      {/* MetaTFT-Style Live Auto-Detected Augment / Anvil Popup (pops up automatically on ANY tab!) */}
      {showAutoPopup && (
        <div className="px-2.5 py-2 bg-gradient-to-b from-emerald-950/90 to-slate-950/95 border-b border-emerald-400/60 space-y-1.5 shadow-lg">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-extrabold text-emerald-300 flex items-center gap-1 uppercase tracking-wide">
              <Zap className="w-3 h-3 text-amber-300 fill-amber-300" />
              {lang === 'vi' ? 'Tự động phát hiện Lõi / Đồ' : 'Auto-Detected Augments / Items'}
              {lastAutoMs > 0 && <span className="text-slate-400 font-normal">({lastAutoMs}ms)</span>}
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setTab('advisor')}
                className="px-1.5 py-0.5 rounded bg-emerald-500/25 hover:bg-emerald-500/40 text-emerald-200 text-[9px] font-bold"
              >
                {lang === 'vi' ? 'Chi tiết' : 'Details'}
              </button>
              <button
                onClick={() => setAutoDismissedKey(autoPopupKey)}
                className="p-0.5 rounded text-slate-400 hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>

          <div className="space-y-1">
            {autoDetectedOptions.map((opt) => (
              <div
                key={`auto-${opt.kind}-${opt.id}`}
                className={`px-2 py-1.5 rounded-lg border flex items-center justify-between gap-2 ${
                  opt.isRecommendedPick
                    ? 'bg-emerald-500/15 border-emerald-400/80'
                    : 'bg-black/45 border-slate-800'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  {opt.slotPosition && (
                    <span className="px-1 py-0.5 rounded bg-slate-800 text-[8px] font-bold text-slate-300 shrink-0">
                      {slotLabel(opt.slotPosition)}
                    </span>
                  )}
                  {settings.artifactRadiantRankings && (
                    <span
                      className={`w-5 h-5 rounded flex items-center justify-center font-black text-[10px] shrink-0 ${TIER_STYLES[opt.tier]}`}
                    >
                      {opt.tier}
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="text-[11px] font-extrabold text-white truncate">
                        {lang === 'vi' ? opt.nameVi : opt.name}
                      </span>
                      {opt.isRecommendedPick && (
                        <span className="px-1 py-0.2 rounded bg-emerald-400 text-slate-950 text-[8px] font-black shrink-0">
                          ★ CHỌN
                        </span>
                      )}
                    </div>
                    <div className="text-[9px] text-slate-300 truncate">
                      {lang === 'vi' ? 'Hợp bài:' : 'Fit:'}{' '}
                      <strong className="text-sky-300">{opt.pinnedSynergyScore}%</strong>
                      {opt.bestComps[0] && (
                        <span className="text-slate-400">
                          {' '}
                          • {lang === 'vi' ? opt.bestComps[0].comp.nameVi : opt.bestComps[0].comp.name}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {opt.bestComps[0] && (
                  <button
                    onClick={() => onPinComp(opt.bestComps[0].comp)}
                    title={lang === 'vi' ? 'Ghim đội hình hợp nhất' : 'Pin best comp'}
                    className="px-1.5 py-1 rounded bg-slate-900 hover:bg-rose-500/30 border border-slate-700 text-[9px] font-bold text-amber-300 shrink-0 flex items-center gap-0.5"
                  >
                    <Pin className="w-2.5 h-2.5" />
                    {opt.bestComps[0].score}%
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Overlay Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {tab === 'comp' && (
          <>
            {pinnedComp && stageView ? (
              <>
                {/* Stage Switcher (Early -> Mid -> Late) + Flip Mirror Button */}
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1 flex-1">
                    {(
                      [
                        ['early', lang === 'vi' ? 'Đầu (4-5)' : 'Early'],
                        ['mid', lang === 'vi' ? 'Giữa (6-7)' : 'Mid'],
                        ['late', lang === 'vi' ? 'Cuối trận' : 'Final']
                      ] as const
                    ).map(([st, label]) => (
                      <button
                        key={st}
                        onClick={() => setBoardStage(st)}
                        className={`flex-1 py-1 rounded-lg text-[10px] font-bold transition-all border ${
                          boardStage === st
                            ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                            : 'bg-black/35 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => setMirrored((m) => !m)}
                    title={lang === 'vi' ? 'Đảo gương bàn cờ Trái ↔ Phải' : 'Flip board Left ↔ Right'}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 border shrink-0 transition-all ${
                      mirrored
                        ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                        : 'bg-black/35 border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    <FlipHorizontal2 className="w-3 h-3" />
                    {lang === 'vi' ? 'Đảo gương' : 'Flip'}
                  </button>
                </div>

                <div className="flex flex-col items-center bg-black/30 rounded-xl p-2 border border-slate-800 space-y-1.5">
                  <HexBoard
                    units={stageView.units}
                    champions={champions}
                    items={items}
                    compact
                    mirrored={mirrored}
                  />
                  <div className="w-full text-[10px] text-slate-300 bg-black/40 rounded-lg px-2 py-1 border border-slate-800/80 flex items-center justify-between gap-2">
                    <span className="leading-snug">{stageView.tip}</span>
                    {mirrored && (
                      <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 text-[9px] font-bold shrink-0">
                        ⇄ FLIP
                      </span>
                    )}
                  </div>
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
                <p>{lang === 'vi' ? 'Chưa có đội hình nào được ghim.' : 'No team comp pinned yet.'}</p>
              </div>
            )}
          </>
        )}

        {/* BRAND-NEW: In-Game Augment / Artifact / Item / Shop Advisor Tab */}
        {tab === 'advisor' && (
          <div className="space-y-2.5">
            {/* Scan Controls */}
            <div className="bg-black/45 border border-rose-500/35 rounded-xl p-2.5 space-y-2">
              {/* Auto-Watch Live Status Banner */}
              <div
                className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 text-[10px] ${
                  settings.autoWatchScreen
                    ? 'bg-emerald-950/40 border-emerald-500/45 text-emerald-200'
                    : 'bg-slate-900/80 border-slate-800 text-slate-400'
                }`}
              >
                <span className="flex items-center gap-1.5 font-semibold leading-snug">
                  {settings.autoWatchScreen ? (
                    <Eye className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  )}
                  {settings.autoWatchScreen
                    ? lang === 'vi'
                      ? `Tự động theo dõi đang BẬT${lastAutoMs ? ` (${lastAutoMs}ms)` : ''} — tự hiện khi Lõi/Đồ xuất hiện!`
                      : `Auto-Watch ON${lastAutoMs ? ` (${lastAutoMs}ms)` : ''} — pops up automatically!`
                    : lang === 'vi'
                    ? 'Tự động theo dõi đang TẮT (chỉ quét khi bấm Alt+S)'
                    : 'Auto-Watch OFF (manual Alt+S only)'}
                </span>
                <button
                  onClick={() => bridge.updateSettings({ autoWatchScreen: !settings.autoWatchScreen })}
                  className={`px-2 py-0.5 rounded font-bold shrink-0 ${
                    settings.autoWatchScreen
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                  }`}
                >
                  {settings.autoWatchScreen ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="flex items-center justify-between gap-1.5">
                <button
                  onClick={handleManualScanClick}
                  disabled={scanning}
                  className="flex-1 py-2 px-3 rounded-lg bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-600 hover:to-amber-600 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow disabled:opacity-50"
                >
                  <ScanSearch className={`w-4 h-4 ${scanning ? 'animate-spin' : ''}`} />
                  {scanning
                    ? lang === 'vi'
                      ? 'Đang quét...'
                      : 'Scanning...'
                    : lang === 'vi'
                    ? `Quét màn hình (${settings.hotkeyScanScreen})`
                    : `Scan Screen (${settings.hotkeyScanScreen})`}
                </button>
                {advisorOptions.length > 0 && (
                  <button
                    onClick={() => {
                      setAdvisorOptions([]);
                      setShopHits([]);
                      setScanNotice('');
                    }}
                    className="px-2 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 font-bold"
                  >
                    Xóa
                  </button>
                )}
              </div>

              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    ['auto', lang === 'vi' ? 'Tự động' : 'Auto'],
                    ['augment', lang === 'vi' ? '3 Lõi' : 'Augments'],
                    ['item', lang === 'vi' ? 'Đồ/Cổ Vật' : 'Items'],
                    ['shop', lang === 'vi' ? 'Shop 5 thẻ' : 'Shop']
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    onClick={() => setScanMode(m)}
                    className={`py-1 rounded text-[10px] font-bold ${
                      scanMode === m
                        ? 'bg-rose-500/25 border border-rose-500/60 text-rose-200'
                        : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Manual Quick Search Input */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  value={manualQuery}
                  onChange={(e) => setManualQuery(e.target.value)}
                  placeholder={
                    lang === 'vi'
                      ? 'Gõ nhanh tên Lõi / Tạo Tác / Ấn để so sánh...'
                      : 'Type Augment / Artifact / Item name to compare...'
                  }
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-8 pr-2.5 py-1.5 text-[11px] text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
                />
                {manualSuggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-slate-950 border border-slate-700 rounded-lg shadow-2xl z-30 max-h-44 overflow-y-auto divide-y divide-slate-800">
                    {manualSuggestions.map((s) => (
                      <button
                        key={`${s.kind}-${s.id}`}
                        onClick={() => handleAddManualOption(s)}
                        className="w-full px-2.5 py-1.5 text-left hover:bg-rose-500/20 flex items-center justify-between gap-2"
                      >
                        <span className="text-[11px] font-semibold text-white truncate">{s.label}</span>
                        <span className="text-[9px] text-amber-300 shrink-0">{s.sub}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {scanNotice && <div className="text-[10px] text-sky-300 leading-snug">{scanNotice}</div>}
            </div>

            {/* Detected Shop 5 Cards Strip */}
            {settings.shopCardHint && shopHits.length > 0 && (
              <div className="bg-black/45 border border-emerald-500/35 rounded-xl p-2.5 space-y-1.5">
                <div className="text-[10px] font-bold text-emerald-300 uppercase">
                  {lang === 'vi' ? 'Thẻ Shop vừa quét:' : 'Detected Shop Cards:'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {shopHits.map((hit, idx) => (
                    <div
                      key={`${hit.champion.id}-${idx}`}
                      className={`px-2 py-1 rounded-lg border flex items-center gap-1.5 text-[10px] font-bold ${
                        hit.inPinnedComp || hit.marked3Star
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 animate-pulse'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      <ChampionAvatar champion={hit.champion} size="xs" />
                      <div>
                        <div>{hit.champion.name}</div>
                        {(hit.inPinnedComp || hit.marked3Star) && (
                          <div className="text-[9px] text-amber-300">
                            {hit.marked3Star ? '★ MUA 3★!' : '✓ ĐÚNG BÀI!'}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Side-by-side Evaluated Options (Augments / Artifacts / Radiants / Emblems) */}
            {advisorOptions.length > 0 ? (
              <div className="space-y-2.5">
                {advisorOptions.map((opt) => (
                  <div
                    key={`${opt.kind}-${opt.id}`}
                    className={`rounded-xl p-2.5 border space-y-2 transition-all ${
                      opt.isRecommendedPick
                        ? 'bg-emerald-950/35 border-emerald-400 shadow-md shadow-emerald-500/15'
                        : 'bg-black/45 border-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {settings.artifactRadiantRankings && (
                          <span
                            className={`w-6 h-6 rounded-md flex items-center justify-center font-black text-xs shrink-0 ${TIER_STYLES[opt.tier]}`}
                          >
                            {opt.tier}
                          </span>
                        )}
                        {opt.icon && (
                          <img
                            src={opt.icon}
                            alt={opt.nameVi}
                            className="w-7 h-7 rounded border border-slate-700 object-cover shrink-0"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).style.display = 'none';
                            }}
                          />
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {opt.slotPosition && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[9px] font-bold">
                                {slotLabel(opt.slotPosition)}
                              </span>
                            )}
                            <span className="text-xs font-extrabold text-white truncate">
                              {lang === 'vi' ? opt.nameVi : opt.name}
                            </span>
                            {opt.isRecommendedPick && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 text-[9px] font-black">
                                ★ {lang === 'vi' ? 'NÊN CHỌN' : 'BEST PICK'}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                            {opt.avgPlace && (
                              <span>
                                TB <strong className="text-amber-300">{opt.avgPlace.toFixed(2)}</strong>
                              </span>
                            )}
                            {opt.top4Rate && (
                              <span>
                                Top4 <strong className="text-emerald-400">{opt.top4Rate.toFixed(1)}%</strong>
                              </span>
                            )}
                            <span>
                              {lang === 'vi' ? 'Hợp bài ghim:' : 'Comp fit:'}{' '}
                              <strong className="text-sky-300">{opt.pinnedSynergyScore}%</strong>
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => handleRemoveAdvisorOption(opt.id)}
                        className="p-0.5 text-slate-500 hover:text-white shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-[10px] text-emerald-200/90 bg-black/35 rounded px-2 py-1 border border-slate-800/80">
                      {opt.pinnedReason}
                    </div>

                    {/* Best Comps for this Augment / Item (1-click pivot!) */}
                    {settings.smartArtifactMatcher && opt.bestComps.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-[9px] font-bold uppercase text-amber-400">
                          {lang === 'vi' ? 'Hợp nhất với đội hình (bấm để ghim):' : 'Best Matching Comps:'}
                        </div>
                        <div className="space-y-1">
                          {opt.bestComps.slice(0, 2).map((mc) => (
                            <button
                              key={mc.comp.id}
                              onClick={() => onPinComp(mc.comp)}
                              className="w-full px-2 py-1 rounded-lg bg-slate-900/90 hover:bg-rose-500/20 border border-slate-800 hover:border-rose-500/50 flex items-center justify-between gap-2 text-left transition-all"
                            >
                              <div className="min-w-0">
                                <div className="text-[10px] font-bold text-slate-100 truncate">
                                  [{mc.comp.tier}] {lang === 'vi' ? mc.comp.nameVi : mc.comp.name}
                                  {mc.holderName ? ` → ${mc.holderName}` : ''}
                                </div>
                                <div className="text-[9px] text-slate-400 truncate">{mc.reason}</div>
                              </div>
                              <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-amber-300 shrink-0">
                                <Pin className="w-2.5 h-2.5" />
                                {mc.score}%
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 px-3 text-[11px] text-slate-400 bg-black/30 rounded-xl border border-slate-800 space-y-1.5">
                <p className="font-bold text-slate-200">
                  {lang === 'vi'
                    ? 'Tư vấn chọn Lõi, Tạo Tác, Ánh Sáng & Shop ngay trong trận'
                    : 'In-Game Augment, Artifact, Item & Shop Advisor'}
                </p>
                <p>
                  {lang === 'vi'
                    ? `Khi game hiện bảng chọn 3 Lõi hoặc 4 Tạo Tác, bấm phím tắt ${settings.hotkeyScanScreen} (hoặc nút Quét màn hình ở trên) — app sẽ tự đọc tên, xếp bậc S/A/B, chấm lựa chọn ngon nhất và gợi ý đội hình hợp nhất!`
                    : `Press ${settings.hotkeyScanScreen} when Augment or Armory selection appears to auto-rank S/A/B and see matching comps!`}
                </p>
              </div>
            )}
          </div>
        )}

        {tab === 'pool' && settings.poolTracker && (
          <div className="space-y-2.5">
            {/* Auto-Watch Pool Telemetry Info */}
            <div className="bg-emerald-950/35 border border-emerald-500/35 rounded-xl px-2.5 py-2 text-[10px] text-emerald-200/90 leading-snug space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-emerald-300 flex items-center gap-1">
                  <Zap className="w-3 h-3 text-amber-300" />
                  {settings.autoWatchScreen
                    ? lang === 'vi'
                      ? 'Tự cập nhật Lv & tự đếm thẻ bạn mua từ Shop'
                      : 'Auto-Level & Auto Shop-Buy counter ON'
                    : lang === 'vi'
                    ? 'Bật AUTO (góc trên) để tự nhận Lv & mua Shop'
                    : 'Enable AUTO above for Auto-Level & Shop-Buy'}
                </span>
                <button
                  onClick={() => {
                    const resetMap: Record<string, TrackedUnitState> = {};
                    for (const [id, st] of Object.entries(trackedUnits)) {
                      resetMap[id] = { ...st, owned: 0, opponents: 0, opponentNear3Star: false };
                    }
                    onUpdateTracked(resetMap, playerLevel);
                  }}
                  title={lang === 'vi' ? 'Đặt lại tất cả số bản sao về 0 cho ván mới' : 'Reset all copy counts to 0'}
                  className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-rose-500/30 border border-slate-700 text-[9px] font-bold text-slate-200 flex items-center gap-1 shrink-0"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  Reset 0
                </button>
              </div>
              <div className="text-[9.5px] text-slate-300">
                {lang === 'vi'
                  ? 'Bấm ngôi sao ★ để bật Chiêu Mộ 3★ (báo vàng + âm thanh khi Shop ra). Nút +2★ (+3) / 3★ (=9) giúp đánh dấu 1 chạm.'
                  : 'Click ★ to enable 3★ Recruitment (shop alert + gold calc). Use +2★ (+3) / 3★ (=9) for 1-click scouting.'}
              </div>
              {autoBuyToast && (
                <div className="text-[10px] font-bold text-amber-300 pt-0.5">{autoBuyToast}</div>
              )}
            </div>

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
                              <Star className={`w-3.5 h-3.5 ${state.marked3Star ? 'fill-amber-300' : ''}`} />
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

                    <div className="flex items-center gap-2 shrink-0 text-[10px]">
                      <div className="flex flex-col items-center">
                        <span className="text-slate-400 text-[9px]">
                          {t(lang, 'yourCopies')}
                          {settings.autoWatchScreen && <span className="text-emerald-400 ml-0.5">⚡</span>}
                        </span>
                        <div className="flex items-center gap-0.5 mt-0.5">
                          <button
                            onClick={() =>
                              mutateUnit(champ.id, (u) => ({ ...u, owned: Math.max(0, u.owned - 1) }))
                            }
                            className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 flex items-center justify-center"
                          >
                            <Minus className="w-2.5 h-2.5" />
                          </button>
                          <button
                            onClick={() =>
                              mutateUnit(champ.id, (u) => ({ ...u, owned: Math.min(9, u.owned + 1) }))
                            }
                            onContextMenu={(e) => {
                              e.preventDefault();
                              mutateUnit(champ.id, (u) => ({ ...u, owned: Math.max(0, u.owned - 1) }));
                            }}
                            title={lang === 'vi' ? 'Chuột trái +1 • Chuột phải -1' : 'Left +1 • Right -1'}
                            className="min-w-[20px] h-4 px-1 rounded bg-emerald-500/15 hover:bg-emerald-500/30 font-extrabold text-emerald-300 text-center"
                          >
                            {state.owned}
                          </button>
                          <button
                            onClick={() =>
                              mutateUnit(champ.id, (u) => ({ ...u, owned: Math.min(9, u.owned + 3) }))
                            }
                            title={lang === 'vi' ? 'Cộng nhanh 1 con 2★ (+3 bản sao)' : 'Quick add 2★ (+3)'}
                            className="px-1 h-4 rounded bg-slate-800 hover:bg-emerald-600 text-[8.5px] font-bold text-amber-300 hover:text-white"
                          >
                            +2★
                          </button>
                          <button
                            onClick={() =>
                              mutateUnit(champ.id, (u) => ({ ...u, owned: u.owned >= 9 ? 0 : 9, marked3Star: true }))
                            }
                            title={lang === 'vi' ? 'Đặt nhanh đã lên 3★ (9/9)' : 'Toggle 3★ completed (9/9)'}
                            className={`px-1 h-4 rounded text-[8.5px] font-black ${
                              state.owned >= 9
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-slate-800 hover:bg-amber-500 text-amber-300 hover:text-slate-950'
                            }`}
                          >
                            3★
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-col items-center">
                        <span className="text-slate-400 text-[9px]">{t(lang, 'opponentCopies')}</span>
                        <div className="flex items-center gap-0.5 mt-0.5">
                          <button
                            onClick={() =>
                              mutateUnit(champ.id, (u) => ({ ...u, opponents: Math.max(0, u.opponents - 1) }))
                            }
                            className="w-4 h-4 rounded bg-slate-800 hover:bg-slate-700 flex items-center justify-center"
                          >
                            <Minus className="w-2.5 h-2.5" />
                          </button>
                          <button
                            onClick={() =>
                              mutateUnit(champ.id, (u) => ({
                                ...u,
                                opponents: Math.min(odds.poolSize, u.opponents + 1)
                              }))
                            }
                            onContextMenu={(e) => {
                              e.preventDefault();
                              mutateUnit(champ.id, (u) => ({ ...u, opponents: Math.max(0, u.opponents - 1) }));
                            }}
                            title={lang === 'vi' ? 'Chuột trái +1 • Chuột phải -1' : 'Left +1 • Right -1'}
                            className="min-w-[20px] h-4 px-1 rounded bg-rose-500/15 hover:bg-rose-500/30 font-extrabold text-rose-300 text-center"
                          >
                            {state.opponents}
                          </button>
                          <button
                            onClick={() =>
                              mutateUnit(champ.id, (u) => ({
                                ...u,
                                opponents: Math.min(odds.poolSize, u.opponents + 3)
                              }))
                            }
                            title={lang === 'vi' ? 'Đối thủ có 2★ (+3 bản sao nhanh)' : 'Opponent has 2★ (+3)'}
                            className="px-1 h-4 rounded bg-slate-800 hover:bg-rose-600 text-[8.5px] font-bold text-amber-300 hover:text-white"
                          >
                            +2★
                          </button>
                          <button
                            onClick={() =>
                              mutateUnit(champ.id, (u) => ({
                                ...u,
                                opponents: u.opponents >= 9 ? 0 : Math.min(odds.poolSize, 9)
                              }))
                            }
                            title={lang === 'vi' ? 'Đối thủ đã lên 3★ (9 bản sao)' : 'Opponent hit 3★ (9 copies)'}
                            className={`px-1 h-4 rounded text-[8.5px] font-black ${
                              state.opponents >= 9
                                ? 'bg-rose-500 text-white'
                                : 'bg-slate-800 hover:bg-rose-600 text-rose-300 hover:text-white'
                            }`}
                          >
                            3★
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 3-Star Recruitment Plan Strip for Marked 3★ Targets */}
                  {state.marked3Star && (
                    <div
                      className={`mt-1.5 px-2 py-1 rounded-lg border text-[9.5px] flex items-center justify-between gap-1.5 ${
                        odds.is3StarCompleted
                          ? 'bg-amber-400/20 border-amber-400/70 text-amber-200 font-bold'
                          : !odds.canStill3Star
                          ? 'bg-rose-500/20 border-rose-500/60 text-rose-200 font-bold'
                          : 'bg-amber-950/35 border-amber-500/30 text-amber-200'
                      }`}
                    >
                      {odds.is3StarCompleted ? (
                        <span>✨ {lang === 'vi' ? 'ĐÃ DÁT VÀNG 3★ (9/9)!' : '3★ COMPLETED (9/9)!'}</span>
                      ) : !odds.canStill3Star ? (
                        <span>
                          🚫{' '}
                          {lang === 'vi'
                            ? `KHÔNG ĐỦ BỂ 3★ (chỉ còn ${odds.copiesLeft} con) — đổi bài / lên cấp!`
                            : `CANNOT 3★ (only ${odds.copiesLeft} left) — pivot/level!`}
                        </span>
                      ) : (
                        <>
                          <span>
                            ★{' '}
                            {lang === 'vi'
                              ? `Chiêu mộ 3★: ${state.owned}/9 (thiếu ${odds.copiesNeededFor3Star})`
                              : `3★ Hunt: ${state.owned}/9 (need ${odds.copiesNeededFor3Star})`}
                          </span>
                          <span className="text-sky-300 font-bold shrink-0">
                            {Number.isFinite(odds.expectedGoldTo3Star)
                              ? `~${Math.round(odds.expectedGoldTo3Star)}🟡`
                              : '—'}{' '}
                            • Lv {odds.bestRollLevel}
                          </span>
                        </>
                      )}
                    </div>
                  )}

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
              <div className="grid grid-cols-6 gap-1 text-center">
                {([1, 2, 3, 4, 5, 7] as const).map((cost) => (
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

      {/* Live Auto Shop Hint Strip when Auto-Watch spots Pinned/3-Star Units on ANY tab */}
      {settings.shopCardHint && priorityShopHits.length > 0 && tab !== 'advisor' && (
        <div className="px-2.5 py-1.5 bg-gradient-to-r from-amber-950/85 to-emerald-950/85 border-t border-amber-400/60 flex items-center gap-1.5 overflow-x-auto">
          <span className="text-[9px] font-black text-amber-300 uppercase shrink-0">
            {priorityShopHits.some((h) => h.marked3Star)
              ? lang === 'vi'
                ? '★ CHIÊU MỘ 3★:'
                : '★ 3★ IN SHOP:'
              : lang === 'vi'
              ? 'MUA SHOP:'
              : 'SHOP:'}
          </span>
          {priorityShopHits.map((hit, idx) => {
            const curOwned = trackedUnits[hit.champion.id]?.owned ?? 0;
            const need = Math.max(0, 9 - curOwned);
            return (
              <span
                key={`live-shop-${hit.champion.id}-${idx}`}
                className={`px-1.5 py-0.5 rounded border text-[10px] font-extrabold shrink-0 ${
                  hit.marked3Star
                    ? 'bg-amber-400/25 border-amber-300 text-amber-200 animate-pulse'
                    : 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                }`}
              >
                {hit.marked3Star ? `★ ${hit.champion.name} (${curOwned}/9${need > 0 ? `, -${need}` : ''})` : `✓ ${hit.champion.name}`}
              </span>
            );
          })}
        </div>
      )}

      {/* Footer Hotkey Hint */}
      <div className="px-3 py-1.5 bg-black/50 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-500">
        <span>Overlay: {settings.hotkeyToggleOverlay}</span>
        <span>{settings.autoWatchScreen ? 'Auto-Watch: ON' : `OCR: ${settings.hotkeyScanScreen}`}</span>
        <span>Lock: {settings.hotkeyToggleLock}</span>
      </div>
    </div>
  );
};
