import { spawn } from 'node:child_process';
import type { ChildProcessWithoutNullStreams } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export interface OcrLineBox {
  text: string;
  xRatio: number; // 0..1 horizontal center on image
  yRatio: number; // 0..1 vertical center on image
}

export interface ScreenScanResult {
  ok: boolean;
  lines: OcrLineBox[];
  durationMs: number;
  source?: 'manual' | 'auto';
  error?: string;
}

const OCR_DAEMON_PS_SCRIPT = `
$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Add-Type -AssemblyName System.Runtime.WindowsRuntime

$null = [Windows.Storage.Streams.IRandomAccessStream, Windows.Storage.Streams, ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics.Imaging, ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.SoftwareBitmap, Windows.Graphics.Imaging, ContentType=WindowsRuntime]
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType=WindowsRuntime]
$null = [Windows.Media.Ocr.OcrResult, Windows.Foundation, ContentType=WindowsRuntime]
$null = [Windows.Globalization.Language, Windows.Globalization, ContentType=WindowsRuntime]

$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1'
})[0]

function Await($WinRtTask, $ResultType) {
  $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
  $netTask = $asTask.Invoke($null, @($WinRtTask))
  $netTask.Wait(-1) | Out-Null
  return $netTask.Result
}

$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
if ($null -eq $engine) {
  $langs = [Windows.Media.Ocr.OcrEngine]::AvailableRecognizerLanguages
  if ($langs.Count -gt 0) {
    $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($langs[0])
  }
}

Write-Output 'OCR_READY'

while ($true) {
  $imgPath = [Console]::In.ReadLine()
  if ($null -eq $imgPath) { break }
  $imgPath = $imgPath.Trim()
  if ($imgPath -eq '' -or $imgPath -eq '__EXIT__') {
    if ($imgPath -eq '__EXIT__') { break }
    continue
  }

  if ($null -eq $engine) {
    Write-Output 'OCR_JSON:{"ok":false,"error":"NO_OCR_ENGINE","lines":[]}'
    continue
  }

  $fs = $null
  $softBmp = $null
  try {
    $fullPath = [System.IO.Path]::GetFullPath($imgPath)
    $fs = [System.IO.File]::OpenRead($fullPath)
    $stream = [System.IO.WindowsRuntimeStreamExtensions]::AsRandomAccessStream($fs)
    $decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
    $softBmp = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
    $w = [double]$decoder.PixelWidth
    $h = [double]$decoder.PixelHeight
    $fs.Dispose()
    $fs = $null

    $ocrResult = Await ($engine.RecognizeAsync($softBmp)) ([Windows.Media.Ocr.OcrResult])
    $softBmp.Dispose()
    $softBmp = $null

    $outLines = @()
    foreach ($line in $ocrResult.Lines) {
      $words = $line.Words
      if ($words.Count -eq 0) { continue }
      $minX = 999999.0; $maxX = 0.0; $minY = 999999.0; $maxY = 0.0
      foreach ($wd in $words) {
        $r = $wd.BoundingRect
        if ($r.X -lt $minX) { $minX = $r.X }
        if (($r.X + $r.Width) -gt $maxX) { $maxX = $r.X + $r.Width }
        if ($r.Y -lt $minY) { $minY = $r.Y }
        if (($r.Y + $r.Height) -gt $maxY) { $maxY = $r.Y + $r.Height }
      }
      $outLines += @{
        text = $line.Text
        xRatio = [Math]::Round((($minX + $maxX) / 2.0) / $w, 4)
        yRatio = [Math]::Round((($minY + $maxY) / 2.0) / $h, 4)
      }
    }

    $payload = @{ ok = $true; lines = $outLines }
    Write-Output ('OCR_JSON:' + ($payload | ConvertTo-Json -Depth 4 -Compress))
  } catch {
    if ($null -ne $fs) { try { $fs.Dispose() } catch {} }
    if ($null -ne $softBmp) { try { $softBmp.Dispose() } catch {} }
    $errPayload = @{ ok = $false; error = $_.Exception.Message; lines = @() }
    Write-Output ('OCR_JSON:' + ($errPayload | ConvertTo-Json -Depth 3 -Compress))
  }
}
`;

interface PendingJob {
  imgPath: string;
  started: number;
  resolve: (res: ScreenScanResult) => void;
  timer?: NodeJS.Timeout;
}

class PersistentWindowsOcrWorker {
  private proc: ChildProcessWithoutNullStreams | null = null;
  private ready = false;
  private stdoutBuf = '';
  private queue: PendingJob[] = [];
  private activeJob: PendingJob | null = null;
  private disposed = false;

  public warmup(): void {
    if (process.platform !== 'win32' || this.disposed) return;
    this.ensureProcess();
  }

  public dispose(): void {
    this.disposed = true;
    this.failAllPending('WORKER_DISPOSED');
    if (this.proc) {
      try {
        this.proc.stdin.write('__EXIT__\n');
      } catch {
        // ignore
      }
      try {
        this.proc.kill();
      } catch {
        // ignore
      }
      this.proc = null;
    }
    this.ready = false;
  }

