import React, { useEffect, useRef, useState } from 'react';
import { Circle, FolderOpen, RefreshCw, Square, Trash2, Video } from 'lucide-react';
import { bridge } from '../lib/bridge';
import type { CaptureSourceInfo, Language, SavedRecording } from '../types/tft';

interface RecorderPageProps {
  lang: Language;
}

export const RecorderPage: React.FC<RecorderPageProps> = ({ lang }) => {
  const [sources, setSources] = useState<CaptureSourceInfo[]>([]);
  const [selectedSourceId, setSelectedSourceId] = useState<string>('');
  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [recordings, setRecordings] = useState<SavedRecording[]>([]);
  const [statusMsg, setStatusMsg] = useState<string>('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const videoPreviewRef = useRef<HTMLVideoElement | null>(null);

  const loadSourcesAndFiles = async () => {
    const [srcList, saved] = await Promise.all([bridge.getCaptureSources(), bridge.listRecordings()]);
    setSources(srcList);
    if (srcList.length > 0 && !selectedSourceId) {
      setSelectedSourceId(srcList[0].id);
    }
    setRecordings(saved);
  };

  useEffect(() => {
    void loadSourcesAndFiles();
    return () => {
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
    };
  }, []);

  useEffect(() => {
    if (!recording) return;
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [recording]);

  const startRecording = async () => {
    if (!selectedSourceId) return;
    setStatusMsg('');
    try {
      const constraints = {
        audio: false,
        video: {
          mandatory: {
            chromeMediaSource: 'desktop',
            chromeMediaSourceId: selectedSourceId,
            maxWidth: 1920,
            maxHeight: 1080,
            maxFrameRate: 30
          }
        }
      } as unknown as MediaStreamConstraints;

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      if (videoPreviewRef.current) {
        videoPreviewRef.current.srcObject = stream;
        void videoPreviewRef.current.play();
      }

      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const mr = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      mr.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const buf = await blob.arrayBuffer();
        const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        const saved = await bridge.saveRecording(buf, `TFT_Replay_${stamp}.webm`);
        setStatusMsg(
          lang === 'vi'
            ? `Đã lưu video: ${saved.fileName}`
            : `Saved clip: ${saved.fileName}`
        );
        stream.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
        if (videoPreviewRef.current) videoPreviewRef.current.srcObject = null;
        await loadSourcesAndFiles();
      };

      mediaRecorderRef.current = mr;
      mr.start(1000);
      setElapsedSec(0);
      setRecording(true);
    } catch (err) {
      setStatusMsg(
        lang === 'vi'
          ? `Không thể bắt đầu ghi hình: ${err instanceof Error ? err.message : 'Lỗi thiết bị'}`
          : `Failed to start recording: ${err instanceof Error ? err.message : 'Device error'}`
      );
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const handleDelete = async (filePath: string) => {
    await bridge.deleteRecording(filePath);
    await loadSourcesAndFiles();
  };

  const formatDuration = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-4">
      {/* Control Bar */}
      <div className="bg-panel border border-borderSubtle rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-white flex items-center gap-2">
            <Video className="w-4 h-4 text-rose-400" />
            {lang === 'vi' ? 'Ghi hình trận đấu TFT tích hợp' : 'Built-in TFT Match Recorder'}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {lang === 'vi'
              ? 'Ghi trực tiếp cửa sổ game hoặc màn hình (1080p 30fps, lưu vào Videos\\TacticianStudio) — không cần cài OBS.'
              : 'Capture game window or display directly (1080p 30fps, saved to Videos\\TacticianStudio) — no OBS needed.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadSourcesAndFiles}
            className="px-3 py-2 rounded-lg bg-card hover:bg-cardHover border border-borderSubtle text-xs text-slate-200 flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {lang === 'vi' ? 'Quét cửa sổ' : 'Refresh Sources'}
          </button>
          <button
            onClick={() => bridge.openRecordingsFolder()}
            className="px-3 py-2 rounded-lg bg-card hover:bg-cardHover border border-borderSubtle text-xs text-slate-200 flex items-center gap-1.5"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            {lang === 'vi' ? 'Mở thư mục video' : 'Open Folder'}
          </button>
          {!recording ? (
            <button
              onClick={startRecording}
              disabled={!selectedSourceId}
              className="px-4 py-2 rounded-lg bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-40"
            >
              <Circle className="w-3.5 h-3.5 fill-current" />
              {lang === 'vi' ? 'Bắt đầu ghi' : 'Start Recording'}
            </button>
          ) : (
            <button
              onClick={stopRecording}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5 animate-pulse"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              {lang === 'vi' ? 'Dừng ghi' : 'Stop'} ({formatDuration(elapsedSec)})
            </button>
          )}
        </div>
      </div>

      {statusMsg && (
        <div className="bg-emerald-500/15 border border-emerald-500/30 rounded-xl px-4 py-2.5 text-xs text-emerald-300">
          {statusMsg}
        </div>
      )}

      {/* Source Selection & Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-panel border border-borderSubtle rounded-xl p-3.5 space-y-2.5">
          <div className="text-xs font-bold text-slate-300">
            {lang === 'vi' ? 'Chọn cửa sổ / màn hình cần quay:' : 'Select capture window or screen:'}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[300px] overflow-y-auto pr-1">
            {sources.map((src) => (
              <button
                key={src.id}
                onClick={() => setSelectedSourceId(src.id)}
                className={`rounded-lg border p-1.5 text-left transition-all ${
                  selectedSourceId === src.id
                    ? 'border-rose-500 bg-rose-500/15'
                    : 'border-borderSubtle bg-canvas hover:border-slate-500'
                }`}
              >
                <img
                  src={src.thumbnailDataUrl}
                  alt={src.name}
                  className="w-full aspect-video object-cover rounded bg-black"
                />
                <div className="mt-1.5 text-[11px] font-medium text-slate-200 truncate">
                  {src.isGameLikely && <span className="text-amber-400 mr-1">★</span>}
                  {src.name}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-panel border border-borderSubtle rounded-xl p-3.5 flex flex-col">
          <div className="text-xs font-bold text-slate-300 mb-2">
            {lang === 'vi' ? 'Xem trước trực tiếp' : 'Live Preview'}
          </div>
          <div className="flex-1 bg-black rounded-lg overflow-hidden flex items-center justify-center min-h-[200px]">
            <video ref={videoPreviewRef} muted className="w-full h-full object-contain" />
            {!recording && (
              <span className="text-xs text-slate-500 absolute">
                {lang === 'vi' ? 'Nhấn "Bắt đầu ghi" để quay' : 'Click "Start Recording" to preview'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Saved Recordings */}
      <div className="bg-panel border border-borderSubtle rounded-xl p-4 space-y-2.5">
        <div className="text-xs font-bold text-slate-300 uppercase tracking-wider">
          {lang === 'vi' ? `Video đã lưu (${recordings.length})` : `Saved Recordings (${recordings.length})`}
        </div>
        {recordings.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">
            {lang === 'vi' ? 'Chưa có bản ghi hình nào.' : 'No recordings saved yet.'}
          </p>
        ) : (
          <div className="space-y-2">
            {recordings.map((rec) => (
              <div
                key={rec.filePath}
                className="flex items-center justify-between bg-canvas border border-borderSubtle rounded-lg px-3 py-2 text-xs"
              >
                <div>
                  <div className="font-semibold text-slate-200">{rec.fileName}</div>
                  <div className="text-[11px] text-slate-500">
                    {(rec.sizeBytes / (1024 * 1024)).toFixed(2)} MB •{' '}
                    {new Date(rec.createdAt).toLocaleString()}
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(rec.filePath)}
                  className="p-1.5 rounded-lg bg-card hover:bg-red-500/20 text-slate-400 hover:text-red-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
