import {
  app,
  BrowserWindow,
  desktopCapturer,
  globalShortcut,
  ipcMain,
  Menu,
  nativeImage,
  screen,
  shell,
  Tray
} from 'electron';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type {
  AppSettings,
  CaptureSourceInfo,
  Language,
  SavedRecording,
  TeamComp,
  TrackedUnitState
} from '../src/types/tft';
import { DEFAULT_SETTINGS } from '../src/types/tft';
import { LcuMonitor } from './lcu';
import { syncCommunityDragon } from './cdragon';
import { AppAutoUpdater } from './updater';
import { ocrImageFileWithWindowsOcr, windowsOcrWorker } from './ocr';
import type { OcrLineBox, ScreenScanResult } from './ocr';
import type { LiveDataState } from '../src/types/tft';

interface PersistedStore {
  settings: AppSettings;
  customComps: TeamComp[];
  pinnedCompId: string | null;
  pinnedComp: TeamComp | null;
  trackedUnits: Record<string, TrackedUnitState>;
  playerLevel: number;
}

const isDev = process.env.NODE_ENV === 'development';
const DEV_URL = 'http://127.0.0.1:5173';

let mainWindow: BrowserWindow | null = null;
let overlayWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;
let latestLiveDataset: Partial<LiveDataState> | null = null;
let lastLcuPhase: string | undefined;
let topmostTimer: NodeJS.Timeout | null = null;
let autoWatchTimer: NodeJS.Timeout | null = null;
let isOcrScanInFlight = false;
let lastAutoFrameSample: Uint8Array | null = null;
let lastAutoOcrAt = 0;
let autoFrameFlip = 0;

let store: PersistedStore = {
  settings: { ...DEFAULT_SETTINGS },
  customComps: [],
  pinnedCompId: null,
  pinnedComp: null,
  trackedUnits: {},
  playerLevel: 7
};

function getStorePath(): string {
  return path.join(app.getPath('userData'), 'tactician-store.json');
}

function getRecordingsDir(): string {
  const dir = path.join(app.getPath('videos'), 'TacticianStudio');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function loadStore(): void {
  try {
    const p = getStorePath();
    if (fs.existsSync(p)) {
      const parsed = JSON.parse(fs.readFileSync(p, 'utf8')) as Partial<PersistedStore>;
      store = {
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
        customComps: Array.isArray(parsed.customComps) ? parsed.customComps : [],
        pinnedCompId: parsed.pinnedCompId ?? null,
        pinnedComp: parsed.pinnedComp ?? null,
        trackedUnits: parsed.trackedUnits || {},
        playerLevel: parsed.playerLevel || 7
      };
    }
  } catch {
    store = {
      settings: { ...DEFAULT_SETTINGS },
      customComps: [],
      pinnedCompId: null,
      pinnedComp: null,
      trackedUnits: {},
      playerLevel: 7
    };
  }
}

function saveStore(): void {
  try {
    fs.writeFileSync(getStorePath(), JSON.stringify(store, null, 2), 'utf8');
  } catch {
    // Ignore disk errors
  }
}

function broadcast(channel: string, ...args: unknown[]): void {
  for (const win of [mainWindow, overlayWindow]) {
    if (win && !win.isDestroyed()) {
      win.webContents.send(channel, ...args);
    }
  }
}

const lcuMonitor = new LcuMonitor((status) => {
  broadcast('event:lcuStatusChanged', status);
  // Automatically reset previous match's pool counts & show Overlay when a brand-new TFT match starts!
  if (
    status.connected &&
    status.phase === 'InProgress' &&
    lastLcuPhase !== 'InProgress'
  ) {
    const resetTracked: Record<string, TrackedUnitState> = {};
    for (const [id, st] of Object.entries(store.trackedUnits)) {
      resetTracked[id] = { ...st, owned: 0, opponents: 0, opponentNear3Star: false };
    }
    store.trackedUnits = resetTracked;
    store.playerLevel = 3;
    saveStore();
    broadcast('event:sharedStateChanged', {
      pinnedCompId: store.pinnedCompId,
      pinnedComp: store.pinnedComp,
      trackedUnits: store.trackedUnits,
      playerLevel: store.playerLevel
    });
    if (store.settings.overlayWindowMode) {
      toggleOverlayWindow(true);
    }
  }
  lastLcuPhase = status.phase;
});

const appUpdater = new AppAutoUpdater(
  (updateState) => {
    broadcast('event:updateStateChanged', updateState);
  },
  () => {
    isQuitting = true;
  }
);

function loadRendererRoute(win: BrowserWindow, hashRoute: string): void {
  if (isDev) {
    void win.loadURL(`${DEV_URL}/#${hashRoute}`);
  } else {
    const indexPath = path.join(__dirname, '..', '..', 'dist', 'index.html');
    void win.loadFile(indexPath, { hash: hashRoute });
  }
}

function createMainWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1360,
    height: 850,
    minWidth: 1080,
    minHeight: 700,
    frame: false,
    backgroundColor: '#0b0d13',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  loadRendererRoute(win, '/');

  win.once('ready-to-show', () => {
    win.show();
  });

  win.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      win.hide();
    }
  });

  return win;
}

