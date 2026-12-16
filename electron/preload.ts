import { contextBridge, ipcRenderer } from 'electron';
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
} from '../src/types/tft';

import type { ScreenScanResult } from './ocr';

export interface TacticianBridge {
  // Window controls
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

  // Store & Sync
  getSettings: () => Promise<AppSettings>;
  updateSettings: (partial: Partial<AppSettings>) => Promise<AppSettings>;
  getCustomComps: () => Promise<TeamComp[]>;
  saveCustomComp: (comp: TeamComp) => Promise<TeamComp[]>;
  deleteCustomComp: (id: string) => Promise<TeamComp[]>;

  // Shared live state between Main & Overlay
  getSharedState: () => Promise<{
    pinnedCompId: string | null;
    pinnedComp: TeamComp | null;
    trackedUnits: Record<string, TrackedUnitState>;
    playerLevel: number;
  }>;
  setPinnedComp: (comp: TeamComp | null) => Promise<void>;
  updateTrackedUnits: (tracked: Record<string, TrackedUnitState>, playerLevel: number) => Promise<void>;

  // Live MetaTFT + Data Dragon Sync
  getCachedLiveData: () => Promise<Partial<LiveDataState> | null>;
  getCompDetails: (clusterCode: string, clusterId: number) => Promise<CompDeepDetails | null>;
  syncLiveData: (lang: Language, rankTier?: 'diamond_plus' | 'all') => Promise<Partial<LiveDataState> | null>;
  scanScreenOcr: () => Promise<ScreenScanResult>;

  // LCU API
  getLcuStatus: () => Promise<LcuStatus>;
  getLcuMatchHistory: () => Promise<{ matches: LcuMatchRecord[]; error?: string }>;

  // Auto-Updater
  getUpdateState: () => Promise<UpdateState>;
  checkForUpdates: () => Promise<UpdateState>;
  downloadUpdate: () => Promise<void>;
  quitAndInstallUpdate: () => Promise<void>;

  // Recorder
  getCaptureSources: () => Promise<CaptureSourceInfo[]>;
  saveRecording: (arrayBuffer: ArrayBuffer, fileName: string) => Promise<SavedRecording>;
  listRecordings: () => Promise<SavedRecording[]>;
  openRecordingsFolder: () => Promise<void>;
  deleteRecording: (filePath: string) => Promise<boolean>;

