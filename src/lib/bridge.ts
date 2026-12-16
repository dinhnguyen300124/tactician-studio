import type {
  AppSettings,
  CaptureSourceInfo,
  CompDeepDetails,
  Language,
  LcuMatchRecord,
  LcuStatus,
  LiveDataState,
  SavedRecording,
  TeamComp,
  TrackedUnitState,
  UpdateState
} from '../types/tft';
import { DEFAULT_SETTINGS } from '../types/tft';

import type { OcrLineBox } from '../data/advisor';

export interface ScreenScanResult {
  ok: boolean;
  lines: OcrLineBox[];
  durationMs: number;
  source?: 'manual' | 'auto';
  error?: string;
}

export interface TacticianApi {
  minimizeMain: () => Promise<void>;
  maximizeMain: () => Promise<void>;
  closeMain: () => Promise<void>;
  toggleOverlay: (forceShow?: boolean) => Promise<boolean>;
  isOverlayVisible: () => Promise<boolean>;
  setOverlaySize: (width: number, height: number) => Promise<void>;
  toggleItemDock: (forceShow?: boolean) => Promise<boolean>;
  setItemDockExpanded: (expanded: boolean) => Promise<void>;
  setOverlayClickThrough: (locked: boolean) => Promise<void>;
  setOverlayOpacity: (opacity: number) => Promise<void>;
  openExternal: (url: string) => Promise<void>;
  getSettings: () => Promise<AppSettings>;
  updateSettings: (partial: Partial<AppSettings>) => Promise<AppSettings>;
  getCustomComps: () => Promise<TeamComp[]>;
  saveCustomComp: (comp: TeamComp) => Promise<TeamComp[]>;
  deleteCustomComp: (id: string) => Promise<TeamComp[]>;
  getSharedState: () => Promise<{
    pinnedCompId: string | null;
    pinnedComp: TeamComp | null;
    trackedUnits: Record<string, TrackedUnitState>;
    playerLevel: number;
  }>;
  setPinnedComp: (comp: TeamComp | null) => Promise<void>;
  updateTrackedUnits: (tracked: Record<string, TrackedUnitState>, playerLevel: number) => Promise<void>;
  getCachedLiveData: () => Promise<Partial<LiveDataState> | null>;
  getCompDetails: (clusterCode: string, clusterId: number) => Promise<CompDeepDetails | null>;
  syncLiveData: (lang: Language, rankTier?: 'diamond_plus' | 'all') => Promise<Partial<LiveDataState> | null>;
  scanScreenOcr: () => Promise<ScreenScanResult>;
  getLcuStatus: () => Promise<LcuStatus>;
  getLcuMatchHistory: () => Promise<{ matches: LcuMatchRecord[]; error?: string }>;
  getUpdateState: () => Promise<UpdateState>;
  checkForUpdates: () => Promise<UpdateState>;
  downloadUpdate: () => Promise<void>;
  quitAndInstallUpdate: () => Promise<void>;
  getCaptureSources: () => Promise<CaptureSourceInfo[]>;
  saveRecording: (arrayBuffer: ArrayBuffer, fileName: string) => Promise<SavedRecording>;
  listRecordings: () => Promise<SavedRecording[]>;
  openRecordingsFolder: () => Promise<void>;
  deleteRecording: (filePath: string) => Promise<boolean>;
  onSettingsChanged: (cb: (settings: AppSettings) => void) => () => void;
  onSharedStateChanged: (
    cb: (state: {
      pinnedCompId: string | null;
      pinnedComp: TeamComp | null;
      trackedUnits: Record<string, TrackedUnitState>;
      playerLevel: number;
    }) => void
  ) => () => void;
  onLcuStatusChanged: (cb: (status: LcuStatus) => void) => () => void;
  onNavigateTab: (cb: (tab: string) => void) => () => void;
  onOverlayVisibilityChanged: (cb: (visible: boolean) => void) => () => void;
  onUpdateStateChanged: (cb: (state: UpdateState) => void) => () => void;
  onDatasetChanged: (cb: (live: Partial<LiveDataState>) => void) => () => void;
  onScreenScanResult: (cb: (result: ScreenScanResult) => void) => () => void;
}

declare global {
  interface Window {
    tactician?: TacticianApi;
  }
}