function createOverlayWindow(): BrowserWindow {
  const primary = screen.getPrimaryDisplay().workAreaSize;
  const win = new BrowserWindow({
    width: 390,
    height: 620,
    x: Math.max(20, primary.width - 415),
    y: 48,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: true,
    hasShadow: false,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  loadRendererRoute(win, '/overlay');

  if (store.settings.overlayClickThrough) {
    win.setIgnoreMouseEvents(true, { forward: true });
  }

  win.on('show', () => broadcast('event:overlayVisibility', true));
  win.on('hide', () => broadcast('event:overlayVisibility', false));

  return win;
}

function toggleOverlayWindow(forceShow?: boolean): boolean {
  if (!overlayWindow || overlayWindow.isDestroyed()) {
    overlayWindow = createOverlayWindow();
  }
  const shouldShow = typeof forceShow === 'boolean' ? forceShow : !overlayWindow.isVisible();
  if (shouldShow) {
    overlayWindow.setAlwaysOnTop(true, 'screen-saver');
    overlayWindow.showInactive();
    if (store.settings.autoWatchScreen) {
      windowsOcrWorker.warmup();
    }
  } else {
    overlayWindow.hide();
    lastAutoFrameSample = null;
  }
  broadcast('event:overlayVisibility', shouldShow);
  return shouldShow;
}

function showMainWindowAndNavigate(tab?: string): void {
  if (!mainWindow || mainWindow.isDestroyed()) {
    mainWindow = createMainWindow();
  }
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
  if (tab) {
    mainWindow.webContents.send('event:navigateTab', tab);
  }
}

function registerGlobalHotkeys(): void {
  globalShortcut.unregisterAll();
  const s = store.settings;

  const tryRegister = (accel: string, fn: () => void) => {
    if (!accel || !accel.trim()) return;
    try {
      globalShortcut.register(accel.trim(), fn);
    } catch {
      // Ignore invalid or conflicting accelerator
    }
  };

  tryRegister(s.hotkeyToggleOverlay, () => {
    toggleOverlayWindow();
  });

  tryRegister(s.hotkeyShowMain, () => {
    if (mainWindow && mainWindow.isVisible() && mainWindow.isFocused()) {
      mainWindow.hide();
    } else {
      showMainWindowAndNavigate();
    }
  });

  tryRegister(s.hotkeyArtifactMatcher, () => {
    showMainWindowAndNavigate('artifact-matcher');
  });

  tryRegister(s.hotkeyToggleLock, () => {
    const nextLocked = !store.settings.overlayClickThrough;
    store.settings = { ...store.settings, overlayClickThrough: nextLocked };
    saveStore();
    if (overlayWindow && !overlayWindow.isDestroyed()) {
      overlayWindow.setIgnoreMouseEvents(nextLocked, { forward: true });
    }
    broadcast('event:settingsChanged', store.settings);
  });

  tryRegister(s.hotkeyScanScreen, () => {
    void triggerScreenScanAndShowOverlay();
  });
}

interface NormRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

function getOverlayNormalizedRect(): NormRect | null {
  if (!overlayWindow || overlayWindow.isDestroyed() || !overlayWindow.isVisible()) return null;
  const primary = screen.getPrimaryDisplay();
  const pb = primary.bounds;
  if (!pb.width || !pb.height) return null;
  const ob = overlayWindow.getBounds();
  return {
    x0: Math.max(0, (ob.x - pb.x) / pb.width - 0.01),
    y0: Math.max(0, (ob.y - pb.y) / pb.height - 0.01),
    x1: Math.min(1, (ob.x + ob.width - pb.x) / pb.width + 0.01),
    y1: Math.min(1, (ob.y + ob.height - pb.y) / pb.height + 0.01)
  };
}

function isInsideRect(xRatio: number, yRatio: number, rect: NormRect | null): boolean {
  if (!rect) return false;
  return xRatio >= rect.x0 && xRatio <= rect.x1 && yRatio >= rect.y0 && yRatio <= rect.y1;
}

function sampleFrameSignature(
  bitmap: Buffer,
  width: number,
  height: number,
  excludeRect: NormRect | null
): Uint8Array {
  // Sample 10x8 grid across Stage + Augment/Anvil + Level + Shop zones (excluding our own Overlay)
  const cols = 10;
  const rows = 8;
  const out = new Uint8Array(cols * rows * 3);
  let k = 0;
  for (let r = 0; r < rows; r++) {
    const yRatio = 0.04 + (r / (rows - 1)) * 0.92; // 0.04..0.96
    const py = Math.min(height - 1, Math.max(0, Math.floor(yRatio * height)));
    for (let c = 0; c < cols; c++) {
      const xRatio = 0.1 + (c / (cols - 1)) * 0.75; // 0.10..0.85
      if (isInsideRect(xRatio, yRatio, excludeRect)) {
        out[k++] = 0;
        out[k++] = 0;
        out[k++] = 0;
        continue;
      }
      const px = Math.min(width - 1, Math.max(0, Math.floor(xRatio * width)));
      const idx = (py * width + px) * 4;
      out[k++] = bitmap[idx] || 0;
      out[k++] = bitmap[idx + 1] || 0;
      out[k++] = bitmap[idx + 2] || 0;
    }
  }
  return out;
}

function frameMeanDelta(a: Uint8Array, b: Uint8Array): number {
  if (a.length !== b.length || a.length === 0) return 255;
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    sum += Math.abs(a[i] - b[i]);
  }
  return sum / a.length;
}

async function captureAndScanScreen(mode: 'manual' | 'auto' = 'manual'): Promise<ScreenScanResult | null> {
  if (isOcrScanInFlight) return null;
  isOcrScanInFlight = true;
  const started = Date.now();
  const wasVisible = Boolean(overlayWindow && !overlayWindow.isDestroyed() && overlayWindow.isVisible());

  // Only hide overlay momentarily during manual Alt+S scans; NEVER flicker during auto-watch!
  const hideForManual = mode === 'manual' && wasVisible && overlayWindow;
  if (hideForManual && overlayWindow) {
    overlayWindow.setOpacity(0);
    await new Promise((r) => setTimeout(r, 45));
  }

  const excludeRect = mode === 'auto' ? getOverlayNormalizedRect() : null;
  let imgPath = '';
  try {
    const primary = screen.getPrimaryDisplay();
    const scale = primary.scaleFactor || 1;
    const maxW = mode === 'auto' ? 1600 : 1920;
    const maxH = mode === 'auto' ? 900 : 1080;
    const width = Math.min(maxW, Math.round(primary.size.width * scale));
    const height = Math.min(maxH, Math.round(primary.size.height * scale));
    const sources = await desktopCapturer.getSources({
      types: ['screen'],
      thumbnailSize: { width, height }
    });
    const src = sources[0];
    if (!src) {
      return { ok: false, lines: [], durationMs: Date.now() - started, source: mode, error: 'NO_SCREEN_SOURCE' };
    }

    if (mode === 'auto') {
      const sz = src.thumbnail.getSize();
      const bmp = src.thumbnail.toBitmap();
      const sig = sampleFrameSignature(bmp, sz.width, sz.height, excludeRect);
      const now = Date.now();
      if (lastAutoFrameSample && frameMeanDelta(sig, lastAutoFrameSample) < 4.2 && now - lastAutoOcrAt < 5500) {
        return null; // Screen virtually unchanged — skip OCR to save CPU!
      }
      lastAutoFrameSample = sig;
      lastAutoOcrAt = now;
    }

    autoFrameFlip = (autoFrameFlip + 1) % 2;
    imgPath = path.join(os.tmpdir(), `tactician_ocr_${mode}_${autoFrameFlip}.png`);
    fs.writeFileSync(imgPath, src.thumbnail.toPNG());
    const rawResult = await ocrImageFileWithWindowsOcr(imgPath);
    const filteredLines: OcrLineBox[] = excludeRect
      ? rawResult.lines.filter((l) => !isInsideRect(l.xRatio, l.yRatio, excludeRect))
      : rawResult.lines;

    return {
      ...rawResult,
      lines: filteredLines,
      source: mode
    };
  } catch (err) {
    return {
      ok: false,
      lines: [],
      durationMs: Date.now() - started,
      source: mode,
      error: err instanceof Error ? err.message : 'CAPTURE_FAILED'
    };
  } finally {
    if (hideForManual && overlayWindow && !overlayWindow.isDestroyed()) {
      overlayWindow.setOpacity(1);
    }
    isOcrScanInFlight = false;
  }
}

async function triggerScreenScanAndShowOverlay(): Promise<void> {
  const result = await captureAndScanScreen('manual');
  if (!result) return;
  toggleOverlayWindow(true);
  if (overlayWindow && !overlayWindow.isDestroyed()) {
    overlayWindow.webContents.send('event:screenScanResult', result);
  }
}

async function runAutoWatchTick(): Promise<void> {
  if (!store.settings.autoWatchScreen) return;
  if (!overlayWindow || overlayWindow.isDestroyed() || !overlayWindow.isVisible()) return;
  if (mainWindow && !mainWindow.isDestroyed() && mainWindow.isFocused()) return;
  if (isOcrScanInFlight) return;

  const result = await captureAndScanScreen('auto');
  if (!result || !result.ok) return;
  if (overlayWindow && !overlayWindow.isDestroyed() && overlayWindow.isVisible()) {
    overlayWindow.webContents.send('event:screenScanResult', result);
  }
}

function createTray(): void {
  // Build a crisp 16x16 BGRA bitmap for Windows Tray icon (rose/gold diamond)
  const size = 16;
  const buf = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const dist = Math.abs(x - 7.5) + Math.abs(y - 7.5);
      if (dist <= 3.8) {
        // Gold center (#fbbf24 -> BGRA)
        buf[idx] = 0x24;
        buf[idx + 1] = 0xbf;
        buf[idx + 2] = 0xfb;
        buf[idx + 3] = 0xff;
      } else if (dist <= 7.2) {
        // Rose diamond (#f43f5e -> BGRA)
        buf[idx] = 0x5e;
        buf[idx + 1] = 0x3f;
        buf[idx + 2] = 0xf4;
        buf[idx + 3] = 0xff;
      } else {
        // Transparent background
        buf[idx] = 0;
        buf[idx + 1] = 0;
        buf[idx + 2] = 0;
        buf[idx + 3] = 0;
      }
    }
  }
  const icon = nativeImage.createFromBitmap(buf, { width: size, height: size });
  tray = new Tray(icon);
  tray.setToolTip('Tactician Studio — TFT Companion');
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: 'Mở Tactician Studio', click: () => showMainWindowAndNavigate() },
      { label: 'Ẩn / Hiện Overlay', click: () => toggleOverlayWindow() },
      { label: 'Ghép Cổ Vật Thông Minh', click: () => showMainWindowAndNavigate('artifact-matcher') },
      { type: 'separator' },
      {
        label: 'Thoát hoàn toàn',
        click: () => {
          isQuitting = true;
          app.quit();
        }
      }
    ])
  );
  tray.on('double-click', () => showMainWindowAndNavigate());
}

