import fs from 'node:fs';
import https from 'node:https';
import { execFile } from 'node:child_process';
import type { LcuMatchRecord, LcuStatus } from '../src/types/tft';

interface LcuCredentials {
  port: number;
  password: string;
  protocol: string;
}

const COMMON_LOCKFILES = [
  'C:\\Riot Games\\League of Legends\\lockfile',
  'D:\\Riot Games\\League of Legends\\lockfile',
  'E:\\Riot Games\\League of Legends\\lockfile',
  'C:\\Program Files\\Riot Games\\League of Legends\\lockfile'
];

function parseLockfile(content: string): LcuCredentials | null {
  const parts = content.trim().split(':');
  if (parts.length < 5) return null;
  const port = Number(parts[2]);
  const password = parts[3];
  const protocol = parts[4] || 'https';
  if (!Number.isFinite(port) || !password) return null;
  return { port, password, protocol };
}

function findCredentialsFromLockfile(): LcuCredentials | null {
  for (const lf of COMMON_LOCKFILES) {
    try {
      if (fs.existsSync(lf)) {
        const raw = fs.readFileSync(lf, 'utf8');
        const creds = parseLockfile(raw);
        if (creds) return creds;
      }
    } catch {
      // Ignore locked or inaccessible paths
    }
  }
  return null;
}

function findCredentialsFromProcess(): Promise<LcuCredentials | null> {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') return resolve(null);
    execFile(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        "(Get-CimInstance Win32_Process -Filter \"Name='LeagueClientUx.exe'\" -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty CommandLine)"
      ],
      { windowsHide: true, timeout: 3000 },
      (err, stdout) => {
        if (err || !stdout) return resolve(null);
        const portMatch = stdout.match(/--app-port=(\d+)/);
        const tokenMatch = stdout.match(/--remoting-auth-token=([\w-]+)/);
        if (portMatch && tokenMatch) {
          resolve({
            port: Number(portMatch[1]),
            password: tokenMatch[1],
            protocol: 'https'
          });
        } else {
          resolve(null);
        }
      }
    );
  });
}

function lcuRequest<T = unknown>(
  creds: LcuCredentials,
  method: 'GET' | 'POST',
  endpoint: string
): Promise<T> {
  return new Promise((resolve, reject) => {
    const auth = Buffer.from(`riot:${creds.password}`).toString('base64');
    const req = https.request(
      {
        hostname: '127.0.0.1',
        port: creds.port,
        path: endpoint,
        method,
        rejectUnauthorized: false,
        timeout: 3000,
        headers: {
          Authorization: `Basic ${auth}`,
          Accept: 'application/json'
        }
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (c: Buffer) => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          if (!res.statusCode || res.statusCode >= 400) {
            return reject(new Error(`LCU HTTP ${res.statusCode}`));
          }
          if (!text.trim()) return resolve(undefined as T);
          try {
            resolve(JSON.parse(text) as T);
          } catch {
            resolve(text as T);
          }
        });
      }
    );
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy(new Error('LCU timeout'));
    });
    req.end();
  });
}

export class LcuMonitor {
  private creds: LcuCredentials | null = null;
  private timer: NodeJS.Timeout | null = null;
  private autoAcceptEnabled = false;
  private lastAcceptedAt = 0;
  private currentPuuid: string | null = null;
  private status: LcuStatus = { connected: false, autoAcceptCount: 0 };
  private onStatusChange: (status: LcuStatus) => void;

  constructor(onStatusChange: (status: LcuStatus) => void) {
    this.onStatusChange = onStatusChange;
  }

  public setAutoAccept(enabled: boolean): void {
    this.autoAcceptEnabled = enabled;
  }

  public getStatus(): LcuStatus {
    return { ...this.status };
  }

  public start(): void {
    if (this.timer) return;
    void this.poll();
    this.timer = setInterval(() => {
      void this.poll();
    }, 1500);
  }

  public stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private async ensureCredentials(): Promise<LcuCredentials | null> {
    if (this.creds) return this.creds;
    const fromFile = findCredentialsFromLockfile();
    if (fromFile) {
      this.creds = fromFile;
      return fromFile;
    }
    const fromProc = await findCredentialsFromProcess();
    if (fromProc) {
      this.creds = fromProc;
      return fromProc;
    }
    return null;
  }