const LS_SETTINGS = 'tactician_settings_v1';
const LS_COMPS = 'tactician_custom_comps_v1';
const LS_SHARED = 'tactician_shared_v1';

// Fallback API when opened directly in a browser (outside Electron)
const webFallback: TacticianApi = {
  minimizeMain: async () => {},
  maximizeMain: async () => {},
  closeMain: async () => {},
  toggleOverlay: async () => false,
  isOverlayVisible: async () => false,
  setOverlaySize: async () => {},
  toggleItemDock: async () => false,
  setItemDockExpanded: async () => {},
  setOverlayClickThrough: async () => {},
  setOverlayOpacity: async () => {},
  openExternal: async (url) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  },
  getSettings: async () => {
    try {
      const raw = localStorage.getItem(LS_SETTINGS);
      return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  },
  updateSettings: async (partial) => {
    const cur = await webFallback.getSettings();
    const next = { ...cur, ...partial };
    localStorage.setItem(LS_SETTINGS, JSON.stringify(next));
    return next;
  },
  getCustomComps: async () => {
    try {
      return JSON.parse(localStorage.getItem(LS_COMPS) || '[]');
    } catch {
      return [];
    }
  },
  saveCustomComp: async (comp) => {
    const list = await webFallback.getCustomComps();
    const idx = list.findIndex((c) => c.id === comp.id);
    if (idx >= 0) list[idx] = comp;
    else list.unshift(comp);
    localStorage.setItem(LS_COMPS, JSON.stringify(list));
    return list;
  },
  deleteCustomComp: async (id) => {
    const list = (await webFallback.getCustomComps()).filter((c) => c.id !== id);
    localStorage.setItem(LS_COMPS, JSON.stringify(list));
    return list;
  },
  getSharedState: async () => {
    try {
      const raw = localStorage.getItem(LS_SHARED);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return { pinnedCompId: null, pinnedComp: null, trackedUnits: {}, playerLevel: 7 };
  },
  setPinnedComp: async (comp) => {
    const cur = await webFallback.getSharedState();
    localStorage.setItem(
      LS_SHARED,
      JSON.stringify({ ...cur, pinnedComp: comp, pinnedCompId: comp?.id ?? null })
    );
  },
  updateTrackedUnits: async (tracked, playerLevel) => {
    const cur = await webFallback.getSharedState();
    localStorage.setItem(LS_SHARED, JSON.stringify({ ...cur, trackedUnits: tracked, playerLevel }));
  },
  getCachedLiveData: async () => null,
  getCompDetails: async () => null,
  syncLiveData: async (_lang, _rankTier) => null,
  scanScreenOcr: async () => ({ ok: false, lines: [], durationMs: 0, error: 'BROWSER_MODE' }),
  getLcuStatus: async () => ({ connected: false, autoAcceptCount: 0 }),
  getLcuMatchHistory: async () => ({ matches: [], error: 'BROWSER_MODE' }),
  getUpdateState: async () => ({
    status: 'idle',
    currentVersion: '1.0.0',
    isPackaged: false,
    repo: ''
  }),
  checkForUpdates: async () => ({
    status: 'error',
    currentVersion: '1.0.0',
    isPackaged: false,
    repo: '',
    error: 'DEV_MODE_UNPACKAGED'
  }),
  downloadUpdate: async () => {},
  quitAndInstallUpdate: async () => {},
  getCaptureSources: async () => [],
  saveRecording: async (_b, fileName) => ({
    fileName,
    filePath: fileName,
    sizeBytes: 0,
    createdAt: Date.now()
  }),
  listRecordings: async () => [],
  openRecordingsFolder: async () => {},
  deleteRecording: async () => false,
  onSettingsChanged: () => () => {},
  onSharedStateChanged: () => () => {},
  onLcuStatusChanged: () => () => {},
  onNavigateTab: () => () => {},
  onOverlayVisibilityChanged: () => () => {},
  onUpdateStateChanged: () => () => {},
  onDatasetChanged: () => () => {},
  onScreenScanResult: () => () => {}
};

export const bridge: TacticianApi = typeof window !== 'undefined' && window.tactician ? window.tactician : webFallback;
export const isElectronEnv = (): boolean => typeof window !== 'undefined' && Boolean(window.tactician);
