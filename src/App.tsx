import React, { useEffect, useMemo, useState } from 'react';
import {
  CloudDownload,
  Compass,
  Gem,
  Hammer,
  History,
  Layers,
  LayoutGrid,
  Maximize2,
  Minus,
  Settings,
  Shield,
  Sparkles,
  Users,
  Video,
  Wifi,
  WifiOff,
  X
} from 'lucide-react';
import { BUILTIN_DATASET } from './data/fallbackDataset';
import { t } from './i18n/translations';
import { bridge } from './lib/bridge';
import { ArtifactMatcherPage } from './pages/ArtifactMatcherPage';
import { AugmentsPage } from './pages/AugmentsPage';
import { BuilderPage } from './pages/BuilderPage';
import { ChampionsPage } from './pages/ChampionsPage';
import { CompsPage } from './pages/CompsPage';
import { ItemDockView } from './pages/ItemDockView';
import { ItemsPage } from './pages/ItemsPage';
import { MatchHistoryPage } from './pages/MatchHistoryPage';
import { OverlayView } from './pages/OverlayView';
import { RecorderPage } from './pages/RecorderPage';
import { SettingsPage } from './pages/SettingsPage';
import { TraitsPage } from './pages/TraitsPage';
import type {
  AppSettings,
  LcuStatus,
  LiveDataState,
  TeamComp,
  TrackedUnitState,
  UpdateState
} from './types/tft';
import { DEFAULT_SETTINGS } from './types/tft';

type NavTab =
  | 'comps'
  | 'items'
  | 'champions'
  | 'traits'
  | 'augments'
  | 'builder'
  | 'artifact-matcher'
  | 'history'
  | 'recorder'
  | 'settings';