  private emitStatus(next: LcuStatus): void {
    const changed =
      next.connected !== this.status.connected ||
      next.summonerName !== this.status.summonerName ||
      next.phase !== this.status.phase ||
      next.autoAcceptCount !== this.status.autoAcceptCount;
    this.status = next;
    if (changed) {
      this.onStatusChange({ ...this.status });
    }
  }

  private async poll(): Promise<void> {
    const creds = await this.ensureCredentials();
    if (!creds) {
      this.currentPuuid = null;
      this.emitStatus({
        connected: false,
        autoAcceptCount: this.status.autoAcceptCount
      });
      return;
    }

    try {
      const [summoner, phase] = await Promise.all([
        lcuRequest<{ gameName?: string; displayName?: string; tagLine?: string; puuid?: string }>(
          creds,
          'GET',
          '/lol-summoner/v1/current-summoner'
        ),
        lcuRequest<string>(creds, 'GET', '/lol-gameflow/v1/gameflow-phase').catch(() => 'None')
      ]);

      this.currentPuuid = summoner?.puuid || null;
      let acceptCount = this.status.autoAcceptCount;

      if (this.autoAcceptEnabled && phase === 'ReadyCheck' && Date.now() - this.lastAcceptedAt > 4000) {
        try {
          await lcuRequest(creds, 'POST', '/lol-matchmaking/v1/ready-check/accept');
          this.lastAcceptedAt = Date.now();
          acceptCount += 1;
        } catch {
          // Ready check may have already closed
        }
      }

      this.emitStatus({
        connected: true,
        summonerName: summoner?.gameName || summoner?.displayName || 'Summoner',
        tagLine: summoner?.tagLine || '',
        phase: typeof phase === 'string' ? phase : 'None',
        autoAcceptCount: acceptCount
      });
    } catch {
      this.creds = null;
      this.currentPuuid = null;
      this.emitStatus({
        connected: false,
        autoAcceptCount: this.status.autoAcceptCount
      });
    }
  }

  public async fetchTftMatchHistory(): Promise<{ matches: LcuMatchRecord[]; error?: string }> {
    const creds = await this.ensureCredentials();
    if (!creds || !this.currentPuuid) {
      return { matches: [], error: 'CLIENT_NOT_CONNECTED' };
    }

    try {
      const raw = await lcuRequest<{
        games?: Array<{
          json?: {
            gameId?: number;
            game_datetime?: number;
            game_length?: number;
            tft_game_type?: string;
            participants?: Array<{
              puuid?: string;
              placement?: number;
              level?: number;
              units?: Array<{ character_id?: string; tier?: number; rarity?: number }>;
              traits?: Array<{ name?: string; num_units?: number; style?: number }>;
            }>;
          };
        }>;
      }>(creds, 'GET', `/lol-match-history/v1/products/tft/${this.currentPuuid}/matches?begin=0&count=15`);

      const games = raw?.games || [];
      const matches: LcuMatchRecord[] = [];

      for (const g of games) {
        const j = g.json;
        if (!j || !Array.isArray(j.participants)) continue;
        const me = j.participants.find((p) => p.puuid === this.currentPuuid) || j.participants[0];
        if (!me) continue;

        matches.push({
          matchId: String(j.gameId || j.game_datetime || Math.random()),
          timestamp: j.game_datetime || Date.now(),
          placement: me.placement || 8,
          level: me.level || 8,
          queueName: j.tft_game_type === 'standard' ? 'Ranked / Normal TFT' : j.tft_game_type || 'TFT',
          durationSec: Math.round(j.game_length || 1800),
          units: (me.units || []).map((u) => {
            const rawId = u.character_id || 'Unknown';
            const clean = rawId.replace(/^TFT\d+_/i, '');
            return {
              championId: clean.toLowerCase(),
              name: clean,
              tier: u.tier || 1,
              rarity: (u.rarity ?? 0) + 1
            };
          }),
          traits: (me.traits || [])
            .filter((tr) => (tr.style || 0) > 0)
            .sort((a, b) => (b.style || 0) - (a.style || 0))
            .map((tr) => ({
              name: (tr.name || '').replace(/^TFT\d+_/i, ''),
              numUnits: tr.num_units || 0,
              style: tr.style || 0
            }))
        });
      }

      return { matches };
    } catch (err) {
      return {
        matches: [],
        error: err instanceof Error ? err.message : 'FETCH_FAILED'
      };
    }
  }
}
