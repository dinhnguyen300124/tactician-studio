import React, { useEffect, useMemo, useState } from 'react';
import {
  CloudDownload,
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
import { ItemsPage } from './pages/ItemsPage';
import { MatchHistoryPage } from './pages/MatchHistoryPage';
import { OverlayView } from './pages/OverlayView';
import { RecorderPage } from './pages/RecorderPage';
import { SettingsPage } from './pages/SettingsPage';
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
  | 'augments'
  | 'builder'
  | 'artifact-matcher'
  | 'history'
  | 'recorder'
  | 'settings';

export const App: React.FC = () => {
  const isOverlayRoute =
    typeof window !== 'undefined' && window.location.hash.includes('/overlay');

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
      const [s, cComps, shared, lcu, ovVis, upd] = await Promise.all([
        bridge.getSettings(),
        bridge.getCustomComps(),
        bridge.getSharedState(),
        bridge.getLcuStatus(),
        bridge.isOverlayVisible(),
        bridge.getUpdateState()
      ]);
      if (!mounted) return;
      setSettings(s);
      setCustomComps(cComps);
      // Only restore pinnedComp if its champions still exist in current Set 19 dataset
      const validIds = new Set(BUILTIN_DATASET.champions.map((c) => c.id));
      if (shared.pinnedComp && shared.pinnedComp.units.some((u) => validIds.has(u.championId))) {
        setPinnedComp(shared.pinnedComp);
      } else {
        setPinnedComp(BUILTIN_DATASET.comps[0]);
        void bridge.setPinnedComp(BUILTIN_DATASET.comps[0]);
      }
      setTrackedUnits(shared.trackedUnits || {});
      setPlayerLevel(shared.playerLevel || 7);
      setLcuStatus(lcu);
      setOverlayVisible(ovVis);
      setUpdateState(upd);
      // Automatically sync latest live Riot Data Dragon Set 19 assets on startup
      void syncWithDDragon(s.language);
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

    return () => {
      mounted = false;
      offSettings();
      offShared();
      offLcu();
      offNav();
      offOv();
      offUpd();
    };
  }, []);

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

  const syncWithDDragon = async (targetLang: AppSettings['language']) => {
    setSyncing(true);
    try {
      const live = await bridge.syncLiveData(targetLang);
      if (live && live.champions && live.champions.length > 0) {
        // Merge official Riot Data Dragon icons & all 94 Set 19 champions cleanly
        const liveByApi = new Map(live.champions.map((c) => [c.apiName.toLowerCase(), c]));
        const enrichedBuiltinChamps = BUILTIN_DATASET.champions.map((c) => {
          const matched = liveByApi.get(c.apiName.toLowerCase());
          return matched ? { ...c, icon: matched.icon || c.icon, cost: matched.cost } : c;
        });
        const existingApis = new Set(enrichedBuiltinChamps.map((c) => c.apiName.toLowerCase()));
        const extraLiveChamps = live.champions.filter((c) => !existingApis.has(c.apiName.toLowerCase()));

        // Merge official item icons + any extra live Artifacts / Radiants / Emblems
        const liveItemByApi = new Map((live.items || []).map((i) => [i.apiName.toLowerCase(), i]));
        const enrichedBuiltinItems = BUILTIN_DATASET.items.map((it) => {
          const matched = liveItemByApi.get(it.apiName.toLowerCase());
          return matched ? { ...it, icon: matched.icon || it.icon } : it;
        });
        const existingItemApis = new Set(enrichedBuiltinItems.map((i) => i.apiName.toLowerCase()));
        const extraLiveItems = (live.items || []).filter((i) => !existingItemApis.has(i.apiName.toLowerCase()));

        // Merge live augments after curated top augments
        const existingAugNames = new Set(BUILTIN_DATASET.augments.map((a) => a.nameVi.toLowerCase()));
        const extraLiveAugs = (live.augments || [])
          .filter((a) => !existingAugNames.has(a.nameVi.toLowerCase()))
          .slice(0, 120);

        setDataset((prev) => ({
          ...prev,
          source: 'ddragon',
          setNumber: live.setNumber || 19,
          setName: live.setName || prev.setName,
          patch: live.patch || prev.patch,
          lastUpdated: Date.now(),
          champions: [...enrichedBuiltinChamps, ...extraLiveChamps],
          items: [...enrichedBuiltinItems, ...extraLiveItems],
          augments: [...BUILTIN_DATASET.augments, ...extraLiveAugs]
        }));
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleSyncLiveData = async () => {
    await syncWithDDragon(settings.language);
  };

  // Render transparent floating Overlay route
  if (isOverlayRoute) {
    return (
      <OverlayView
        settings={settings}
        champions={dataset.champions}
        items={dataset.items}
        pinnedComp={pinnedComp}
        trackedUnits={trackedUnits}
        playerLevel={playerLevel}
        onUpdateTracked={handleUpdateTracked}
      />
    );
  }

  const lang = settings.language;

  const navItems: Array<{ id: NavTab; label: string; icon: React.ReactNode; hidden?: boolean }> = [
    { id: 'comps', label: t(lang, 'navComps'), icon: <Shield className="w-4 h-4" /> },
    { id: 'items', label: t(lang, 'navItems'), icon: <Gem className="w-4 h-4" /> },
    { id: 'champions', label: t(lang, 'navChampions'), icon: <Users className="w-4 h-4" /> },
    {
      id: 'augments',
      label: t(lang, 'navAugments'),
      icon: <LayoutGrid className="w-4 h-4" />,
      hidden: !settings.augmentDataEnabled
    },
    { id: 'builder', label: t(lang, 'navBuilder'), icon: <Hammer className="w-4 h-4" /> },
    {
      id: 'artifact-matcher',
      label: t(lang, 'navArtifactMatcher'),
      icon: <Sparkles className="w-4 h-4" />,
      hidden: !settings.artifactCompMatcher
    },
    {
      id: 'history',
      label: t(lang, 'navHistory'),
      icon: <History className="w-4 h-4" />,
      hidden: !settings.matchHistoryEnabled
    },
    { id: 'recorder', label: t(lang, 'navRecorder'), icon: <Video className="w-4 h-4" /> },
    { id: 'settings', label: t(lang, 'navSettings'), icon: <Settings className="w-4 h-4" /> }
  ];

  return (
    <div className="h-screen w-screen flex flex-col bg-canvas text-slate-100 overflow-hidden">
      {/* Top Navigation & Custom Frameless Window Titlebar */}
      <header className="app-drag h-13 bg-panel border-b border-borderSubtle px-3 flex items-center justify-between gap-2 shrink-0">
        {/* Brand + Main Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-1.5">
          <div className="flex items-center gap-2 pr-3 mr-1 border-r border-borderSubtle shrink-0">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-rose-500 to-amber-500 flex items-center justify-center font-black text-xs text-white shadow shadow-rose-500/30">
              TS
            </div>
            <div className="hidden xl:block">
              <div className="text-xs font-extrabold leading-none text-white">{t(lang, 'appName')}</div>
              <div className="text-[9px] font-bold text-emerald-400 tracking-wider mt-0.5">
                {t(lang, 'freeEdition')}
              </div>
            </div>
          </div>

          <nav className="app-no-drag flex items-center gap-0.5">
            {navItems
              .filter((n) => !n.hidden)
              .map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`relative px-2.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap ${
                      active
                        ? 'text-white bg-rose-500/15'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-card'
                    }`}
                  >
                    <span className={active ? 'text-rose-400' : ''}>{item.icon}</span>
                    <span>{item.label}</span>
                    {active && (
                      <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-rose-500 rounded-full" />
                    )}
                  </button>
                );
              })}
          </nav>
        </div>

        {/* Right Status Pills & Window Controls */}
        <div className="app-no-drag flex items-center gap-2 shrink-0">
          <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-[11px] font-bold text-amber-300">
            Mùa {dataset.setNumber} • {dataset.patch}
          </span>

          <span className="hidden 2xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            {t(lang, 'gpuAccel')}
          </span>

          <button
            onClick={handleSyncLiveData}
            disabled={syncing}
            title={
              lang === 'vi'
                ? 'Tải ảnh tướng & dữ liệu mùa mới nhất từ CommunityDragon'
                : 'Fetch latest champion icons & Set data from CommunityDragon'
            }
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-card hover:bg-cardHover border border-borderSubtle text-[11px] font-semibold text-slate-300"
          >
            <CloudDownload className={`w-3.5 h-3.5 text-sky-400 ${syncing ? 'animate-bounce' : ''}`} />
            {syncing ? t(lang, 'syncing') : t(lang, 'syncData')}
          </button>

          <button
            onClick={() => bridge.toggleOverlay()}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1.5 border transition-all ${
              overlayVisible
                ? 'bg-rose-500 text-white border-rose-400 shadow-sm shadow-rose-500/40'
                : 'bg-card hover:bg-rose-500/20 text-slate-200 border-borderSubtle hover:border-rose-500/50'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            {overlayVisible ? t(lang, 'hideOverlay') : t(lang, 'openOverlay')}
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
