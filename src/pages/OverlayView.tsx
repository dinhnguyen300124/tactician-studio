import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  FlipHorizontal2,
  Grid2x2,
  Lightbulb,
  Lock,
  Minus,
  Pin,
  RotateCcw,
  ScanSearch,
  Search,
  Star,
  Swords,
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
import { calculateRollOdds, COST_COLORS, POOL_SIZE_BY_COST, TIER_STYLES } from '../data/tftRules';
import { t } from '../i18n/translations';
import { bridge } from '../lib/bridge';
import type { ScreenScanResult } from '../lib/bridge';
import type {
  AppSettings,
  BoardUnit,
  CompDeepDetails,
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

type DockTab = 'early' | 'board' | 'items' | 'units' | 'traits' | 'advisor' | 'pool';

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
    // Ignore audio context restriction
  }
}

function applyRealPositions(
  unitIds: string[],
  baseUnits: BoardUnit[],
  positioning: CompDeepDetails['positioning'] | undefined,
  champMap: Map<string, TftChampion>
): BoardUnit[] {
  const baseById = new Map(baseUnits.map((u) => [u.championId, u]));
  const taken = new Set<string>();
  const frontCols = [3, 2, 4, 1, 5, 0, 6];
  const backCols = [0, 1, 6, 5, 2, 4, 3];

  const findFree = (isFront: boolean): { row: number; col: number } => {
    const rows = isFront ? [0, 1, 2, 3] : [3, 2, 1, 0];
    const cols = isFront ? frontCols : backCols;
    for (const r of rows) {
      for (const c of cols) {
        if (!taken.has(`${r}-${c}`)) return { row: r, col: c };
      }
    }
    return { row: 0, col: 0 };
  };

  const out: BoardUnit[] = [];
  for (const cid of unitIds) {
    const existing = baseById.get(cid);
    const ch = champMap.get(cid);
    const realPos = positioning?.[cid];
    let row: number;
    let col: number;
    if (realPos && !taken.has(`${realPos.row}-${realPos.col}`)) {
      row = realPos.row;
      col = realPos.col;
    } else if (existing && !taken.has(`${existing.row}-${existing.col}`)) {
      row = existing.row;
      col = existing.col;
    } else {
      const isFront = Boolean(ch && (ch.stats.range <= 1 || ch.role === 'Tank' || ch.role === 'Fighter'));
      const f = findFree(isFront);
      row = f.row;
      col = f.col;
    }
    taken.add(`${row}-${col}`);
    out.push({
      championId: cid,
      row,
      col,
      stars: existing?.stars || 2,
      items: existing?.items || [],
      isCarry: existing?.isCarry
    });
  }
  return out;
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

  // MetaTFT Collapsible Dock State (starts compact at Top-Left!)
  const [expanded, setExpanded] = useState<boolean>(false);
  const [tab, setTab] = useState<DockTab>('early');
  const [levelSubTab, setLevelSubTab] = useState<'early' | 7 | 8 | 9 | 10>('early');
  const [previewBoardUnits, setPreviewBoardUnits] = useState<{ label: string; units: BoardUnit[] } | null>(null);
  const [boardStage, setBoardStage] = useState<BoardStage>('late');
  const [mirrored, setMirrored] = useState<boolean>(false);
  const [checkedOwnedIds, setCheckedOwnedIds] = useState<Set<string>>(new Set());
  const [addChampId, setAddChampId] = useState<string>('');

  // Deep MetaTFT comp_details (Cấp 4-10, real hex positioning, counters, pro tips!)
  const [compDetails, setCompDetails] = useState<CompDeepDetails | null>(null);
  const [loadingDetails, setLoadingDetails] = useState<boolean>(false);

  // Advisor & Auto-Watch OCR state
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

  const prevAlertKeysRef = useRef<Set<string>>(new Set());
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
  const traitMap = useMemo(() => new Map(traits.map((tr) => [tr.id, tr])), [traits]);
  const compByCluster = useMemo(() => {
    const m = new Map<string, TeamComp>();
    for (const c of comps) {
      if (c.clusterCode) m.set(c.clusterCode, c);
    }
    return m;
  }, [comps]);

  // Fetch MetaTFT live deep details (Lv 4-10, real positioning, counters, pro tips) whenever pinnedComp changes!
  useEffect(() => {
    let active = true;
    setPreviewBoardUnits(null);
    if (!pinnedComp?.clusterCode || !pinnedComp?.clusterId) {
      setCompDetails(null);
      return;
    }
    setLoadingDetails(true);
    void bridge.getCompDetails(pinnedComp.clusterCode, pinnedComp.clusterId).then((res) => {
      if (!active) return;
      setCompDetails(res);
      setLoadingDetails(false);
    });
    return () => {
      active = false;
    };
  }, [pinnedComp?.clusterCode, pinnedComp?.clusterId]);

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

  // Sync owned checkboxes automatically with trackedUnits owned > 0
  const isUnitChecked = (champId: string): boolean =>
    checkedOwnedIds.has(champId) || (trackedUnits[champId]?.owned ?? 0) > 0;

  const toggleUnitChecked = (champId: string) => {
    setCheckedOwnedIds((prev) => {
      const next = new Set(prev);
      if (next.has(champId)) next.delete(champId);
      else next.add(champId);
      return next;
    });
  };

  // Real-positioned final comp units (upgraded with MetaTFT's actual cell_1..28 statistics!)
  const realPositionedUnits = useMemo(() => {
    if (!pinnedComp) return [];
    if (!compDetails?.positioning || Object.keys(compDetails.positioning).length === 0) {
      return pinnedComp.units;
    }
    return applyRealPositions(
      pinnedComp.units.map((u) => u.championId),
      pinnedComp.units,
      compDetails.positioning,
      champMap
    );
  }, [pinnedComp, compDetails, champMap]);

  const stageView = useMemo(() => {
    if (!pinnedComp) return null;
    if (boardStage === 'late') {
      return {
        stage: 'late' as const,
        levelLabel: 'Final',
        units: realPositionedUnits,
        tip:
          compDetails?.positioning && Object.keys(compDetails.positioning).length > 0
            ? lang === 'vi'
              ? 'Vị trí xếp bài chuẩn thống kê thực tế MetaTFT (hỗ trợ Đảo gương Trái ↔ Phải).'
              : 'Live MetaTFT statistical positioning (supports Left ↔ Right mirror flip).'
            : lang === 'vi'
            ? `Đội hình hoàn chỉnh (${pinnedComp.playstyle}).`
            : `Full final board (${pinnedComp.playstyle}).`
      };
    }
    const fallback = buildStageTransition(pinnedComp, champions, boardStage, lang);
    // Prefer real MetaTFT early_options Lv 5 (early) or Lv 6/7 (mid) when available!
    const targetLv = boardStage === 'early' ? 5 : 6;
    const realEarly = compDetails?.earlyOptions?.[targetLv]?.[0];
    if (realEarly && realEarly.units.length > 0) {
      return {
        stage: boardStage,
        levelLabel: `Lv ${targetLv}`,
        units: applyRealPositions(realEarly.units, pinnedComp.units, compDetails?.positioning, champMap),
        tip:
          lang === 'vi'
            ? `MetaTFT Cấp ${targetLv}: Tỉ lệ thắng vòng đấu ${realEarly.winRate}% (${realEarly.count.toLocaleString()} trận).`
            : `MetaTFT Lv ${targetLv}: ${realEarly.winRate}% round winrate (${realEarly.count.toLocaleString()} games).`
      };
    }
    return fallback;
  }, [pinnedComp, champions, boardStage, lang, realPositionedUnits, compDetails, champMap]);

  // Apply OCR scan result from Auto-Watch background monitor OR manual Alt+S scan
  const applyScanResult = (res: ScreenScanResult, forcedMode?: 'auto' | 'augment' | 'item' | 'shop') => {
    const isAuto = res.source === 'auto';
    const useMode = isAuto ? 'auto' : forcedMode || scanMode;

    if (!res.ok) {
      if (!isAuto) {
        setScanNotice(
          lang === 'vi'
            ? `Không quét được (${res.error || 'OCR'}). Gõ tên bên dưới để so sánh nhanh.`
            : `Scan failed (${res.error || 'OCR'}). Type below to compare.`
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

      if (matched.shopHits.length > 0) {
        shopMissCountRef.current = 0;
        setShopHits(matched.shopHits);

        const currSlots = new Map<number, string>();
        for (const h of matched.shopHits) {
          currSlots.set(h.slotIndex, h.champion.id);
        }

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
              ? `⚡ Tự phát hiện (${res.durationMs}ms): ${matched.options.length} ${
                  matched.detectedKind === 'item' ? 'Trang bị' : 'Lõi Nâng Cấp'
                }.`
              : `⚡ Auto-detected (${res.durationMs}ms): ${matched.options.length} options.`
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

    // Manual scan path (Alt+S)
    setExpanded(true);
    setTab('advisor');
    setShopHits(matched.shopHits);
    if (matched.options.length > 0) {
      setAdvisorOptions(matched.options);
      setScanNotice(
        lang === 'vi'
          ? `Quét xong (${res.durationMs}ms): ${matched.options.length} ${
              matched.detectedKind === 'item' ? 'Trang bị / Tạo Tác' : 'Lõi Nâng Cấp'
            }.`
          : `Scanned (${res.durationMs}ms): ${matched.options.length} options.`
      );
    } else if (matched.shopHits.length > 0) {
      setScanNotice(
        lang === 'vi'
          ? `Quét Shop xong (${res.durationMs}ms): ${matched.shopHits.length} thẻ.`
          : `Shop scanned (${res.durationMs}ms): ${matched.shopHits.length} cards.`
      );
    } else {
      setScanNotice(
        lang === 'vi'
          ? `Đã quét (${res.durationMs}ms) — chưa thấy bảng chọn Lõi/Đồ trên màn hình.`
          : `Scanned (${res.durationMs}ms) — no Augment/Armory screen detected.`
      );
    }
  };

  const applyScanRef = useRef(applyScanResult);
  applyScanRef.current = applyScanResult;

  useEffect(() => {
    return bridge.onScreenScanResult((res) => {
      applyScanRef.current(res);
    });
  }, []);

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
    setExpanded(true);
    setTab('advisor');
    setScanning(true);
    setScanNotice(lang === 'vi' ? 'Đang quét màn hình (Windows OCR)...' : 'Scanning screen...');
    const res = await bridge.scanScreenOcr();
    setScanning(false);
    applyScanResult(res);
  };

  // Manual quick-search suggestions
  const manualSuggestions = useMemo(() => {
    const q = normalizeVi(manualQuery);
    if (q.length < 2) return [];
    const results: Array<{ kind: 'augment' | 'item'; id: string; label: string; sub: string; item?: TftItem; aug?: TftAugment }> = [];
    if (scanMode !== 'item') {
      for (const a of augments) {
        if (normalizeVi(a.nameVi).includes(q) || normalizeVi(a.name).includes(q)) {
          results.push({ kind: 'augment', id: a.id, label: lang === 'vi' ? a.nameVi : a.name, sub: `Lõi • ${a.rarity.toUpperCase()}`, aug: a });
          if (results.length >= 6) break;
        }
      }
    }
    if (scanMode !== 'augment') {
      for (const it of items) {
        if (it.category === 'component') continue;
        if (normalizeVi(it.nameVi).includes(q) || normalizeVi(it.name).includes(q)) {
          results.push({ kind: 'item', id: it.id, label: lang === 'vi' ? it.nameVi : it.name, sub: it.category.toUpperCase(), item: it });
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

  // Pool tracker list
  const trackedList = useMemo(() => {
    const ids = new Set<string>(Object.keys(trackedUnits));
    if (pinnedComp) {
      for (const u of pinnedComp.units) ids.add(u.championId);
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
    onUpdateTracked({ ...trackedUnits, [champId]: updater(existing) }, playerLevel);
  };

  const autoPopupKey = useMemo(() => autoDetectedOptions.map((o) => o.id).join('|'), [autoDetectedOptions]);
  const showAutoPopup =
    settings.autoWatchScreen &&
    autoDetectedOptions.length > 0 &&
    !(expanded && tab === 'advisor') &&
    autoPopupKey !== autoDismissedKey;

  const priorityShopHits = useMemo(
    () => shopHits.filter((h) => h.inPinnedComp || h.marked3Star),
    [shopHits]
  );

  // Dynamically resize Top-Left Electron window smoothly based on collapsed/expanded/auto-popup state!
  useEffect(() => {
    const baseW = 472;
    let targetH = 102; // Sleek collapsed MetaTFT champion bar!
    if (expanded) {
      targetH = 560;
    } else {
      if (showAutoPopup) targetH += 215;
      if (activeAlerts.length > 0) targetH += 30;
      if (settings.shopCardHint && priorityShopHits.length > 0) targetH += 34;
    }
    void bridge.setOverlaySize(baseW, targetH);
  }, [expanded, showAutoPopup, activeAlerts.length, priorityShopHits.length, settings.shopCardHint]);

  const slotLabel = (slot?: 'left' | 'center' | 'right') => {
    if (!slot) return '';
    if (lang === 'vi') return slot === 'left' ? 'Trái' : slot === 'right' ? 'Phải' : 'Giữa';
    return slot === 'left' ? 'Left' : slot === 'right' ? 'Right' : 'Mid';
  };

  const sortedStripUnits = useMemo(() => {
    if (!pinnedComp) return [];
    return [...pinnedComp.units].sort(
      (a, b) =>
        Number(b.stars === 3) - Number(a.stars === 3) ||
        Number(Boolean(b.isCarry)) - Number(Boolean(a.isCarry)) ||
        (champMap.get(b.championId)?.cost || 1) - (champMap.get(a.championId)?.cost || 1)
    );
  }, [pinnedComp, champMap]);

  const bgAlpha = Math.max(0.45, Math.min(0.98, settings.overlayOpacity));

  const tabs: Array<{ id: DockTab; label: string }> = [
    { id: 'early', label: lang === 'vi' ? 'Đầu Trận' : 'Early/Lv' },
    { id: 'board', label: lang === 'vi' ? 'Xếp Bài' : 'Board' },
    { id: 'items', label: lang === 'vi' ? 'Trang Bị' : 'Items' },
    { id: 'units', label: lang === 'vi' ? 'Tướng' : 'Units' },
    { id: 'traits', label: lang === 'vi' ? 'Khắc Chế' : 'Tips' },
    { id: 'advisor', label: lang === 'vi' ? 'Lõi/Đồ' : 'OCR' },
    { id: 'pool', label: lang === 'vi' ? '3★ & Bể' : '3★ Pool' }
  ];

  // Fallback early rows if comp_details hasn't loaded or comp is custom
  const earlyLevelsData = useMemo(() => {
    if (compDetails && Object.keys(compDetails.earlyOptions).length > 0) {
      return ([4, 5, 6, 7] as const)
        .filter((lv) => (compDetails.earlyOptions[lv]?.length || 0) > 0)
        .map((lv) => ({ level: lv, best: compDetails.earlyOptions[lv][0], alts: compDetails.earlyOptions[lv].slice(1, 3) }));
    }
    if (!pinnedComp) return [];
    const e = buildStageTransition(pinnedComp, champions, 'early', lang);
    const m = buildStageTransition(pinnedComp, champions, 'mid', lang);
    return [
      { level: 5 as const, best: { level: 5, units: e.units.map((u) => u.championId), winRate: 56.0, avgPlace: pinnedComp.avgPlace, count: 0 }, alts: [] },
      { level: 6 as const, best: { level: 6, units: m.units.map((u) => u.championId), winRate: 61.5, avgPlace: pinnedComp.avgPlace, count: 0 }, alts: [] }
    ];
  }, [compDetails, pinnedComp, champions, lang]);

  return (
    <div
      style={{ backgroundColor: `rgba(17, 20, 29, ${bgAlpha})` }}
      className="h-screen w-screen flex flex-col rounded-lg border border-slate-700/80 text-slate-100 overflow-hidden shadow-2xl select-none"
    >
      {/* Slim Draggable Top Header (24px) */}
      <div className="app-drag h-6 px-2 bg-black/55 border-b border-slate-800/90 flex items-center justify-between gap-1.5 shrink-0">
        <div className="app-no-drag flex items-center gap-1.5 min-w-0 flex-1">
          <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
          <select
            value={pinnedComp?.id || ''}
            onChange={(e) => {
              const next = comps.find((c) => c.id === e.target.value);
              if (next) onPinComp(next);
            }}
            className="bg-transparent text-[11px] font-extrabold text-white truncate max-w-[205px] focus:outline-none cursor-pointer"
          >
            {comps.slice(0, 40).map((c) => (
              <option key={c.id} value={c.id} className="bg-slate-900 text-slate-100">
                [{c.tier}] {lang === 'vi' ? c.nameVi : c.name} ({c.avgPlace.toFixed(2)})
              </option>
            ))}
          </select>
          <span className="px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 text-[9px] font-bold shrink-0">
            {detectedStage ? `${detectedStage} • ${patch}` : patch}
          </span>
        </div>

        <div className="app-no-drag flex items-center gap-1 shrink-0">
          <button
            onClick={() => bridge.updateSettings({ autoWatchScreen: !settings.autoWatchScreen })}
            title={lang === 'vi' ? 'Tự phát hiện Lõi / Đồ / Shop / Lv' : 'Real-Time Auto-Watch'}
            className={`px-1 py-0.5 rounded text-[9px] font-bold flex items-center gap-1 border ${
              settings.autoWatchScreen
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                : 'bg-slate-800 border-slate-700 text-slate-400'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${settings.autoWatchScreen ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
            AUTO
          </button>
          <button
            onClick={() => bridge.toggleItemDock()}
            title={lang === 'vi' ? 'Ẩn/hiện Bảng ghép đồ nhanh (góc dưới trái)' : 'Toggle Bottom-Left Item Cheat Sheet'}
            className="p-0.5 rounded bg-slate-800/80 hover:bg-amber-500/25 text-amber-300 border border-slate-700"
          >
            <Grid2x2 className="w-3 h-3" />
          </button>
          <button
            onClick={() => void handleManualScanClick()}
            title={`Quét OCR (${settings.hotkeyScanScreen})`}
            className="p-0.5 rounded bg-rose-500/25 hover:bg-rose-500 text-rose-200 hover:text-white border border-rose-500/40"
          >
            <ScanSearch className="w-3 h-3" />
          </button>
          <button
            onClick={() => bridge.setOverlayClickThrough(!settings.overlayClickThrough)}
            title={`Khóa xuyên chuột (${settings.hotkeyToggleLock})`}
            className={`p-0.5 rounded border ${
              settings.overlayClickThrough
                ? 'bg-amber-500/25 border-amber-400/60 text-amber-300'
                : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
            }`}
          >
            {settings.overlayClickThrough ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
          </button>
          <button
            onClick={() => bridge.toggleOverlay(false)}
            className="p-0.5 rounded hover:bg-rose-500/30 text-slate-400 hover:text-white"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* MetaTFT Signature Horizontal Champion Strip (74px — ALWAYS visible, click portrait to check ✓ owned!) */}
      <div className="px-2 py-1.5 bg-[#151823]/95 border-b border-slate-800 flex items-center justify-between gap-1 shrink-0">
        <div className="flex items-start gap-1 overflow-x-auto no-scrollbar flex-1">
          {sortedStripUnits.slice(0, 9).map((u, idx) => {
            const ch = champMap.get(u.championId);
            if (!ch) return null;
            const checked = isUnitChecked(u.championId);
            const uItems = u.items
              .map((iid) => itemMap.get(iid))
              .filter((x): x is TftItem => Boolean(x))
              .slice(0, 3);
            const costStyle = COST_COLORS[ch.cost] || COST_COLORS[1];

            return (
              <button
                key={`${u.championId}-${idx}`}
                onClick={() => toggleUnitChecked(u.championId)}
                title={`${ch.name} (${ch.cost}🟡) — ${lang === 'vi' ? 'Bấm để đánh dấu đã mua' : 'Click to mark owned'}`}
                className={`flex flex-col items-center w-[44px] shrink-0 group transition-opacity ${
                  checked ? 'opacity-55' : 'opacity-100'
                }`}
              >
                {/* 3★ Gold Stars Indicator */}
                <div className="h-2.5 flex items-center justify-center text-[8px] leading-none text-amber-300 font-black">
                  {u.stars === 3 ? '★★★' : u.isCarry ? '★★' : ''}
                </div>

                {/* Portrait + BIS Items + Owned Checkmark */}
                <div className="relative">
                  <div className={`w-10 h-10 rounded-md overflow-hidden border-2 ${costStyle.border} bg-slate-900`}>
                    {ch.icon ? (
                      <img src={ch.icon} alt={ch.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[10px] font-bold">
                        {ch.name.slice(0, 2)}
                      </div>
                    )}
                  </div>
                  {checked && (
                    <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-sky-500 text-white flex items-center justify-center shadow">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  )}
                  {uItems.length > 0 && (
                    <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 flex items-center gap-[1px]">
                      {uItems.map((it, iIdx) => (
                        <ItemMiniIcon key={`${it.id}-${iIdx}`} item={it} size="xs" />
                      ))}
                    </div>
                  )}
                </div>

                <span className="text-[9px] text-slate-300 truncate w-full text-center mt-1 leading-tight">
                  {ch.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* Expand / Collapse Chevron (EXACT MetaTFT UX!) */}
        <div className="flex flex-col items-center gap-1 pl-1 border-l border-slate-800 shrink-0">
          <button
            onClick={() => setMirrored((m) => !m)}
            title={lang === 'vi' ? 'Đảo gương bàn cờ Trái ↔ Phải' : 'Mirror flip board'}
            className={`p-1 rounded border ${
              mirrored
                ? 'bg-sky-500/25 border-sky-400 text-sky-300'
                : 'bg-slate-800/80 border-slate-700 text-slate-400 hover:text-white'
            }`}
          >
            <FlipHorizontal2 className="w-3 h-3" />
          </button>
          <button
            onClick={() => setExpanded((v) => !v)}
            title={expanded ? 'Thu gọn Overlay' : 'Mở rộng Đầu Trận / Xếp Bài / Trang Bị / Lõi'}
            className="p-1 rounded bg-slate-800 hover:bg-rose-500 text-slate-200 hover:text-white border border-slate-700 transition-colors"
          >
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Live 3-Star Alerts Strip */}
      {activeAlerts.length > 0 && (
        <div className="px-2.5 py-1 bg-rose-600/30 border-b border-rose-500/60 flex items-center gap-1.5 text-[10px] font-bold text-rose-100 shrink-0">
          <AlertTriangle className="w-3 h-3 text-amber-300 shrink-0" />
          <span className="truncate">
            {activeAlerts[0].type === 'opponent'
              ? `CẢNH BÁO 3★: Đối thủ giữ ${activeAlerts[0].count} ${activeAlerts[0].champ.name}!`
              : activeAlerts[0].type === 'self'
              ? `SẮP 3★: ${activeAlerts[0].champ.name} ${activeAlerts[0].count}/9!`
              : `HẾT BỂ 3★: ${activeAlerts[0].champ.name} chỉ còn ${activeAlerts[0].count} con!`}
          </span>
        </div>
      )}

      {/* MetaTFT-Style Auto-Detected Augment / Anvil Popup (pops open automatically even when collapsed!) */}
      {showAutoPopup && (
        <div className="px-2.5 py-2 bg-gradient-to-b from-emerald-950/95 to-slate-950/95 border-b border-emerald-400/60 space-y-1.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-extrabold text-emerald-300 flex items-center gap-1 uppercase">
              <Zap className="w-3 h-3 text-amber-300 fill-amber-300" />
              {lang === 'vi' ? 'Tự phát hiện Lõi / Đồ' : 'Auto-Detected'}
              {lastAutoMs > 0 && <span className="text-slate-400 font-normal">({lastAutoMs}ms)</span>}
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  setExpanded(true);
                  setTab('advisor');
                }}
                className="px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-200 text-[9px] font-bold"
              >
                {lang === 'vi' ? 'Chi tiết' : 'Details'}
              </button>
              <button
                onClick={() => setAutoDismissedKey(autoPopupKey)}
                className="p-0.5 text-slate-400 hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>

          <div className="space-y-1">
            {autoDetectedOptions.map((opt) => (
              <div
                key={`auto-${opt.kind}-${opt.id}`}
                className={`px-2 py-1 rounded-lg border flex items-center justify-between gap-2 ${
                  opt.isRecommendedPick
                    ? 'bg-emerald-500/15 border-emerald-400/80'
                    : 'bg-black/45 border-slate-800'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  {opt.slotPosition && (
                    <span className="px-1 py-0.2 rounded bg-slate-800 text-[8px] font-bold text-slate-300 shrink-0">
                      {slotLabel(opt.slotPosition)}
                    </span>
                  )}
                  <span className={`w-5 h-5 rounded flex items-center justify-center font-black text-[10px] shrink-0 ${TIER_STYLES[opt.tier]}`}>
                    {opt.tier}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="text-[11px] font-extrabold text-white truncate">
                        {lang === 'vi' ? opt.nameVi : opt.name}
                      </span>
                      {opt.isRecommendedPick && (
                        <span className="px-1 rounded bg-emerald-400 text-slate-950 text-[8px] font-black shrink-0">
                          ★ CHỌN
                        </span>
                      )}
                    </div>
                    <div className="text-[9px] text-slate-300 truncate">
                      Hợp bài: <strong className="text-sky-300">{opt.pinnedSynergyScore}%</strong>
                      {opt.bestComps[0] && (
                        <span className="text-slate-400"> • {opt.bestComps[0].comp.nameVi}</span>
                      )}
                    </div>
                  </div>
                </div>
                {opt.bestComps[0] && (
                  <button
                    onClick={() => onPinComp(opt.bestComps[0].comp)}
                    className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-rose-500/30 border border-slate-700 text-[9px] font-bold text-amber-300 shrink-0 flex items-center gap-0.5"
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

      {/* EXPANDED METATFT PANEL (Only shown when user clicks ⏷ Expand!) */}
      {expanded && (
        <>
          {/* Clean Horizontal MetaTFT Navigation Tabs */}
          <div className="px-2 pt-1.5 pb-1 bg-[#12151f] border-b border-slate-800 flex items-center gap-1 shrink-0">
            {tabs.map((tb) => (
              <button
                key={tb.id}
                onClick={() => setTab(tb.id)}
                className={`flex-1 py-1 rounded text-[10px] font-bold transition-all whitespace-nowrap ${
                  tab === tb.id
                    ? 'bg-rose-500/25 text-white border border-rose-500/60'
                    : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                {tb.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
            {/* TAB 1: ĐẦU TRẬN & CẤP 7/8/9/10 (EXACT METATFT LEVEL-BY-LEVEL VIEW!) */}
            {tab === 'early' && (
              <div className="space-y-2.5">
                {/* Level Distribution Sub-Tabs: Đầu Trận | Cấp 7 (29.0%) | Cấp 8 (40.2%) | Cấp 9 (15.3%) | Cấp 10 (1.2%) */}
                <div className="grid grid-cols-5 gap-1 bg-black/40 p-1 rounded-lg border border-slate-800">
                  <button
                    onClick={() => {
                      setLevelSubTab('early');
                      setPreviewBoardUnits(null);
                    }}
                    className={`py-1 px-1 rounded text-[10px] font-bold flex flex-col items-center justify-center ${
                      levelSubTab === 'early'
                        ? 'bg-amber-500/20 text-amber-200 border border-amber-400/50'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <span>{lang === 'vi' ? 'Đầu Trận' : 'Early'}</span>
                    <span className="text-[8px] text-slate-400">Lv 4–7</span>
                  </button>
                  {([7, 8, 9, 10] as const).map((lv) => {
                    const fl = compDetails?.finalLevels.find((x) => x.level === lv);
                    return (
                      <button
                        key={lv}
                        onClick={() => {
                          setLevelSubTab(lv);
                          setPreviewBoardUnits(null);
                        }}
                        className={`py-1 px-1 rounded text-[10px] font-bold flex flex-col items-center justify-center ${
                          levelSubTab === lv
                            ? 'bg-amber-500/20 text-amber-200 border border-amber-400/50'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <span>Cấp {lv}</span>
                        <span className="text-[8.5px] text-slate-400">
                          {fl ? `${fl.pickPct}%` : '—'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {loadingDetails && (
                  <div className="text-center py-3 text-[11px] text-sky-300 animate-pulse">
                    {lang === 'vi' ? 'Đang tải dữ liệu Cấp 4–10 & vị trí thực tế từ MetaTFT...' : 'Loading live MetaTFT Lv 4–10 data...'}
                  </div>
                )}

                {/* Inline Mini Hex Preview when user clicks ⊞ on any Cấp 4/5/6/7/8/9/10 row */}
                {previewBoardUnits && (
                  <div className="bg-black/55 border border-sky-500/50 rounded-xl p-2 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-sky-300">{previewBoardUnits.label}</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setMirrored((m) => !m)}
                          className="px-1.5 py-0.5 rounded bg-slate-800 text-sky-300 font-bold text-[9px]"
                        >
                          ⇄ {mirrored ? 'Đã đảo' : 'Đảo gương'}
                        </button>
                        <button onClick={() => setPreviewBoardUnits(null)} className="text-slate-400 hover:text-white">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="flex justify-center">
                      <HexBoard
                        units={previewBoardUnits.units}
                        champions={champions}
                        items={items}
                        compact
                        mirrored={mirrored}
                      />
                    </div>
                  </div>
                )}

                {levelSubTab === 'early' ? (
                  <div className="space-y-2">
                    {earlyLevelsData.map(({ level, best }) => (
                      <div
                        key={level}
                        className="bg-black/40 border border-slate-800 hover:border-slate-700 rounded-xl p-2 flex items-center justify-between gap-2"
                      >
                        <div className="text-[11px] font-extrabold text-slate-300 w-10 shrink-0">
                          Cấp {level}
                        </div>

                        <div className="flex flex-wrap items-center gap-1 flex-1 min-w-0">
                          {best.units.map((cid, i) => {
                            const ch = champMap.get(cid);
                            if (!ch) return null;
                            const owned = isUnitChecked(cid);
                            const cStyle = COST_COLORS[ch.cost] || COST_COLORS[1];
                            return (
                              <button
                                key={`${cid}-${i}`}
                                onClick={() => toggleUnitChecked(cid)}
                                className={`flex flex-col items-center w-9 ${owned ? 'opacity-55' : ''}`}
                              >
                                <div className={`relative w-8 h-8 rounded border ${cStyle.border} overflow-hidden bg-slate-900`}>
                                  {ch.icon && <img src={ch.icon} alt={ch.name} className="w-full h-full object-cover" />}
                                  {owned && (
                                    <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-sky-500 text-white flex items-center justify-center">
                                      <Check className="w-2 h-2 stroke-[3]" />
                                    </span>
                                  )}
                                </div>
                                <span className="text-[8.5px] text-slate-400 truncate w-full text-center mt-0.5">
                                  {ch.name}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="text-right shrink-0 flex flex-col items-end gap-1">
                          <button
                            onClick={() =>
                              setPreviewBoardUnits({
                                label: `Vị trí Cấp ${level} (${best.winRate}% thắng vòng)`,
                                units: applyRealPositions(best.units, pinnedComp?.units || [], compDetails?.positioning, champMap)
                              })
                            }
                            title="Xem vị trí xếp bài cho cấp này"
                            className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-sky-500/30 text-sky-300 text-[9px] font-bold flex items-center gap-1"
                          >
                            <Grid2x2 className="w-2.5 h-2.5" />
                            Xếp
                          </button>
                          <div>
                            <div className="text-xs font-black text-emerald-300 leading-none">{best.winRate}%</div>
                            <div className="text-[8px] text-slate-400 mt-0.5">Thắng vòng</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {(compDetails?.levelOptions?.[levelSubTab] || []).length > 0 ? (
                      (compDetails?.levelOptions?.[levelSubTab] || []).map((opt, idx) => (
                        <div
                          key={idx}
                          className="bg-black/40 border border-slate-800 rounded-xl p-2 flex items-center justify-between gap-2"
                        >
                          <div className="flex flex-wrap items-center gap-1 flex-1 min-w-0">
                            {opt.units.map((cid, i) => {
                              const ch = champMap.get(cid);
                              if (!ch) return null;
                              const cStyle = COST_COLORS[ch.cost] || COST_COLORS[1];
                              return (
                                <div key={`${cid}-${i}`} className="flex flex-col items-center w-9">
                                  <div className={`w-8 h-8 rounded border ${cStyle.border} overflow-hidden bg-slate-900`}>
                                    {ch.icon && <img src={ch.icon} alt={ch.name} className="w-full h-full object-cover" />}
                                  </div>
                                  <span className="text-[8.5px] text-slate-400 truncate w-full text-center mt-0.5">
                                    {ch.name}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                          <div className="text-right shrink-0 flex flex-col items-end gap-1">
                            <button
                              onClick={() =>
                                setPreviewBoardUnits({
                                  label: `Biến thể Cấp ${levelSubTab} #${idx + 1} (TB ${opt.avgPlace})`,
                                  units: applyRealPositions(opt.units, pinnedComp?.units || [], compDetails?.positioning, champMap)
                                })
                              }
                              className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-sky-500/30 text-sky-300 text-[9px] font-bold"
                            >
                              Xếp bài
                            </button>
                            <div className="text-xs font-black text-amber-300">TB {opt.avgPlace.toFixed(2)}</div>
                            <div className="text-[8px] text-slate-500">{opt.count.toLocaleString()} trận</div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-6 text-xs text-slate-400">
                        {lang === 'vi' ? `Chưa có biến thể Cấp ${levelSubTab} cho bài này.` : `No Lv ${levelSubTab} data.`}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: XẾP BÀI (REAL METATFT HEX POSITIONING + MIRROR FLIP!) */}
            {tab === 'board' && stageView && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1 flex-1">
                    {(
                      [
                        ['early', 'Đầu (4-5)'],
                        ['mid', 'Giữa (6-7)'],
                        ['late', 'Cuối trận']
                      ] as const
                    ).map(([st, label]) => (
                      <button
                        key={st}
                        onClick={() => setBoardStage(st)}
                        className={`flex-1 py-1 rounded text-[10px] font-bold border ${
                          boardStage === st
                            ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                            : 'bg-black/40 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setMirrored((m) => !m)}
                    className={`px-2 py-1 rounded text-[10px] font-bold flex items-center gap-1 border ${
                      mirrored
                        ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                        : 'bg-black/40 border-slate-700 text-slate-300'
                    }`}
                  >
                    <FlipHorizontal2 className="w-3 h-3" />
                    Đảo gương
                  </button>
                </div>

                <div className="flex flex-col items-center bg-black/35 rounded-xl p-2.5 border border-slate-800 space-y-2">
                  <HexBoard
                    units={stageView.units}
                    champions={champions}
                    items={items}
                    compact
                    mirrored={mirrored}
                  />
                  <div className="w-full text-[10px] text-slate-300 bg-black/45 rounded-lg px-2.5 py-1.5 border border-slate-800 flex items-center justify-between gap-2">
                    <span>{stageView.tip}</span>
                    {mirrored && (
                      <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 text-[9px] font-bold shrink-0">
                        ⇄ FLIP
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: TRANG BỊ (REAL METATFT COMP ITEM PRIORITY & HOLDERS!) */}
            {tab === 'items' && (
              <div className="space-y-2">
                {(compDetails?.itemStats || []).length > 0 ? (
                  compDetails!.itemStats.map((ist) => {
                    const it = itemMap.get(ist.itemId);
                    if (!it) return null;
                    return (
                      <div
                        key={ist.itemId}
                        className="bg-black/40 border border-slate-800 rounded-xl p-2 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <ItemMiniIcon item={it} size="md" />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">
                              {lang === 'vi' ? it.nameVi : it.name}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              Hạng TB: <strong className="text-amber-300">{ist.avgPlace.toFixed(2)}</strong> • Chọn:{' '}
                              <strong className="text-sky-300">{ist.pickPct}%</strong>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {ist.topHolders.slice(0, 2).map((h) => {
                            const ch = champMap.get(h.championId);
                            if (!ch) return null;
                            return (
                              <div
                                key={h.championId}
                                title={`${ch.name}: TB ${h.avgPlace} (${h.delta > 0 ? '+' : ''}${h.delta})`}
                                className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-[9px]"
                              >
                                <ChampionAvatar champion={ch} size="xs" />
                                <span className={h.delta <= 0 ? 'text-emerald-300 font-bold' : 'text-rose-300'}>
                                  {h.delta > 0 ? `+${h.delta}` : h.delta}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-6 text-xs text-slate-400">
                    Đang tải dữ liệu ưu tiên trang bị MetaTFT...
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: TƯỚNG (1★ / 2★ / 3★ REAL AVG PLACEMENT!) */}
            {tab === 'units' && (
              <div className="space-y-1.5">
                {(compDetails?.unitStats || []).map((us) => {
                  const ch = champMap.get(us.championId);
                  if (!ch) return null;
                  const s2 = us.tiers.find((t) => t.tier === 2);
                  const s3 = us.tiers.find((t) => t.tier === 3);
                  return (
                    <div
                      key={us.championId}
                      className="bg-black/40 border border-slate-800 rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <ChampionAvatar champion={ch} size="xs" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{ch.name}</div>
                          <div className="text-[9.5px] text-slate-400">
                            Xuất hiện: <strong className="text-sky-300">{us.pickPct}%</strong> • TB{' '}
                            <strong className="text-amber-300">{us.avgPlace.toFixed(2)}</strong>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] shrink-0">
                        {s2 && (
                          <div className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-center">
                            <div className="text-[8px] text-slate-400">2★</div>
                            <div className="font-bold text-slate-200">{s2.avg.toFixed(2)}</div>
                          </div>
                        )}
                        {s3 && (
                          <div className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/45 text-center">
                            <div className="text-[8px] text-amber-300">3★ ({s3.pcnt}%)</div>
                            <div className="font-black text-amber-200">{s3.avg.toFixed(2)}</div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* TAB 5: KHẮC CHẾ + TỘC/HỆ + PRO TIPS (SET 19 UNLOCKS!) */}
            {tab === 'traits' && (
              <div className="space-y-3">
                {/* Pro Tips / Set 19 Unlocks */}
                {(compDetails?.proTips || []).length > 0 && (
                  <div className="bg-amber-950/30 border border-amber-500/40 rounded-xl p-2.5 space-y-1.5">
                    <div className="text-[10px] font-extrabold text-amber-300 flex items-center gap-1 uppercase">
                      <Lightbulb className="w-3.5 h-3.5" />
                      Pro Tips & Điều kiện mở khóa (Challenger)
                    </div>
                    {compDetails!.proTips.map((pt, i) => (
                      <div key={i} className="text-[10.5px] text-slate-200 leading-relaxed whitespace-pre-line bg-black/35 rounded-lg p-2 border border-slate-800">
                        <div className="text-[9px] font-bold text-sky-300 mb-0.5">
                          {pt.author} {pt.title ? `— ${pt.title}` : ''}
                        </div>
                        {pt.notes}
                      </div>
                    ))}
                  </div>
                )}

                {/* Trait Breakpoint Stats */}
                {(compDetails?.traitStats || []).length > 0 && (
                  <div className="bg-black/40 border border-slate-800 rounded-xl p-2.5 space-y-1.5">
                    <div className="text-[10px] font-extrabold text-slate-300 uppercase">Mốc Tộc/Hệ quan trọng</div>
                    <div className="space-y-1">
                      {compDetails!.traitStats.slice(0, 6).map((ts) => {
                        const tr = traitMap.get(ts.traitId);
                        return (
                          <div key={ts.traitId} className="flex items-center justify-between text-[10.5px] bg-slate-900/80 rounded px-2 py-1">
                            <span className="font-bold text-white truncate">{tr?.nameVi || tr?.name || ts.traitId}</span>
                            <div className="flex items-center gap-1.5">
                              {ts.levels.slice(0, 3).map((lv) => (
                                <span
                                  key={lv.level}
                                  className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                    lv.avgPlace <= 3.8
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : 'bg-slate-800 text-slate-300'
                                  }`}
                                >
                                  Mốc {lv.level}: {lv.avgPlace.toFixed(2)}
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Real MetaTFT Counters (Khắc chế) */}
                {(compDetails?.counters || []).length > 0 && (
                  <div className="bg-black/40 border border-slate-800 rounded-xl p-2.5 space-y-1.5">
                    <div className="text-[10px] font-extrabold text-rose-300 flex items-center gap-1 uppercase">
                      <Swords className="w-3.5 h-3.5" />
                      Khắc chế đội hình (Kèo đấu thực tế)
                    </div>
                    <div className="space-y-1">
                      {compDetails!.counters.slice(0, 6).map((ct) => {
                        const oppComp = compByCluster.get(ct.againstCluster);
                        if (!oppComp) return null;
                        const isHard = ct.placeChange > 0;
                        return (
                          <div
                            key={ct.againstCluster}
                            className="flex items-center justify-between text-[10.5px] bg-slate-900/80 rounded px-2 py-1"
                          >
                            <span className="text-slate-200 truncate">
                              [{oppComp.tier}] {oppComp.nameVi}
                            </span>
                            <span
                              className={`text-[10px] font-extrabold shrink-0 ${
                                isHard ? 'text-rose-400' : 'text-emerald-400'
                              }`}
                            >
                              {isHard ? `Bất lợi +${ct.placeChange}` : `Khắc chế ${ct.placeChange}`}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 6: LÕI / ĐỒ (REAL-TIME AUTO-WATCH + MANUAL OCR ADVISOR) */}
            {tab === 'advisor' && (
              <div className="space-y-2">
                <div className="bg-black/45 border border-rose-500/35 rounded-xl p-2 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span className="flex items-center gap-1.5 font-semibold text-emerald-300">
                      {settings.autoWatchScreen ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-slate-500" />}
                      {settings.autoWatchScreen
                        ? `Auto-Watch BẬT${lastAutoMs ? ` (${lastAutoMs}ms)` : ''} — tự nhảy khi hiện Lõi/Đồ`
                        : 'Auto-Watch TẮT'}
                    </span>
                    <button
                      onClick={handleManualScanClick}
                      disabled={scanning}
                      className="px-2.5 py-1 rounded bg-rose-500 hover:bg-rose-600 text-white font-bold text-[10px] flex items-center gap-1"
                    >
                      <ScanSearch className={`w-3 h-3 ${scanning ? 'animate-spin' : ''}`} />
                      Quét ({settings.hotkeyScanScreen})
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-1">
                    {(['auto', 'augment', 'item', 'shop'] as const).map((m) => (
                      <button
                        key={m}
                        onClick={() => setScanMode(m)}
                        className={`py-0.5 rounded text-[9.5px] font-bold ${
                          scanMode === m ? 'bg-rose-500/30 text-rose-200 border border-rose-500/50' : 'bg-slate-900 text-slate-400'
                        }`}
                      >
                        {m === 'auto' ? 'Tự động' : m === 'augment' ? '3 Lõi' : m === 'item' ? 'Đồ/Tạo Tác' : 'Shop'}
                      </button>
                    ))}
                  </div>

                  <div className="relative">
                    <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
                    <input
                      value={manualQuery}
                      onChange={(e) => setManualQuery(e.target.value)}
                      placeholder="Gõ nhanh tên Lõi / Tạo Tác / Ấn để so sánh..."
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-7 pr-2 py-1 text-[11px] text-white"
                    />
                    {manualSuggestions.length > 0 && (
                      <div className="absolute left-0 right-0 top-full mt-1 bg-slate-950 border border-slate-700 rounded-lg shadow-2xl z-30 max-h-40 overflow-y-auto divide-y divide-slate-800">
                        {manualSuggestions.map((s) => (
                          <button
                            key={`${s.kind}-${s.id}`}
                            onClick={() => handleAddManualOption(s)}
                            className="w-full px-2 py-1 text-left hover:bg-rose-500/20 flex items-center justify-between text-[10.5px]"
                          >
                            <span className="text-white truncate">{s.label}</span>
                            <span className="text-[9px] text-amber-300 shrink-0">{s.sub}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {scanNotice && <div className="text-[10px] text-sky-300">{scanNotice}</div>}
                </div>

                {advisorOptions.map((opt) => (
                  <div
                    key={`${opt.kind}-${opt.id}`}
                    className={`rounded-xl p-2 border space-y-1.5 ${
                      opt.isRecommendedPick ? 'bg-emerald-950/35 border-emerald-400' : 'bg-black/45 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`w-6 h-6 rounded flex items-center justify-center font-black text-xs shrink-0 ${TIER_STYLES[opt.tier]}`}>
                          {opt.tier}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1 flex-wrap">
                            {opt.slotPosition && (
                              <span className="px-1 rounded bg-slate-800 text-[8.5px] font-bold text-slate-300">
                                {slotLabel(opt.slotPosition)}
                              </span>
                            )}
                            <span className="text-xs font-extrabold text-white truncate">
                              {lang === 'vi' ? opt.nameVi : opt.name}
                            </span>
                            {opt.isRecommendedPick && (
                              <span className="px-1 rounded bg-emerald-400 text-slate-950 text-[8.5px] font-black">
                                ★ NÊN CHỌN
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Hợp bài ghim: <strong className="text-sky-300">{opt.pinnedSynergyScore}%</strong> • {opt.pinnedReason}
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => setAdvisorOptions((prev) => prev.filter((x) => x.id !== opt.id))}
                        className="text-slate-500 hover:text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {opt.bestComps.length > 0 && (
                      <div className="grid grid-cols-2 gap-1">
                        {opt.bestComps.slice(0, 2).map((mc) => (
                          <button
                            key={mc.comp.id}
                            onClick={() => onPinComp(mc.comp)}
                            className="px-2 py-1 rounded bg-slate-900 hover:bg-rose-500/20 border border-slate-800 text-left flex items-center justify-between gap-1 text-[9.5px]"
                          >
                            <span className="text-slate-200 truncate">[{mc.comp.tier}] {mc.comp.nameVi}</span>
                            <span className="text-amber-300 font-bold shrink-0">{mc.score}%</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* TAB 7: CHIÊU MỘ 3★ & THEO DÕI BỂ */}
            {tab === 'pool' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 bg-black/40 border border-slate-800 rounded-xl p-1.5">
                  <div className="flex items-center gap-1 text-xs">
                    <span className="text-slate-400 font-semibold">Lv</span>
                    <select
                      value={playerLevel}
                      onChange={(e) => onUpdateTracked(trackedUnits, Number(e.target.value))}
                      className="bg-slate-800 border border-slate-600 rounded px-1.5 py-0.5 text-xs font-bold text-amber-300"
                    >
                      {[3, 4, 5, 6, 7, 8, 9, 10].map((lv) => (
                        <option key={lv} value={lv}>{lv}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-1 flex-1 min-w-0">
                    <select
                      value={addChampId}
                      onChange={(e) => setAddChampId(e.target.value)}
                      className="flex-1 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[10.5px] text-slate-200 min-w-0"
                    >
                      <option value="">+ Thêm tướng...</option>
                      {champions.map((c) => (
                        <option key={c.id} value={c.id}>[{c.cost}🟡] {c.name}</option>
                      ))}
                    </select>
                    <button
                      onClick={() => {
                        if (!addChampId) return;
                        mutateUnit(addChampId, (u) => ({ ...u, marked3Star: true }));
                        setAddChampId('');
                      }}
                      disabled={!addChampId}
                      className="px-2 py-0.5 rounded bg-rose-500 text-white text-xs font-bold disabled:opacity-40"
                    >
                      +
                    </button>
                  </div>

                  <button
                    onClick={() => {
                      const resetMap: Record<string, TrackedUnitState> = {};
                      for (const [id, st] of Object.entries(trackedUnits)) {
                        resetMap[id] = { ...st, owned: 0, opponents: 0, opponentNear3Star: false };
                      }
                      onUpdateTracked(resetMap, playerLevel);
                    }}
                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-rose-500/30 border border-slate-700 text-[9px] font-bold text-slate-200 flex items-center gap-0.5"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    0
                  </button>
                </div>

                {autoBuyToast && (
                  <div className="px-2 py-1 rounded bg-emerald-500/20 border border-emerald-400/50 text-[10px] font-bold text-amber-200">
                    {autoBuyToast}
                  </div>
                )}

                {trackedList.map(({ champ, state }) => {
                  const odds = calculateRollOdds({
                    cost: champ.cost,
                    level: playerLevel,
                    owned: state.owned,
                    opponents: state.opponents
                  });
                  return (
                    <div
                      key={champ.id}
                      className={`rounded-xl p-2 border ${
                        state.marked3Star ? 'bg-amber-950/25 border-amber-500/45' : 'bg-black/40 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <ChampionAvatar champion={champ} size="xs" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1">
                              <span className="text-[11px] font-bold text-white truncate">{champ.name}</span>
                              <button
                                onClick={() => mutateUnit(champ.id, (u) => ({ ...u, marked3Star: !u.marked3Star }))}
                                className={state.marked3Star ? 'text-amber-300' : 'text-slate-600'}
                              >
                                <Star className={`w-3 h-3 ${state.marked3Star ? 'fill-amber-300' : ''}`} />
                              </button>
                            </div>
                            <div className="text-[9.5px] text-slate-400">
                              Bể: <strong className="text-emerald-400">{odds.copiesLeft}/{odds.poolSize}</strong> • Roll:{' '}
                              <strong className="text-sky-300">{odds.perShopAtLeastOne.toFixed(1)}%</strong>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 text-[9.5px] shrink-0">
                          <div className="flex items-center gap-0.5">
                            <span className="text-slate-400 mr-0.5">Bạn:</span>
                            <button
                              onClick={() => mutateUnit(champ.id, (u) => ({ ...u, owned: Math.max(0, u.owned - 1) }))}
                              className="w-4 h-4 rounded bg-slate-800 flex items-center justify-center"
                            >
                              <Minus className="w-2.5 h-2.5" />
                            </button>
                            <button
                              onClick={() => mutateUnit(champ.id, (u) => ({ ...u, owned: Math.min(9, u.owned + 1) }))}
                              onContextMenu={(e) => {
                                e.preventDefault();
                                mutateUnit(champ.id, (u) => ({ ...u, owned: Math.max(0, u.owned - 1) }));
                              }}
                              className="min-w-[18px] h-4 px-1 rounded bg-emerald-500/20 font-extrabold text-emerald-300"
                            >
                              {state.owned}
                            </button>
                            <button
                              onClick={() => mutateUnit(champ.id, (u) => ({ ...u, owned: Math.min(9, u.owned + 3) }))}
                              className="px-1 h-4 rounded bg-slate-800 hover:bg-emerald-600 text-[8px] font-bold text-amber-300"
                            >
                              +2★
                            </button>
                            <button
                              onClick={() => mutateUnit(champ.id, (u) => ({ ...u, owned: u.owned >= 9 ? 0 : 9, marked3Star: true }))}
                              className={`px-1 h-4 rounded text-[8px] font-black ${
                                state.owned >= 9 ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-amber-300'
                              }`}
                            >
                              3★
                            </button>
                          </div>

                          <div className="flex items-center gap-0.5">
                            <span className="text-slate-400 mr-0.5">Địch:</span>
                            <button
                              onClick={() => mutateUnit(champ.id, (u) => ({ ...u, opponents: Math.min(odds.poolSize, u.opponents + 1) }))}
                              onContextMenu={(e) => {
                                e.preventDefault();
                                mutateUnit(champ.id, (u) => ({ ...u, opponents: Math.max(0, u.opponents - 1) }));
                              }}
                              className="min-w-[18px] h-4 px-1 rounded bg-rose-500/20 font-extrabold text-rose-300"
                            >
                              {state.opponents}
                            </button>
                            <button
                              onClick={() => mutateUnit(champ.id, (u) => ({ ...u, opponents: Math.min(odds.poolSize, u.opponents + 3) }))}
                              className="px-1 h-4 rounded bg-slate-800 hover:bg-rose-600 text-[8px] font-bold text-amber-300"
                            >
                              +2★
                            </button>
                            <button
                              onClick={() => mutateUnit(champ.id, (u) => ({ ...u, opponents: u.opponents >= 9 ? 0 : Math.min(odds.poolSize, 9) }))}
                              className="px-1 h-4 rounded bg-slate-800 hover:bg-rose-600 text-[8px] font-black text-rose-300"
                            >
                              3★
                            </button>
                          </div>
                        </div>
                      </div>

                      {state.marked3Star && (
                        <div className="mt-1 px-2 py-0.5 rounded bg-black/45 text-[9px] flex items-center justify-between text-amber-200">
                          {odds.is3StarCompleted ? (
                            <span className="font-bold">✨ ĐÃ ĐẠT 3★ (9/9)!</span>
                          ) : !odds.canStill3Star ? (
                            <span className="text-rose-300 font-bold">🚫 HẾT BỂ 3★ (chỉ còn {odds.copiesLeft} con)</span>
                          ) : (
                            <>
                              <span>★ Chiêu mộ 3★: {state.owned}/9 (thiếu {odds.copiesNeededFor3Star})</span>
                              <span className="text-sky-300 font-bold">
                                {Number.isFinite(odds.expectedGoldTo3Star) ? `~${Math.round(odds.expectedGoldTo3Star)}🟡` : '—'} • Lv {odds.bestRollLevel}
                              </span>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* Live Auto Shop Hint Strip (shows even when collapsed whenever your Comp / 3★ unit hits Shop!) */}
      {settings.shopCardHint && priorityShopHits.length > 0 && (
        <div className="px-2.5 py-1 bg-gradient-to-r from-amber-950/90 to-emerald-950/90 border-t border-amber-400/60 flex items-center gap-1.5 overflow-x-auto shrink-0">
          <span className="text-[9px] font-black text-amber-300 uppercase shrink-0">
            {priorityShopHits.some((h) => h.marked3Star) ? '★ CHIÊU MỘ 3★:' : 'MUA SHOP:'}
          </span>
          {priorityShopHits.map((hit, idx) => {
            const curOwned = trackedUnits[hit.champion.id]?.owned ?? 0;
            return (
              <span
                key={`live-shop-${hit.champion.id}-${idx}`}
                className={`px-1.5 py-0.5 rounded border text-[9.5px] font-extrabold shrink-0 ${
                  hit.marked3Star
                    ? 'bg-amber-400/25 border-amber-300 text-amber-200 animate-pulse'
                    : 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                }`}
              >
                {hit.marked3Star ? `★ ${hit.champion.name} (${curOwned}/9)` : `✓ ${hit.champion.name}`}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
};
