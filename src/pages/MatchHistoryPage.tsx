import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, RefreshCw, Trophy, Wifi, WifiOff } from 'lucide-react';
import { bridge } from '../lib/bridge';
import type { Language, LcuMatchRecord, LcuStatus } from '../types/tft';

interface MatchHistoryPageProps {
  lcuStatus: LcuStatus;
  lang: Language;
  autoAcceptEnabled: boolean;
  onToggleAutoAccept: (enabled: boolean) => void;
}

export const MatchHistoryPage: React.FC<MatchHistoryPageProps> = ({
  lcuStatus,
  lang,
  autoAcceptEnabled,
  onToggleAutoAccept
}) => {
  const [matches, setMatches] = useState<LcuMatchRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMatches = async () => {
    setLoading(true);
    setError(null);
    const res = await bridge.getLcuMatchHistory();
    setMatches(res.matches || []);
    if (res.error) setError(res.error);
    setLoading(false);
  };

  useEffect(() => {
    if (lcuStatus.connected) {
      void loadMatches();
    }
  }, [lcuStatus.connected]);

  const avgPlace =
    matches.length > 0
      ? matches.reduce((sum, m) => sum + m.placement, 0) / matches.length
      : null;
  const top4Pct =
    matches.length > 0
      ? (matches.filter((m) => m.placement <= 4).length / matches.length) * 100
      : null;
  const wins = matches.filter((m) => m.placement === 1).length;

  return (
    <div className="space-y-4">
      {/* LCU Connection Card */}
      <div className="bg-panel border border-borderSubtle rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center border ${
              lcuStatus.connected
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                : 'bg-slate-800 border-borderSubtle text-slate-400'
            }`}
          >
            {lcuStatus.connected ? <Wifi className="w-5 h-5" /> : <WifiOff className="w-5 h-5" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-white text-sm">
                {lcuStatus.connected
                  ? `${lcuStatus.summonerName}${lcuStatus.tagLine ? `#${lcuStatus.tagLine}` : ''}`
                  : lang === 'vi'
                  ? 'Chưa phát hiện League of Legends Client'
                  : 'League of Legends Client Not Detected'}
              </h3>
              {lcuStatus.connected && lcuStatus.phase && (
                <span className="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-500/30 text-[11px] font-semibold text-sky-300">
                  {lcuStatus.phase}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {lcuStatus.connected
                ? lang === 'vi'
                  ? `Kết nối LCU API cục bộ an toàn • Đã tự chấp nhận: ${lcuStatus.autoAcceptCount} trận`
                  : `Safe local LCU API active • Auto-accepted: ${lcuStatus.autoAcceptCount} games`
                : lang === 'vi'
                ? 'Mở Riot / League Client để tự động đồng bộ Lịch sử trận & bật Tự động chấp nhận trận.'
                : 'Launch League Client to automatically sync Match History & enable Auto-Accept Queue.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => onToggleAutoAccept(!autoAcceptEnabled)}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 border transition-all ${
              autoAcceptEnabled
                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                : 'bg-card border-borderSubtle text-slate-300 hover:bg-cardHover'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            {lang === 'vi' ? 'Tự chấp nhận trận' : 'Auto-Accept'}:{' '}
            {autoAcceptEnabled ? (lang === 'vi' ? 'BẬT' : 'ON') : lang === 'vi' ? 'TẮT' : 'OFF'}
          </button>

          <button
            onClick={loadMatches}
            disabled={loading}
            className="px-3.5 py-2 rounded-lg bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            {lang === 'vi' ? 'Làm mới' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      {matches.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-panel border border-borderSubtle rounded-xl p-4">
            <div className="text-xs text-slate-400">{lang === 'vi' ? 'Hạng trung bình' : 'Avg Placement'}</div>
            <div className="text-2xl font-black text-amber-300 mt-1">{avgPlace?.toFixed(2)}</div>
          </div>
          <div className="bg-panel border border-borderSubtle rounded-xl p-4">
            <div className="text-xs text-slate-400">{lang === 'vi' ? 'Tỉ lệ Top 4' : 'Top 4 Rate'}</div>
            <div className="text-2xl font-black text-emerald-400 mt-1">{top4Pct?.toFixed(1)}%</div>
          </div>
          <div className="bg-panel border border-borderSubtle rounded-xl p-4">
            <div className="text-xs text-slate-400">{lang === 'vi' ? 'Số trận Top 1' : 'Top 1 Wins'}</div>
            <div className="text-2xl font-black text-rose-400 mt-1">{wins}</div>
          </div>
        </div>
      )}

      {/* Match List */}
      <div className="space-y-2.5">
        {matches.map((m) => {
          const isWin = m.placement === 1;
          const isTop4 = m.placement <= 4;
          const mins = Math.floor(m.durationSec / 60);
          const secs = m.durationSec % 60;
          return (
            <div
              key={m.matchId}
              className={`bg-panel border rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-4 ${
                isWin
                  ? 'border-amber-400/60'
                  : isTop4
                  ? 'border-emerald-500/40'
                  : 'border-borderSubtle'
              }`}
            >
              <div className="flex items-center gap-3 min-w-[160px]">
                <div
                  className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center font-black ${
                    isWin
                      ? 'bg-amber-400 text-slate-950'
                      : isTop4
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  <span className="text-lg leading-none">#{m.placement}</span>
                  <span className="text-[9px] font-bold">Lv {m.level}</span>
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-100">{m.queueName}</div>
                  <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-0.5">
                    <Clock className="w-3 h-3" />
                    {mins}:{String(secs).padStart(2, '0')} • {new Date(m.timestamp).toLocaleDateString()}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 flex-1">
                {m.units.map((u, idx) => (
                  <span
                    key={`${u.championId}-${idx}`}
                    className="px-2 py-1 rounded-lg bg-canvas border border-borderSubtle text-[11px] text-slate-200"
                  >
                    <span className="text-amber-300 mr-1">{'★'.repeat(u.tier)}</span>
                    {u.name}
                  </span>
                ))}
              </div>
            </div>
          );
        })}

        {matches.length === 0 && (
          <div className="bg-panel border border-borderSubtle rounded-xl p-10 text-center space-y-2">
            <Trophy className="w-9 h-9 text-slate-600 mx-auto" />
            <div className="text-sm font-bold text-slate-300">
              {lcuStatus.connected
                ? lang === 'vi'
                  ? 'Chưa có trận TFT gần đây trong lịch sử Client.'
                  : 'No recent TFT matches found in Client history.'
                : lang === 'vi'
                ? 'Hãy mở League of Legends Client để xem Lịch sử trận đấu trực tiếp'
                : 'Open League of Legends Client to load live Match History'}
            </div>
            {error && error !== 'CLIENT_NOT_CONNECTED' && (
              <p className="text-xs text-rose-400">{error}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