  // Event listeners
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

const api: TacticianBridge = {
  minimizeMain: () => ipcRenderer.invoke('win:minimize'),
  maximizeMain: () => ipcRenderer.invoke('win:maximize'),
  closeMain: () => ipcRenderer.invoke('win:close'),
  toggleOverlay: (forceShow) => ipcRenderer.invoke('overlay:toggle', forceShow),
  isOverlayVisible: () => ipcRenderer.invoke('overlay:isVisible'),
  setOverlaySize: (width, height) => ipcRenderer.invoke('overlay:setSize', width, height),
  toggleItemDock: (forceShow) => ipcRenderer.invoke('itemDock:toggle', forceShow),
  setItemDockExpanded: (expanded) => ipcRenderer.invoke('itemDock:setExpanded', expanded),
  setOverlayClickThrough: (locked) => ipcRenderer.invoke('overlay:setClickThrough', locked),
  setOverlayOpacity: (opacity) => ipcRenderer.invoke('overlay:setOpacity', opacity),
  openExternal: (url) => ipcRenderer.invoke('app:openExternal', url),

  getSettings: () => ipcRenderer.invoke('store:getSettings'),
  updateSettings: (partial) => ipcRenderer.invoke('store:updateSettings', partial),
  getCustomComps: () => ipcRenderer.invoke('store:getCustomComps'),
  saveCustomComp: (comp) => ipcRenderer.invoke('store:saveCustomComp', comp),
  deleteCustomComp: (id) => ipcRenderer.invoke('store:deleteCustomComp', id),

  getSharedState: () => ipcRenderer.invoke('shared:get'),
  setPinnedComp: (comp) => ipcRenderer.invoke('shared:setPinnedComp', comp),
  updateTrackedUnits: (tracked, playerLevel) => ipcRenderer.invoke('shared:updateTracked', tracked, playerLevel),

  getCachedLiveData: () => ipcRenderer.invoke('data:getCached'),
  getCompDetails: (clusterCode, clusterId) => ipcRenderer.invoke('data:getCompDetails', clusterCode, clusterId),
  syncLiveData: (lang, rankTier) => ipcRenderer.invoke('data:syncLive', lang, rankTier),
  scanScreenOcr: () => ipcRenderer.invoke('ocr:scanScreen'),

  getLcuStatus: () => ipcRenderer.invoke('lcu:getStatus'),
  getLcuMatchHistory: () => ipcRenderer.invoke('lcu:getMatchHistory'),

  getUpdateState: () => ipcRenderer.invoke('updater:getState'),
  checkForUpdates: () => ipcRenderer.invoke('updater:check'),
  downloadUpdate: () => ipcRenderer.invoke('updater:download'),
  quitAndInstallUpdate: () => ipcRenderer.invoke('updater:install'),

  getCaptureSources: () => ipcRenderer.invoke('recorder:getSources'),
  saveRecording: (buf, fileName) => ipcRenderer.invoke('recorder:save', buf, fileName),
  listRecordings: () => ipcRenderer.invoke('recorder:list'),
  openRecordingsFolder: () => ipcRenderer.invoke('recorder:openFolder'),
  deleteRecording: (filePath) => ipcRenderer.invoke('recorder:delete', filePath),

  onSettingsChanged: (cb) => {
    const handler = (_e: Electron.IpcRendererEvent, data: AppSettings) => cb(data);
    ipcRenderer.on('event:settingsChanged', handler);
    return () => ipcRenderer.removeListener('event:settingsChanged', handler);
  },
  onSharedStateChanged: (cb) => {
    const handler = (_e: Electron.IpcRendererEvent, data: Parameters<typeof cb>[0]) => cb(data);
    ipcRenderer.on('event:sharedStateChanged', handler);
    return () => ipcRenderer.removeListener('event:sharedStateChanged', handler);
  },
  onLcuStatusChanged: (cb) => {
    const handler = (_e: Electron.IpcRendererEvent, data: LcuStatus) => cb(data);
    ipcRenderer.on('event:lcuStatusChanged', handler);
    return () => ipcRenderer.removeListener('event:lcuStatusChanged', handler);
  },
  onNavigateTab: (cb) => {
    const handler = (_e: Electron.IpcRendererEvent, tab: string) => cb(tab);
    ipcRenderer.on('event:navigateTab', handler);
    return () => ipcRenderer.removeListener('event:navigateTab', handler);
  },
  onOverlayVisibilityChanged: (cb) => {
    const handler = (_e: Electron.IpcRendererEvent, visible: boolean) => cb(visible);
    ipcRenderer.on('event:overlayVisibility', handler);
    return () => ipcRenderer.removeListener('event:overlayVisibility', handler);
  },
  onUpdateStateChanged: (cb) => {
    const handler = (_e: Electron.IpcRendererEvent, state: UpdateState) => cb(state);
    ipcRenderer.on('event:updateStateChanged', handler);
    return () => ipcRenderer.removeListener('event:updateStateChanged', handler);
  },
  onDatasetChanged: (cb) => {
    const handler = (_e: Electron.IpcRendererEvent, live: Partial<LiveDataState>) => cb(live);
    ipcRenderer.on('event:datasetChanged', handler);
    return () => ipcRenderer.removeListener('event:datasetChanged', handler);
  },
  onScreenScanResult: (cb) => {
    const handler = (_e: Electron.IpcRendererEvent, result: ScreenScanResult) => cb(result);
    ipcRenderer.on('event:screenScanResult', handler);
    return () => ipcRenderer.removeListener('event:screenScanResult', handler);
  }
};

contextBridge.exposeInMainWorld('tactician', api);