export const App: React.FC = () => {
  const isOverlayRoute =
    typeof window !== 'undefined' && window.location.hash.includes('/overlay');
  const isItemDockRoute =
    typeof window !== 'undefined' && window.location.hash.includes('/item-dock');
  const isHudRoute = isOverlayRoute || isItemDockRoute;

  const [activeTab, setActiveTab] = useState<NavTab>('comps');
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [dataset, setDataset] = useState<LiveDataState>(BUILTIN_DATASET);
  const [customComps, setCustomComps] = useState<TeamComp[]>([]);
  const [pinnedComp, setPinnedComp] = useState<TeamComp | null>(BUILTIN_DATASET.comps[0]);
  const [trackedUnits, setTrackedUnits] = useState<Record<string, TrackedUnitState>>({});
  const [playerLevel, setPlayerLevel] = useState<number>(7);
  const [overlayVisible, setOverlayVisible] = useState<boolean>(false);
  const [lcuStatus, setLcuStatus] = useState<LcuStatus>({ connected: false, autoAcceptCount: 0 });
  const [updateState, setUpdateState] = useState<UpdateState>({
    status: 'idle',
    currentVersion: '1.0.0',
    isPackaged: false,
    repo: ''
  });
  const [syncing, setSyncing] = useState<boolean>(false);
  const [builderSeed, setBuilderSeed] = useState<TeamComp | null>(null);

  // Smart Artifact Matcher state
  const [matcherItems, setMatcherItems] = useState<string[]>([]);
  const [matcherAugments, setMatcherAugments] = useState<string[]>([]);

  useEffect(() => {
    let mounted = true;
    const bootstrap = async () => {
      const [s, cComps, shared, lcu, ovVis, upd, cachedLive] = await Promise.all([
        bridge.getSettings(),
        bridge.getCustomComps(),
        bridge.getSharedState(),
        bridge.getLcuStatus(),
        bridge.isOverlayVisible(),
        bridge.getUpdateState(),
        bridge.getCachedLiveData()
      ]);
      if (!mounted) return;
      setSettings(s);
      setCustomComps(cComps);
      if (cachedLive) {
        applyLiveDataset(cachedLive, s.language);
      }
      if (shared.pinnedComp) {
        setPinnedComp(shared.pinnedComp);
      } else {
        setPinnedComp(BUILTIN_DATASET.comps[0]);
      }
      setTrackedUnits(shared.trackedUnits || {});
      setPlayerLevel(shared.playerLevel || 7);
      setLcuStatus(lcu);
      setOverlayVisible(ovVis);
      setUpdateState(upd);
      // Only main window triggers fresh live network sync on startup (broadcasts to Overlay & Item Dock automatically!)
      if (!isHudRoute) {
        void syncWithDDragon(s.language, s.metaRankTier);
      }
    };
    void bootstrap();

    const offSettings = bridge.onSettingsChanged((s) => setSettings(s));
    const offShared = bridge.onSharedStateChanged((st) => {
      setPinnedComp(st.pinnedComp);
      setTrackedUnits(st.trackedUnits || {});
      setPlayerLevel(st.playerLevel || 7);
    });
    const offLcu = bridge.onLcuStatusChanged((st) => setLcuStatus(st));
    const offNav = bridge.onNavigateTab((tab) => {
      setActiveTab(tab as NavTab);
    });
    const offOv = bridge.onOverlayVisibilityChanged((vis) => setOverlayVisible(vis));
    const offUpd = bridge.onUpdateStateChanged((st) => setUpdateState(st));
    const offData = bridge.onDatasetChanged((live) => applyLiveDataset(live, settings.language));

    return () => {
      mounted = false;
      offSettings();
      offShared();
      offLcu();
      offNav();
      offOv();
      offUpd();
      offData();
    };
  }, []);

  // Real-time background polling for MetaTFT updates (every N minutes)
  useEffect(() => {
    if (isHudRoute || !settings.autoSyncMeta) return;
    const ms = Math.max(5, settings.metaSyncIntervalMin || 10) * 60 * 1000;
    const timer = setInterval(() => {
      void syncWithDDragon(settings.language, settings.metaRankTier);
    }, ms);
    return () => clearInterval(timer);
  }, [isHudRoute, settings.autoSyncMeta, settings.metaSyncIntervalMin, settings.language, settings.metaRankTier]);

  const allComps = useMemo(() => [...customComps, ...dataset.comps], [customComps, dataset.comps]);

  const handleUpdateSettings = async (partial: Partial<AppSettings>) => {
    const next = await bridge.updateSettings(partial);
    setSettings(next);
  };

  const handlePinComp = async (comp: TeamComp) => {
    setPinnedComp(comp);
    await bridge.setPinnedComp(comp);
    await bridge.toggleOverlay(true);
  };

  const handleUpdateTracked = async (tracked: Record<string, TrackedUnitState>, lv: number) => {
    setTrackedUnits(tracked);
    setPlayerLevel(lv);
    await bridge.updateTrackedUnits(tracked, lv);
  };

  const applyLiveDataset = (live: Partial<LiveDataState>, targetLang: AppSettings['language']) => {
    if (!live || !live.champions || live.champions.length === 0) return;
    const builtinItemByApi = new Map(BUILTIN_DATASET.items.map((it) => [it.apiName.toLowerCase(), it]));
    const builtinIdToApi = new Map(BUILTIN_DATASET.items.map((it) => [it.id, it.apiName.toLowerCase()]));
    const builtinChampByApi = new Map(BUILTIN_DATASET.champions.map((c) => [c.apiName.toLowerCase(), c]));
    const builtinChampIdToApi = new Map(BUILTIN_DATASET.champions.map((c) => [c.id, c.apiName.toLowerCase()]));

    const mergedItems = (live.items || []).map((li) => {
      const cur = builtinItemByApi.get(li.apiName.toLowerCase());
      if (!cur) return li;
      return {
        ...cur,
        id: li.id,
        name: li.name || cur.name,
        nameVi: targetLang === 'vi' ? li.nameVi || cur.nameVi : cur.name,
        icon: li.icon || cur.icon,
        tier: li.tier || cur.tier,
        avgPlace: li.avgPlace ?? cur.avgPlace,
        top4Rate: li.top4Rate ?? cur.top4Rate,
        winRate: li.winRate ?? cur.winRate,
        description: li.description || cur.description,
        descriptionVi: li.descriptionVi || cur.descriptionVi,
        composition:
          li.composition ||
          (cur.composition
            ? ([
                builtinIdToApi.get(cur.composition[0]) || cur.composition[0],
                builtinIdToApi.get(cur.composition[1]) || cur.composition[1]
              ] as [string, string])
            : undefined),
        bestHolders:
          li.bestHolders && li.bestHolders.length > 0
            ? li.bestHolders
            : cur.bestHolders?.map((cid) => builtinChampIdToApi.get(cid) || cid)
      };
    });

    const mergedChamps = live.champions.map((lc) => {
      const cur = builtinChampByApi.get(lc.apiName.toLowerCase());
      return {
        ...lc,
        bisItems:
          lc.bisItems.length > 0
            ? lc.bisItems
            : (cur?.bisItems || []).map((iid) => builtinIdToApi.get(iid) || iid),
        altItems:
          lc.altItems.length > 0
            ? lc.altItems
            : (cur?.altItems || []).map((iid) => builtinIdToApi.get(iid) || iid),
        bestArtifacts: (cur?.bestArtifacts || []).map((aid) => builtinIdToApi.get(aid) || aid)
      };
    });
    const mergedChampMap = new Map(mergedChamps.map((c) => [c.id, c]));

    const finalComps =
      live.comps && live.comps.length > 0
        ? live.comps.map((comp) => {
            const artSet = new Set<string>(comp.coreArtifacts);
            for (const u of comp.units) {
              const ch = mergedChampMap.get(u.championId);
              for (const aid of ch?.bestArtifacts || []) {
                artSet.add(aid);
              }
            }
            return {
              ...comp,
              coreArtifacts: [...artSet].slice(0, 4)
            };
          })
        : BUILTIN_DATASET.comps;

    const finalAugments =
      live.augments && live.augments.length > 0 ? live.augments : BUILTIN_DATASET.augments;

    setDataset((prev) => ({
      ...prev,
      source: live.source || 'metatft-live',
      setNumber: live.setNumber || 19,
      setName: live.setName || prev.setName,
      patch: live.patch || prev.patch,
      ddragonVersion: live.ddragonVersion,
      metaUpdatedAt: live.metaUpdatedAt || Date.now(),
      gamesAnalyzed: live.gamesAnalyzed,
      rankFilterLabel: live.rankFilterLabel,
      lastUpdated: Date.now(),
      champions: mergedChamps,
      traits: live.traits && live.traits.length > 0 ? live.traits : prev.traits,
      traitStats: live.traitStats || prev.traitStats,
      items: mergedItems.length > 0 ? mergedItems : prev.items,
      augments: finalAugments,
      comps: finalComps
    }));

    if (finalComps.length > 0) {
      setPinnedComp((prevPin) => {
        if (!prevPin) return finalComps[0];
        const freshMatch = finalComps.find((c) => c.id === prevPin.id);
        if (freshMatch) return freshMatch;
        const stillValid = prevPin.units.some((u) => mergedChampMap.has(u.championId));
        return stillValid ? prevPin : finalComps[0];
      });
    }
  };

  const syncWithDDragon = async (
    targetLang: AppSettings['language'],
    targetRank: AppSettings['metaRankTier'] = settings.metaRankTier
  ) => {
    setSyncing(true);
    try {
      const live = await bridge.syncLiveData(targetLang, targetRank);
      if (live) {
        applyLiveDataset(live, targetLang);
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleSyncLiveData = async () => {
    await syncWithDDragon(settings.language, settings.metaRankTier);
  };

  // Render Bottom-Left Quick Item Cheat Sheet route
  if (isItemDockRoute) {
    return (
      <ItemDockView
        settings={settings}
        items={dataset.items}
        champions={dataset.champions}
        pinnedComp={pinnedComp}
      />
    );
  }

  // Render transparent floating Overlay route
  if (isOverlayRoute) {
    return (
      <OverlayView
        settings={settings}
        champions={dataset.champions}
        items={dataset.items}
        traits={dataset.traits}
        augments={dataset.augments}
        comps={allComps}
        patch={dataset.patch}
        pinnedComp={pinnedComp}
        trackedUnits={trackedUnits}
        playerLevel={playerLevel}
        onUpdateTracked={handleUpdateTracked}
        onPinComp={async (comp) => {
          setPinnedComp(comp);
          await bridge.setPinnedComp(comp);
        }}
      />
    );
  }

  const lang = settings.language;

  const navItems: Array<{ id: NavTab; label: string; icon: React.ReactNode; hidden?: boolean }> = [
    { id: 'comps', label: t(lang, 'navComps'), icon: <Shield className="w-3.5 h-3.5" /> },
    { id: 'items', label: lang === 'vi' ? 'Trang bị' : 'Items', icon: <Gem className="w-3.5 h-3.5" /> },
    { id: 'champions', label: t(lang, 'navChampions'), icon: <Users className="w-3.5 h-3.5" /> },
    { id: 'traits', label: lang === 'vi' ? 'Tộc/Hệ' : 'Traits', icon: <Compass className="w-3.5 h-3.5" /> },
    {
      id: 'augments',
      label: lang === 'vi' ? 'Lõi' : 'Augments',
      icon: <LayoutGrid className="w-3.5 h-3.5" />,
      hidden: !settings.augmentDataEnabled
    },
    { id: 'builder', label: t(lang, 'navBuilder'), icon: <Hammer className="w-3.5 h-3.5" /> },
    {
      id: 'artifact-matcher',
      label: lang === 'vi' ? 'Cổ Vật' : 'Artifacts',
      icon: <Sparkles className="w-3.5 h-3.5" />,
      hidden: !settings.artifactCompMatcher
    },
    {
      id: 'history',
      label: lang === 'vi' ? 'Lịch sử' : 'History',
      icon: <History className="w-3.5 h-3.5" />,
      hidden: !settings.matchHistoryEnabled
    },
    { id: 'recorder', label: t(lang, 'navRecorder'), icon: <Video className="w-3.5 h-3.5" /> },
    { id: 'settings', label: t(lang, 'navSettings'), icon: <Settings className="w-3.5 h-3.5" /> }
  ];

  return (
    <div className="h-screen w-screen flex flex-col bg-canvas text-slate-100 overflow-hidden">
      {/* Top Navigation & Custom Frameless Window Titlebar */}
      <header className="app-drag h-12 bg-panel border-b border-borderSubtle px-2.5 flex items-center justify-between gap-2 shrink-0">
        {/* Brand + Main Tabs (compact so all 9 tabs stay visible cleanly) */}
        <div className="flex items-center gap-1 min-w-0 py-1">
          <div className="flex items-center gap-2 pr-2.5 mr-0.5 border-r border-borderSubtle shrink-0">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-rose-500 to-amber-500 flex items-center justify-center font-black text-xs text-white shadow shadow-rose-500/30">
              TS
            </div>
            <div className="hidden 2xl:block">
              <div className="text-xs font-extrabold leading-none text-white">{t(lang, 'appName')}</div>
              <div className="text-[9px] font-bold text-emerald-400 tracking-wider mt-0.5">
                {t(lang, 'freeEdition')}
              </div>
            </div>
          </div>

          <nav className="app-no-drag flex items-center gap-0.5 overflow-x-auto">
            {navItems
              .filter((n) => !n.hidden)
              .map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`relative px-2 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-all whitespace-nowrap ${
                      active
                        ? 'text-white bg-rose-500/15'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-card'
                    }`}
                  >
                    <span className={active ? 'text-rose-400' : ''}>{item.icon}</span>
                    <span>{item.label}</span>
                    {active && (
                      <span className="absolute bottom-0 left-1.5 right-1.5 h-0.5 bg-rose-500 rounded-full" />
                    )}
                  </button>
                );
              })}
          </nav>
        </div>

        {/* Right Status Pills & Window Controls */}
        <div className="app-no-drag flex items-center gap-1.5 shrink-0">
          <button
            onClick={handleSyncLiveData}
            disabled={syncing}
            title={
              lang === 'vi'
                ? `Đồng bộ trực tiếp MetaTFT — Mùa ${dataset.setNumber} Bản ${dataset.patch}`
                : `Sync live MetaTFT — Set ${dataset.setNumber} Patch ${dataset.patch}`
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold transition-all ${
              dataset.source === 'metatft-live'
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                : 'bg-amber-500/15 border-amber-500/35 text-amber-300 hover:bg-amber-500/25'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                syncing
                  ? 'bg-sky-400 animate-ping'
                  : dataset.source === 'metatft-live'
                  ? 'bg-emerald-400 animate-pulse'
                  : 'bg-amber-400'
              }`}
            />
            <span>{syncing ? '...' : `LIVE ${dataset.patch}`}</span>
          </button>

          <button
            onClick={() => bridge.toggleOverlay()}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 border transition-all ${
              overlayVisible
                ? 'bg-rose-500 text-white border-rose-400 shadow-sm shadow-rose-500/40'
                : 'bg-card hover:bg-rose-500/20 text-slate-200 border-borderSubtle hover:border-rose-500/50'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{overlayVisible ? t(lang, 'hideOverlay') : 'Overlay'}</span>
          </button>

          <div
            title={lcuStatus.connected ? t(lang, 'lcuConnected') : t(lang, 'lcuWaiting')}
            className={`p-1.5 rounded-lg border ${
              lcuStatus.connected
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                : 'bg-card border-borderSubtle text-slate-500'
            }`}
          >
            {lcuStatus.connected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
          </div>

          {/* Native Window Buttons */}
          <div className="flex items-center gap-0.5 pl-1 border-l border-borderSubtle">
            <button
              onClick={() => bridge.minimizeMain()}
              className="p-1.5 rounded hover:bg-card text-slate-400 hover:text-white"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => bridge.maximizeMain()}
              className="p-1.5 rounded hover:bg-card text-slate-400 hover:text-white"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => bridge.closeMain()}
              className="p-1.5 rounded hover:bg-rose-500 text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Auto-Update Live Banner (shown when new version available / downloading / downloaded) */}
      {(updateState.status === 'available' ||
        updateState.status === 'downloading' ||
        updateState.status === 'downloaded') && (
        <div className="bg-gradient-to-r from-indigo-950/90 via-rose-950/80 to-panel border-b border-rose-500/40 px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-2.5">
            <CloudDownload className="w-4 h-4 text-amber-300 shrink-0" />
            {updateState.status === 'available' && (
              <span className="text-slate-100">
                {lang === 'vi'
                  ? `Có bản cập nhật mới v${updateState.latestVersion}!`
                  : `New update v${updateState.latestVersion} available!`}
              </span>
            )}
            {updateState.status === 'downloading' && (
              <div className="flex items-center gap-3">
                <span className="text-slate-100">
                  {lang === 'vi'
                    ? `Đang tải bản cập nhật v${updateState.latestVersion || ''} (${updateState.progressPercent ?? 0}%)...`
                    : `Downloading v${updateState.latestVersion || ''} (${updateState.progressPercent ?? 0}%)...`}
                </span>
                <div className="w-32 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${updateState.progressPercent ?? 0}%` }}
                    className="h-full bg-rose-500 transition-all"
                  />
                </div>
              </div>
            )}
            {updateState.status === 'downloaded' && (
              <span className="text-emerald-300 font-semibold">
                {lang === 'vi'
                  ? `Đã tải xong v${updateState.latestVersion}! Khởi động lại để cài đặt tự động.`
                  : `v${updateState.latestVersion} downloaded! Restart to install automatically.`}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {updateState.status === 'available' && (
              <button
                onClick={() => bridge.downloadUpdate()}
                className="px-3 py-1 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-bold"
              >
                {lang === 'vi' ? 'Tải cập nhật' : 'Download'}
              </button>
            )}
            {updateState.status === 'downloaded' && (
              <button
                onClick={() => bridge.quitAndInstallUpdate()}
                className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold"
              >
                {lang === 'vi' ? 'Khởi động lại & Cập nhật ngay' : 'Restart & Install Now'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Scrollable Page Content */}
      <main className="flex-1 overflow-y-auto p-4 md:p-5">
        {activeTab === 'comps' && (
          <CompsPage
            comps={allComps}
            champions={dataset.champions}
            items={dataset.items}
            traits={dataset.traits}
            datasetMeta={{
              source: dataset.source,
              setNumber: dataset.setNumber,
              patch: dataset.patch,
              ddragonVersion: dataset.ddragonVersion,
              metaUpdatedAt: dataset.metaUpdatedAt,
              gamesAnalyzed: dataset.gamesAnalyzed,
              lastUpdated: dataset.lastUpdated
            }}
            rankTier={settings.metaRankTier}
            syncing={syncing}
            autoSyncEnabled={settings.autoSyncMeta}
            syncIntervalMin={settings.metaSyncIntervalMin}
            pinnedCompId={pinnedComp?.id ?? null}
            lang={lang}
            onPinComp={handlePinComp}
            onOpenInBuilder={(comp) => {
              setBuilderSeed(comp);
              setActiveTab('builder');
            }}
            onDeleteCustomComp={async (id) => {
              const updated = await bridge.deleteCustomComp(id);
              setCustomComps(updated);
            }}
            onSyncNow={handleSyncLiveData}
            onChangeRankTier={async (tier) => {
              await handleUpdateSettings({ metaRankTier: tier });
              await syncWithDDragon(settings.language, tier);
            }}
          />
        )}

        {activeTab === 'items' && (
          <ItemsPage
            items={dataset.items}
            champions={dataset.champions}
            lang={lang}
            showArtifactRankings={settings.artifactRadiantRankings}
            onSendItemToMatcher={(itemId) => {
              setMatcherItems((prev) => (prev.includes(itemId) ? prev : [...prev, itemId]));
              setActiveTab('artifact-matcher');
            }}
          />
        )}

        {activeTab === 'champions' && (
          <ChampionsPage
            champions={dataset.champions}
            traits={dataset.traits}
            items={dataset.items}
            lang={lang}
            onTrackChampion3Star={async (champId) => {
              const next: Record<string, TrackedUnitState> = {
                ...trackedUnits,
                [champId]: {
                  ...(trackedUnits[champId] || {
                    championId: champId,
                    owned: 0,
                    opponents: 0,
                    opponentNear3Star: false
                  }),
                  marked3Star: true
                }
              };
              await handleUpdateTracked(next, playerLevel);
              await bridge.toggleOverlay(true);
            }}
          />
        )}

        {activeTab === 'traits' && (
          <TraitsPage
            traits={dataset.traits}
            traitStats={dataset.traitStats || []}
            champions={dataset.champions}
            patch={dataset.patch}
            isLive={dataset.source === 'metatft-live'}
            lang={lang}
          />
        )}

        {activeTab === 'augments' && (
          <AugmentsPage
            augments={dataset.augments}
            lang={lang}
            onSendAugmentToMatcher={(augId) => {
              setMatcherAugments((prev) => (prev.includes(augId) ? prev : [...prev, augId]));
              setActiveTab('artifact-matcher');
            }}
          />
        )}

        {activeTab === 'builder' && (
          <BuilderPage
            champions={dataset.champions}
            items={dataset.items}
            traits={dataset.traits}
            initialComp={builderSeed}
            lang={lang}
            onSaveComp={async (comp) => {
              const updated = await bridge.saveCustomComp(comp);
              setCustomComps(updated);
            }}
            onPinComp={handlePinComp}
          />
        )}

        {activeTab === 'artifact-matcher' && (
          <ArtifactMatcherPage
            items={dataset.items}
            augments={dataset.augments}
            comps={allComps}
            champions={dataset.champions}
            lang={lang}
            pinnedCompId={pinnedComp?.id ?? null}
            selectedItemIds={matcherItems}
            selectedAugmentIds={matcherAugments}
            onToggleItem={(id) =>
              setMatcherItems((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
            }
            onToggleAugment={(id) =>
              setMatcherAugments((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
            }
            onClearAll={() => {
              setMatcherItems([]);
              setMatcherAugments([]);
            }}
            onPinComp={handlePinComp}
          />
        )}

        {activeTab === 'history' && (
          <MatchHistoryPage
            lcuStatus={lcuStatus}
            lang={lang}
            autoAcceptEnabled={settings.autoAcceptQueue}
            onToggleAutoAccept={(v) => handleUpdateSettings({ autoAcceptQueue: v })}
          />
        )}

        {activeTab === 'recorder' && <RecorderPage lang={lang} />}

        {activeTab === 'settings' && (
          <SettingsPage
            settings={settings}
            updateState={updateState}
            onUpdate={handleUpdateSettings}
            onCheckUpdates={async () => {
              const st = await bridge.checkForUpdates();
              setUpdateState(st);
            }}
            onDownloadUpdate={() => bridge.downloadUpdate()}
            onInstallUpdate={() => bridge.quitAndInstallUpdate()}
          />
        )}
      </main>
    </div>
  );
};

export default App;