function applySettingsSideEffects(settings: AppSettings): void {
  lcuMonitor.setAutoAccept(settings.autoAcceptQueue);
  appUpdater.configure(settings);
  registerGlobalHotkeys();

  if (overlayWindow && !overlayWindow.isDestroyed()) {
    overlayWindow.setIgnoreMouseEvents(settings.overlayClickThrough, { forward: true });
  }

  try {
    if (app.isPackaged) {
      app.setLoginItemSettings({ openAtLogin: settings.launchAtStartup });
    }
  } catch {
    // Ignore login item errors in dev
  }
}

function registerIpcHandlers(): void {
  ipcMain.handle('win:minimize', () => mainWindow?.minimize());
  ipcMain.handle('win:maximize', () => {
    if (!mainWindow) return;
    if (mainWindow.isMaximized()) mainWindow.unmaximize();
    else mainWindow.maximize();
  });
  ipcMain.handle('win:close', () => {
    isQuitting = true;
    app.quit();
  });

  ipcMain.handle('overlay:toggle', (_e, forceShow?: boolean) => toggleOverlayWindow(forceShow));
  ipcMain.handle('overlay:isVisible', () => Boolean(overlayWindow && !overlayWindow.isDestroyed() && overlayWindow.isVisible()));
  ipcMain.handle('overlay:setClickThrough', (_e, locked: boolean) => {
    store.settings = { ...store.settings, overlayClickThrough: locked };
    saveStore();
    if (overlayWindow && !overlayWindow.isDestroyed()) {
      overlayWindow.setIgnoreMouseEvents(locked, { forward: true });
    }
    broadcast('event:settingsChanged', store.settings);
  });
  ipcMain.handle('overlay:setOpacity', (_e, opacity: number) => {
    const clamped = Math.max(0.35, Math.min(1, opacity));
    store.settings = { ...store.settings, overlayOpacity: clamped };
    saveStore();
    broadcast('event:settingsChanged', store.settings);
  });

  ipcMain.handle('app:openExternal', (_e, url: string) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      return shell.openExternal(url);
    }
  });

  // Settings & Custom Comps
  ipcMain.handle('store:getSettings', () => store.settings);
  ipcMain.handle('store:updateSettings', (_e, partial: Partial<AppSettings>) => {
    store.settings = { ...store.settings, ...partial };
    saveStore();
    applySettingsSideEffects(store.settings);
    broadcast('event:settingsChanged', store.settings);
    return store.settings;
  });

  ipcMain.handle('store:getCustomComps', () => store.customComps);
  ipcMain.handle('store:saveCustomComp', (_e, comp: TeamComp) => {
    const idx = store.customComps.findIndex((c) => c.id === comp.id);
    if (idx >= 0) store.customComps[idx] = comp;
    else store.customComps.unshift(comp);
    saveStore();
    return store.customComps;
  });
  ipcMain.handle('store:deleteCustomComp', (_e, id: string) => {
    store.customComps = store.customComps.filter((c) => c.id !== id);
    saveStore();
    return store.customComps;
  });

  // Shared state between Main & Overlay
  ipcMain.handle('shared:get', () => ({
    pinnedCompId: store.pinnedCompId,
    pinnedComp: store.pinnedComp,
    trackedUnits: store.trackedUnits,
    playerLevel: store.playerLevel
  }));
  ipcMain.handle('shared:setPinnedComp', (_e, comp: TeamComp | null) => {
    store.pinnedComp = comp;
    store.pinnedCompId = comp ? comp.id : null;
    saveStore();
    broadcast('event:sharedStateChanged', {
      pinnedCompId: store.pinnedCompId,
      pinnedComp: store.pinnedComp,
      trackedUnits: store.trackedUnits,
      playerLevel: store.playerLevel
    });
  });
  ipcMain.handle('shared:updateTracked', (_e, tracked: Record<string, TrackedUnitState>, playerLevel: number) => {
    store.trackedUnits = tracked;
    store.playerLevel = playerLevel;
    saveStore();
    broadcast('event:sharedStateChanged', {
      pinnedCompId: store.pinnedCompId,
      pinnedComp: store.pinnedComp,
      trackedUnits: store.trackedUnits,
      playerLevel: store.playerLevel
    });
  });

  // Live MetaTFT + Riot Data Dragon Sync (shared immediately with both Main & Overlay!)
  ipcMain.handle('data:getCached', () => latestLiveDataset);
  ipcMain.handle('data:syncLive', async (_e, lang: Language, rankTier?: 'diamond_plus' | 'all') => {
    const res = await syncCommunityDragon(
      lang,
      app.getPath('userData'),
      rankTier || store.settings.metaRankTier || 'all'
    );
    if (res) {
      latestLiveDataset = res;
      broadcast('event:datasetChanged', res);
    }
    return res;
  });

  // Safe Windows Screen OCR Scanner (Augment / Artifact / Shop Advisor)
  ipcMain.handle('ocr:scanScreen', async () => {
    const res = await captureAndScanScreen('manual');
    return res || { ok: false, lines: [], durationMs: 0, source: 'manual', error: 'SCAN_BUSY' };
  });

  // LCU API
  ipcMain.handle('lcu:getStatus', () => lcuMonitor.getStatus());
  ipcMain.handle('lcu:getMatchHistory', () => lcuMonitor.fetchTftMatchHistory());

  // Auto-Updater (GitHub Releases)
  ipcMain.handle('updater:getState', () => appUpdater.getState());
  ipcMain.handle('updater:check', () => appUpdater.checkForUpdates());
  ipcMain.handle('updater:download', () => appUpdater.downloadUpdate());
  ipcMain.handle('updater:install', () => appUpdater.quitAndInstall());

  // Recorder
  ipcMain.handle('recorder:getSources', async (): Promise<CaptureSourceInfo[]> => {
    const sources = await desktopCapturer.getSources({
      types: ['window', 'screen'],
      thumbnailSize: { width: 320, height: 180 }
    });
    return sources
      .map((s) => ({
        id: s.id,
        name: s.name,
        thumbnailDataUrl: s.thumbnail.toDataURL(),
        isGameLikely: /league of legends|tft|teamfight tactics/i.test(s.name)
      }))
      .sort((a, b) => Number(b.isGameLikely) - Number(a.isGameLikely));
  });

  ipcMain.handle('recorder:save', async (_e, arrayBuffer: ArrayBuffer, fileName: string): Promise<SavedRecording> => {
    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const dir = getRecordingsDir();
    const filePath = path.join(dir, safeName);
    const buffer = Buffer.from(arrayBuffer);
    fs.writeFileSync(filePath, buffer);
    return {
      fileName: safeName,
      filePath,
      sizeBytes: buffer.length,
      createdAt: Date.now()
    };
  });

  ipcMain.handle('recorder:list', async (): Promise<SavedRecording[]> => {
    const dir = getRecordingsDir();
    const files = fs.readdirSync(dir).filter((f) => /\.(webm|mp4|mkv)$/i.test(f));
    return files
      .map((f) => {
        const full = path.join(dir, f);
        const stat = fs.statSync(full);
        return {
          fileName: f,
          filePath: full,
          sizeBytes: stat.size,
          createdAt: stat.mtimeMs
        };
      })
      .sort((a, b) => b.createdAt - a.createdAt);
  });

  ipcMain.handle('recorder:openFolder', async () => {
    await shell.openPath(getRecordingsDir());
  });

  ipcMain.handle('recorder:delete', async (_e, filePath: string) => {
    const dir = path.resolve(getRecordingsDir());
    const resolved = path.resolve(filePath);
    if (!resolved.startsWith(dir)) return false;
    if (fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
      return true;
    }
    return false;
  });
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    showMainWindowAndNavigate();
  });

  app.whenReady().then(() => {
    loadStore();
    registerIpcHandlers();
    mainWindow = createMainWindow();
    overlayWindow = createOverlayWindow();
    createTray();
    applySettingsSideEffects(store.settings);
    appUpdater.init(store.settings);
    lcuMonitor.start();

    // Reinforce Overlay always-on-top over Borderless TFT window every 2.5s when visible
    topmostTimer = setInterval(() => {
      if (overlayWindow && !overlayWindow.isDestroyed() && overlayWindow.isVisible()) {
        overlayWindow.setAlwaysOnTop(true, 'screen-saver');
      }
    }, 2500);

    // Real-time Auto-Watch screen scanner (zero-flicker, frame-diff gated, warm persistent WinRT OCR)
    autoWatchTimer = setInterval(() => {
      void runAutoWatchTick();
    }, 1400);
  });

  app.on('will-quit', () => {
    if (topmostTimer) clearInterval(topmostTimer);
    if (autoWatchTimer) clearInterval(autoWatchTimer);
    windowsOcrWorker.dispose();
    globalShortcut.unregisterAll();
    lcuMonitor.stop();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
