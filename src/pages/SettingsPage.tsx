import React, { useState } from 'react';
import {
  CheckCircle2,
  CloudDownload,
  Download,
  Keyboard,
  RefreshCw,
  RotateCw,
  ShieldCheck,
  Unlock
} from 'lucide-react';
import { t } from '../i18n/translations';
import type { AppSettings, Language, UpdateState } from '../types/tft';

interface SettingsPageProps {
  settings: AppSettings;
  updateState: UpdateState;
  onUpdate: (partial: Partial<AppSettings>) => void;
  onCheckUpdates: () => Promise<void>;
  onDownloadUpdate: () => Promise<void>;
  onInstallUpdate: () => Promise<void>;
}

const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}> = ({ checked, onChange, label }) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-canvas/80 border border-borderSubtle hover:border-slate-600 transition-all text-left"
  >
    <span className="text-xs font-medium text-slate-200">{label}</span>
    <span
      className={`w-10 h-5 rounded-full relative transition-colors shrink-0 ${
        checked ? 'bg-rose-500' : 'bg-slate-700'
      }`}
    >
      <span
        className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0.5'
        }`}
      />
    </span>
  </button>
);

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  updateState,
  onUpdate,
  onCheckUpdates,
  onDownloadUpdate,
  onInstallUpdate
}) => {
  const lang: Language = settings.language;
  const [repoDraft, setRepoDraft] = useState(settings.updateRepo || '');

  const handleSaveAndCheck = async () => {
    const cleaned = repoDraft.trim();
    if (cleaned !== (settings.updateRepo || '')) {
      onUpdate({ updateRepo: cleaned });
    }
    await onCheckUpdates();
  };

  const renderUpdateStatusText = () => {
    switch (updateState.status) {
      case 'checking':
        return lang === 'vi' ? 'Đang kiểm tra bản mới trên GitHub Releases...' : 'Checking GitHub Releases...';
      case 'available':
        return lang === 'vi'
          ? `Phát hiện phiên bản mới v${updateState.latestVersion}!`
          : `New version v${updateState.latestVersion} available!`;
      case 'downloading':
        return lang === 'vi'
          ? `Đang tải v${updateState.latestVersion || ''}: ${updateState.progressPercent ?? 0}%`
          : `Downloading v${updateState.latestVersion || ''}: ${updateState.progressPercent ?? 0}%`;
      case 'downloaded':
        return lang === 'vi'
          ? `Đã tải xong v${updateState.latestVersion} — sẵn sàng khởi động lại để cài!`
          : `Downloaded v${updateState.latestVersion} — ready to restart and install!`;
      case 'not-available':
        return lang === 'vi'
          ? `Bạn đang dùng phiên bản mới nhất (v${updateState.currentVersion}).`
          : `You are on the latest version (v${updateState.currentVersion}).`;
      case 'error':
        if (updateState.error === 'DEV_MODE_UNPACKAGED') {
          return lang === 'vi'
            ? 'Auto-Update chỉ hoạt động trên bản đã cài đặt (.exe Setup), không chạy ở chế độ dev.'
            : 'Auto-Update only runs in the installed Windows Setup (.exe), not unpackaged dev mode.';
        }
        if (updateState.error === 'INVALID_GITHUB_REPO') {
          return lang === 'vi'
            ? 'Định dạng GitHub Repo chưa đúng — hãy nhập dạng "username/ten-repo".'
            : 'Invalid GitHub repo format — use "username/repo-name".';
        }
        return lang === 'vi'
          ? `Không kiểm tra được cập nhật: ${updateState.error || 'Chưa cấu hình GitHub Repo hoặc chưa có Release.'}`
          : `Update check failed: ${updateState.error || 'Repo not configured or no release published.'}`;
      default:
        return lang === 'vi'
          ? `Phiên bản hiện tại: v${updateState.currentVersion}`
          : `Current version: v${updateState.currentVersion}`;
    }
  };

  return (
    <div className="space-y-4 max-w-5xl mx-auto pb-8">
      {/* Section 1: Application Settings */}
      <section className="bg-panel border border-borderSubtle rounded-xl p-5 space-y-4">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
          {t(lang, 'settingsAppTitle')}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {/* Language */}
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-canvas/80 border border-borderSubtle">
            <span className="text-xs font-medium text-slate-200">{t(lang, 'settingsLanguage')}</span>
            <select
              value={settings.language}
              onChange={(e) => onUpdate({ language: e.target.value as Language })}
              className="bg-card border border-borderSubtle rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-rose-500"
            >
              <option value="vi">Tiếng Việt</option>
              <option value="en">English</option>
            </select>
          </div>

          <ToggleSwitch
            label={t(lang, 'settingsStartup')}
            checked={settings.launchAtStartup}
            onChange={(v) => onUpdate({ launchAtStartup: v })}
          />
          <ToggleSwitch
            label={t(lang, 'settingsAnimations')}
            checked={settings.inGameAnimations}
            onChange={(v) => onUpdate({ inGameAnimations: v })}
          />
          <div className="md:col-span-2">
            <ToggleSwitch
              label={t(lang, 'settingsWindowMode')}
              checked={settings.overlayWindowMode}
              onChange={(v) => onUpdate({ overlayWindowMode: v })}
            />
          </div>
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-canvas/80 border border-borderSubtle">
            <span className="text-xs font-medium text-slate-200">{t(lang, 'settingsOverlayOpacity')}</span>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={0.4}
                max={1}
                step={0.05}
                value={settings.overlayOpacity}
                onChange={(e) => onUpdate({ overlayOpacity: Number(e.target.value) })}
                className="w-20 accent-rose-500"
              />
              <span className="text-xs font-bold text-rose-300 w-9 text-right">
                {Math.round(settings.overlayOpacity * 100)}%
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Game Features */}
      <section className="bg-panel border border-borderSubtle rounded-xl p-5 space-y-4">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
          {t(lang, 'settingsGameTitle')}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <ToggleSwitch
            label={t(lang, 'settingsAutoAccept')}
            checked={settings.autoAcceptQueue}
            onChange={(v) => onUpdate({ autoAcceptQueue: v })}
          />
          <ToggleSwitch
            label={
              lang === 'vi'
                ? 'Tự động phát hiện Lõi / Đồ / Shop (Auto-Watch)'
                : 'Real-Time Auto-Watch (Augments / Items / Shop)'
            }
            checked={settings.autoWatchScreen}
            onChange={(v) => onUpdate({ autoWatchScreen: v })}
          />
          <ToggleSwitch
            label={
              lang === 'vi'
                ? 'Hiện bảng Ghép đồ nhanh góc dưới trái'
                : 'Show Bottom-Left Quick Item Cheat Sheet'
            }
            checked={settings.showItemCheatSheet}
            onChange={(v) => onUpdate({ showItemCheatSheet: v })}
          />
          <ToggleSwitch
            label={t(lang, 'settingsShopHint')}
            checked={settings.shopCardHint}
            onChange={(v) => onUpdate({ shopCardHint: v })}
          />
          <ToggleSwitch
            label={t(lang, 'settingsMatchHistory')}
            checked={settings.matchHistoryEnabled}
            onChange={(v) => onUpdate({ matchHistoryEnabled: v })}
          />
          <ToggleSwitch
            label={t(lang, 'settingsArtifactRankings')}
            checked={settings.artifactRadiantRankings}
            onChange={(v) => onUpdate({ artifactRadiantRankings: v })}
          />
          <ToggleSwitch
            label={t(lang, 'settingsAugmentData')}
            checked={settings.augmentDataEnabled}
            onChange={(v) => onUpdate({ augmentDataEnabled: v })}
          />
          <ToggleSwitch
            label={t(lang, 'settingsArtifactMatcher')}
            checked={settings.artifactCompMatcher}
            onChange={(v) => onUpdate({ artifactCompMatcher: v })}
          />
        </div>
      </section>

      {/* Section 3: Advanced Features — 100% Free & Unlocked */}
      <section className="bg-panel border border-emerald-500/35 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
            <Unlock className="w-4 h-4" />
            {t(lang, 'settingsMoreTitle')}
          </h3>
          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold">
            {t(lang, 'settingsUnlockedCount')}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <ToggleSwitch
            label={t(lang, 'settingsMark3Star')}
            checked={settings.mark3Star}
            onChange={(v) => onUpdate({ mark3Star: v })}
          />
          <ToggleSwitch
            label={t(lang, 'settingsAlert3Star')}
            checked={settings.alert3Star}
            onChange={(v) => onUpdate({ alert3Star: v })}
          />
          <ToggleSwitch
            label={t(lang, 'settingsPoolTracker')}
            checked={settings.poolTracker}
            onChange={(v) => onUpdate({ poolTracker: v })}
          />
          <ToggleSwitch
            label={t(lang, 'settingsSmartArtifact')}
            checked={settings.smartArtifactMatcher}
            onChange={(v) => onUpdate({ smartArtifactMatcher: v })}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-3">
            <ToggleSwitch
              label={t(lang, 'settingsAlert3StarSound')}
              checked={settings.alert3StarSound}
              onChange={(v) => onUpdate({ alert3StarSound: v })}
            />
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-canvas border border-borderSubtle text-xs">
              <span className="text-slate-300">
                {lang === 'vi' ? 'Ngưỡng cảnh báo 3★:' : '3★ Alert Threshold:'}
              </span>
              <select
                value={settings.alert3StarThreshold}
                onChange={(e) => onUpdate({ alert3StarThreshold: Number(e.target.value) })}
                className="bg-card border border-borderSubtle rounded px-2 py-0.5 text-amber-300 font-bold"
              >
                {[5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    ≥ {n} {lang === 'vi' ? 'bản sao' : 'copies'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500/20 to-teal-500/10 border border-emerald-500/35 text-xs text-emerald-200 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            {t(lang, 'settingsAllUnlockedBanner')}
          </div>
        </div>
      </section>

      {/* Section 4: Global Hotkeys */}
      <section className="bg-panel border border-borderSubtle rounded-xl p-5 space-y-4">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <Keyboard className="w-4 h-4" />
          {t(lang, 'settingsHotkeysTitle')}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          {(
            [
              ['hotkeyToggleOverlay', t(lang, 'hotkeyOverlayLabel')],
              ['hotkeyScanScreen', lang === 'vi' ? 'Quét Lõi / Tạo Tác / Shop (OCR)' : 'Scan Augments / Items / Shop (OCR)'],
              ['hotkeyShowMain', t(lang, 'hotkeyMainLabel')],
              ['hotkeyArtifactMatcher', t(lang, 'hotkeyArtifactLabel')],
              ['hotkeyToggleLock', t(lang, 'hotkeyLockLabel')]
            ] as const
          ).map(([key, label]) => (
            <div
              key={key}
              className="bg-canvas border border-borderSubtle rounded-xl p-3 space-y-1.5"
            >
              <div className="text-[11px] text-slate-400">{label}</div>
              <input
                value={settings[key]}
                onChange={(e) => onUpdate({ [key]: e.target.value })}
                className="w-full bg-card border border-borderSubtle rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-amber-300 focus:outline-none focus:border-rose-500"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Section 5: Auto-Update via GitHub Releases */}
      <section className="bg-panel border border-sky-500/35 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
            <CloudDownload className="w-4 h-4" />
            {lang === 'vi' ? 'CẬP NHẬT TỰ ĐỘNG (GITHUB RELEASES)' : 'AUTO-UPDATE (GITHUB RELEASES)'}
          </h3>
          <span className="px-2.5 py-0.5 rounded-full bg-sky-500/15 border border-sky-500/35 text-sky-300 text-[11px] font-bold">
            v{updateState.currentVersion}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <ToggleSwitch
            label={lang === 'vi' ? 'Đồng bộ MetaTFT tự động theo thời gian thực' : 'Real-time MetaTFT auto-sync'}
            checked={settings.autoSyncMeta}
            onChange={(v) => onUpdate({ autoSyncMeta: v })}
          />
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-canvas/80 border border-borderSubtle">
            <span className="text-xs font-medium text-slate-200">
              {lang === 'vi' ? 'Chu kỳ đồng bộ MetaTFT' : 'MetaTFT Sync Interval'}
            </span>
            <select
              value={settings.metaSyncIntervalMin}
              onChange={(e) => onUpdate({ metaSyncIntervalMin: Number(e.target.value) })}
              className="bg-card border border-borderSubtle rounded-lg px-2.5 py-1 text-xs text-emerald-300 font-bold"
            >
              <option value={5}>5 {lang === 'vi' ? 'phút' : 'min'}</option>
              <option value={10}>10 {lang === 'vi' ? 'phút' : 'min'}</option>
              <option value={30}>30 {lang === 'vi' ? 'phút' : 'min'}</option>
            </select>
          </div>
          <ToggleSwitch
            label={lang === 'vi' ? 'Tự động kiểm tra cập nhật app (GitHub)' : 'Auto-check app updates (GitHub)'}
            checked={settings.autoCheckUpdates}
            onChange={(v) => onUpdate({ autoCheckUpdates: v })}
          />
          <ToggleSwitch
            label={lang === 'vi' ? 'Tự động tải bản cập nhật app ở nền' : 'Auto-download app updates'}
            checked={settings.autoDownloadUpdates}
            onChange={(v) => onUpdate({ autoDownloadUpdates: v })}
          />
        </div>

        <div className="bg-canvas border border-borderSubtle rounded-xl p-3.5 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex-1 min-w-[240px]">
              <label className="block text-[11px] text-slate-400 mb-1">
                {lang === 'vi'
                  ? 'GitHub Repository (dạng username/ten-repo hoặc link https://github.com/...)'
                  : 'GitHub Repository (owner/repo or https://github.com/owner/repo)'}
              </label>
              <input
                value={repoDraft}
                onChange={(e) => setRepoDraft(e.target.value)}
                onBlur={() => onUpdate({ updateRepo: repoDraft.trim() })}
                placeholder="vd: ten-github-cua-ban/tactician-studio"
                className="w-full bg-card border border-borderSubtle rounded-lg px-3 py-1.5 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
              />
            </div>

            <div className="flex items-center gap-2 pt-4">
              <button
                type="button"
                onClick={handleSaveAndCheck}
                disabled={updateState.status === 'checking' || updateState.status === 'downloading'}
                className="px-3.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-600 text-slate-950 font-bold text-xs flex items-center gap-1.5 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${updateState.status === 'checking' ? 'animate-spin' : ''}`} />
                {lang === 'vi' ? 'Kiểm tra cập nhật' : 'Check Now'}
              </button>

              {updateState.status === 'available' && (
                <button
                  type="button"
                  onClick={() => onDownloadUpdate()}
                  className="px-3.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  {lang === 'vi' ? 'Tải ngay' : 'Download'}
                </button>
              )}

              {updateState.status === 'downloaded' && (
                <button
                  type="button"
                  onClick={() => onInstallUpdate()}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-xs flex items-center gap-1.5"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  {lang === 'vi' ? 'Khởi động lại & Cài đặt' : 'Restart & Install'}
                </button>
              )}
            </div>
          </div>

          {updateState.status === 'downloading' && (
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                style={{ width: `${updateState.progressPercent ?? 0}%` }}
                className="h-full bg-gradient-to-r from-sky-400 to-rose-500 transition-all"
              />
            </div>
          )}

          <div
            className={`text-xs ${
              updateState.status === 'error'
                ? 'text-amber-300'
                : updateState.status === 'downloaded' || updateState.status === 'not-available'
                ? 'text-emerald-300'
                : 'text-slate-300'
            }`}
          >
            {renderUpdateStatusText()}
          </div>
        </div>
      </section>

      {/* Vanguard Safety Footer */}
      <div className="bg-emerald-950/25 border border-emerald-500/30 rounded-xl p-4 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
        <div>
          <div className="text-xs font-bold text-emerald-300">{t(lang, 'safeNoteTitle')}</div>
          <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{t(lang, 'safeNoteDesc')}</p>
        </div>
      </div>
    </div>
  );
};
