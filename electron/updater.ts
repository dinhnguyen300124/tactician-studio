import { app } from 'electron';
import { autoUpdater } from 'electron-updater';
import type { AppSettings, UpdateState } from '../src/types/tft';

function parseGitHubRepo(input: string): { owner: string; repo: string } | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Support full GitHub URL or "owner/repo"
  const urlMatch = trimmed.match(/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)/i);
  if (urlMatch) {
    return {
      owner: urlMatch[1],
      repo: urlMatch[2].replace(/\.git$/i, '')
    };
  }

  const slashMatch = trimmed.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  if (slashMatch) {
    return {
      owner: slashMatch[1],
      repo: slashMatch[2].replace(/\.git$/i, '')
    };
  }

  return null;
}

export class AppAutoUpdater {
  private state: UpdateState;
  private onStateChange: (state: UpdateState) => void;
  private initialized = false;
  private beforeQuitInstall?: () => void;

  constructor(onStateChange: (state: UpdateState) => void, beforeQuitInstall?: () => void) {
    this.onStateChange = onStateChange;
    this.beforeQuitInstall = beforeQuitInstall;
    this.state = {
      status: 'idle',
      currentVersion: app.getVersion(),
      isPackaged: app.isPackaged,
      repo: ''
    };
  }

  public getState(): UpdateState {
    return { ...this.state };
  }

  private setState(partial: Partial<UpdateState>): void {
    this.state = { ...this.state, ...partial };
    this.onStateChange({ ...this.state });
  }

  public init(settings: AppSettings): void {
    if (!this.initialized) {
      this.initialized = true;
      autoUpdater.autoInstallOnAppQuit = true;

      autoUpdater.on('checking-for-update', () => {
        this.setState({ status: 'checking', error: undefined });
      });

      autoUpdater.on('update-available', (info) => {
        const notes =
          typeof info.releaseNotes === 'string'
            ? info.releaseNotes
            : Array.isArray(info.releaseNotes)
            ? info.releaseNotes.map((n) => n.note || '').join('\n')
            : undefined;
        this.setState({
          status: 'available',
          latestVersion: info.version,
          releaseNotes: notes,
          error: undefined
        });
      });

      autoUpdater.on('update-not-available', (info) => {
        this.setState({
          status: 'not-available',
          latestVersion: info.version,
          progressPercent: undefined,
          error: undefined
        });
      });

      autoUpdater.on('download-progress', (progress) => {
        this.setState({
          status: 'downloading',
          progressPercent: Math.round(progress.percent),
          bytesPerSecond: progress.bytesPerSecond,
          error: undefined
        });
      });

      autoUpdater.on('update-downloaded', (info) => {
        this.setState({
          status: 'downloaded',
          latestVersion: info.version,
          progressPercent: 100,
          error: undefined
        });
      });

      autoUpdater.on('error', (err) => {
        const msg = err?.message || String(err);
        this.setState({
          status: 'error',
          error: msg.slice(0, 220)
        });
      });
    }

    this.configure(settings);

    // Auto-check shortly after startup AND periodically every 10 minutes while app stays open
    if (app.isPackaged && settings.autoCheckUpdates) {
      const parsed = parseGitHubRepo(settings.updateRepo);
      if (parsed && parsed.owner !== 'YOUR_GITHUB_USERNAME') {
        setTimeout(() => {
          void this.checkForUpdates();
        }, 5000);
        setInterval(() => {
          if (this.state.status !== 'downloading' && this.state.status !== 'downloaded') {
            void this.checkForUpdates();
          }
        }, 10 * 60 * 1000);
      }
    }
  }

  public configure(settings: AppSettings): void {
    autoUpdater.autoDownload = settings.autoDownloadUpdates;
    autoUpdater.requestHeaders = {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      Pragma: 'no-cache'
    };
    const repoStr = (settings.updateRepo || '').trim();
    this.setState({ repo: repoStr, currentVersion: app.getVersion(), isPackaged: app.isPackaged });

    const parsed = parseGitHubRepo(repoStr);
    if (parsed) {
      // Use GitHub's direct /releases/latest/download/ feed to avoid releases.atom CDN caching lag!
      autoUpdater.setFeedURL({
        provider: 'generic',
        url: `https://github.com/${parsed.owner}/${parsed.repo}/releases/latest/download/`
      });
    }
  }

  public async checkForUpdates(): Promise<UpdateState> {
    if (!app.isPackaged) {
      this.setState({
        status: 'error',
        error: 'DEV_MODE_UNPACKAGED'
      });
      return this.getState();
    }

    const parsed = parseGitHubRepo(this.state.repo);
    if (this.state.repo && !parsed) {
      this.setState({
        status: 'error',
        error: 'INVALID_GITHUB_REPO'
      });
      return this.getState();
    }

    autoUpdater.requestHeaders = {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      Pragma: 'no-cache'
    };

    if (parsed) {
      autoUpdater.setFeedURL({
        provider: 'generic',
        url: `https://github.com/${parsed.owner}/${parsed.repo}/releases/latest/download/`
      });
    }

    try {
      await autoUpdater.checkForUpdates();
    } catch (err) {
      this.setState({
        status: 'error',
        error: err instanceof Error ? err.message.slice(0, 220) : 'CHECK_FAILED'
      });
    }
    return this.getState();
  }

  public async downloadUpdate(): Promise<void> {
    if (!app.isPackaged) return;
    try {
      await autoUpdater.downloadUpdate();
    } catch (err) {
      this.setState({
        status: 'error',
        error: err instanceof Error ? err.message.slice(0, 220) : 'DOWNLOAD_FAILED'
      });
    }
  }

  public quitAndInstall(): void {
    if (!app.isPackaged) return;
    this.beforeQuitInstall?.();
    autoUpdater.quitAndInstall(false, true);
  }
}
