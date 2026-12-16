import { execFile } from 'node:child_process';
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
  error?: string;
}

const OCR_FILE_PS_SCRIPT = `
param([string]$ImgPath)
$ErrorActionPreference = 'Stop'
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

$fullPath = [System.IO.Path]::GetFullPath($ImgPath)
$fs = [System.IO.File]::OpenRead($fullPath)
$stream = [System.IO.WindowsRuntimeStreamExtensions]::AsRandomAccessStream($fs)
$decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
$softBmp = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
$w = [double]$decoder.PixelWidth
$h = [double]$decoder.PixelHeight
$fs.Dispose()

$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
if ($null -eq $engine) {
  $langs = [Windows.Media.Ocr.OcrEngine]::AvailableRecognizerLanguages
  if ($langs.Count -gt 0) {
    $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($langs[0])
  }
}
if ($null -eq $engine) {
  Write-Output '{"ok":false,"error":"NO_OCR_ENGINE","lines":[]}'
  exit 0
}

$ocrResult = Await ($engine.RecognizeAsync($softBmp)) ([Windows.Media.Ocr.OcrResult])
$softBmp.Dispose()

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
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Write-Output ($payload | ConvertTo-Json -Depth 4 -Compress)
`;

export function ocrImageFileWithWindowsOcr(imgPath: string): Promise<ScreenScanResult> {
  const started = Date.now();
  return new Promise((resolve) => {
    if (process.platform !== 'win32') {
      return resolve({ ok: false, lines: [], durationMs: 0, error: 'WINDOWS_ONLY' });
    }

    const scriptPath = path.join(os.tmpdir(), 'tactician_ocr_file_v2.ps1');
    try {
      fs.writeFileSync(scriptPath, OCR_FILE_PS_SCRIPT, 'utf8');
    } catch (err) {
      return resolve({
        ok: false,
        lines: [],
        durationMs: Date.now() - started,
        error: err instanceof Error ? err.message : 'SCRIPT_WRITE_FAILED'
      });
    }

    const psExe = path.join(
      process.env.SystemRoot || 'C:\\Windows',
      'System32',
      'WindowsPowerShell',
      'v1.0',
      'powershell.exe'
    );

    execFile(
      psExe,
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', scriptPath, '-ImgPath', imgPath],
      { windowsHide: true, timeout: 12000, maxBuffer: 4 * 1024 * 1024, encoding: 'utf8' },
      (err, stdout) => {
        const durationMs = Date.now() - started;
        if (err) {
          return resolve({ ok: false, lines: [], durationMs, error: err.message });
        }

        const raw = (stdout || '').trim();
        const jsonStart = raw.indexOf('{');
        if (jsonStart === -1) {
          return resolve({ ok: false, lines: [], durationMs, error: 'EMPTY_OCR_OUTPUT' });
        }

        try {
          const parsed = JSON.parse(raw.slice(jsonStart)) as {
            ok?: boolean;
            lines?: OcrLineBox[] | OcrLineBox;
            error?: string;
          };
          const lines = Array.isArray(parsed.lines)
            ? parsed.lines
            : parsed.lines
            ? [parsed.lines]
            : [];
          resolve({
            ok: Boolean(parsed.ok),
            lines,
            durationMs,
            error: parsed.error
          });
        } catch {
          resolve({ ok: false, lines: [], durationMs, error: 'OCR_JSON_PARSE_ERROR' });
        }
      }
    );
  });
}