  public scanImageFile(imgPath: string): Promise<ScreenScanResult> {
    const started = Date.now();
    if (process.platform !== 'win32') {
      return Promise.resolve({ ok: false, lines: [], durationMs: 0, error: 'WINDOWS_ONLY' });
    }
    if (this.disposed) {
      return Promise.resolve({ ok: false, lines: [], durationMs: 0, error: 'WORKER_DISPOSED' });
    }

    return new Promise((resolve) => {
      this.queue.push({ imgPath, started, resolve });
      this.ensureProcess();
      this.pumpQueue();
    });
  }

  private ensureProcess(): void {
    if (this.proc && !this.proc.killed && this.proc.exitCode === null) return;

    const scriptPath = path.join(os.tmpdir(), 'tactician_ocr_daemon_v3.ps1');
    try {
      fs.writeFileSync(scriptPath, OCR_DAEMON_PS_SCRIPT, 'utf8');
    } catch (err) {
      this.failAllPending(err instanceof Error ? err.message : 'SCRIPT_WRITE_FAILED');
      return;
    }

    const psExe = path.join(
      process.env.SystemRoot || 'C:\\Windows',
      'System32',
      'WindowsPowerShell',
      'v1.0',
      'powershell.exe'
    );

    this.ready = false;
    this.stdoutBuf = '';

    const child = spawn(
      psExe,
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', scriptPath],
      { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] }
    );
    this.proc = child;

    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      this.stdoutBuf += chunk;
      let idx: number;
      while ((idx = this.stdoutBuf.indexOf('\n')) !== -1) {
        const line = this.stdoutBuf.slice(0, idx).replace(/\r$/, '').trim();
        this.stdoutBuf = this.stdoutBuf.slice(idx + 1);
        this.handleOutputLine(line);
      }
    });

    child.on('exit', () => {
      if (this.proc === child) {
        this.proc = null;
        this.ready = false;
      }
      if (this.activeJob) {
        const job = this.activeJob;
        this.activeJob = null;
        if (job.timer) clearTimeout(job.timer);
        job.resolve({
          ok: false,
          lines: [],
          durationMs: Date.now() - job.started,
          error: 'OCR_WORKER_EXITED'
        });
      }
      if (this.queue.length > 0 && !this.disposed) {
        this.ensureProcess();
      }
    });

    child.on('error', (err) => {
      this.failAllPending(err.message);
    });
  }

  private handleOutputLine(line: string): void {
    if (!line) return;
    if (line === 'OCR_READY') {
      this.ready = true;
      this.pumpQueue();
      return;
    }

    const marker = 'OCR_JSON:';
    const pos = line.indexOf(marker);
    if (pos === -1 || !this.activeJob) return;

    const job = this.activeJob;
    this.activeJob = null;
    if (job.timer) clearTimeout(job.timer);

    const durationMs = Date.now() - job.started;
    try {
      const parsed = JSON.parse(line.slice(pos + marker.length)) as {
        ok?: boolean;
        lines?: OcrLineBox[] | OcrLineBox;
        error?: string;
      };
      const lines = Array.isArray(parsed.lines)
        ? parsed.lines
        : parsed.lines
        ? [parsed.lines]
        : [];
      job.resolve({
        ok: Boolean(parsed.ok),
        lines,
        durationMs,
        error: parsed.error
      });
    } catch {
      job.resolve({
        ok: false,
        lines: [],
        durationMs,
        error: 'OCR_JSON_PARSE_ERROR'
      });
    }

    this.pumpQueue();
  }

  private pumpQueue(): void {
    if (!this.ready || this.activeJob || this.queue.length === 0 || !this.proc) return;
    const job = this.queue.shift()!;
    this.activeJob = job;

    job.timer = setTimeout(() => {
      if (this.activeJob === job) {
        this.activeJob = null;
        job.resolve({
          ok: false,
          lines: [],
          durationMs: Date.now() - job.started,
          error: 'OCR_TIMEOUT'
        });
        // Recycle hung worker
        if (this.proc) {
          try {
            this.proc.kill();
          } catch {
            // ignore
          }
          this.proc = null;
          this.ready = false;
        }
        if (this.queue.length > 0 && !this.disposed) {
          this.ensureProcess();
        }
      }
    }, 8000);

    try {
      this.proc.stdin.write(`${job.imgPath}\n`, 'utf8');
    } catch (err) {
      if (job.timer) clearTimeout(job.timer);
      this.activeJob = null;
      job.resolve({
        ok: false,
        lines: [],
        durationMs: Date.now() - job.started,
        error: err instanceof Error ? err.message : 'OCR_STDIN_WRITE_FAILED'
      });
    }
  }

  private failAllPending(error: string): void {
    if (this.activeJob) {
      const job = this.activeJob;
      this.activeJob = null;
      if (job.timer) clearTimeout(job.timer);
      job.resolve({ ok: false, lines: [], durationMs: Date.now() - job.started, error });
    }
    while (this.queue.length > 0) {
      const job = this.queue.shift()!;
      job.resolve({ ok: false, lines: [], durationMs: Date.now() - job.started, error });
    }
  }
}

export const windowsOcrWorker = new PersistentWindowsOcrWorker();

export function ocrImageFileWithWindowsOcr(imgPath: string): Promise<ScreenScanResult> {
  return windowsOcrWorker.scanImageFile(imgPath);
}
