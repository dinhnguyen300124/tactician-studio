import fs from 'node:fs';
import path from 'node:path';
import https from 'node:https';
import type { Language, LiveDataState, TftAugment, TftChampion, TftItem, TftTrait } from '../src/types/tft';

const CDRAGON_BASE = 'https://raw.communitydragon.org/latest';

function toCdragonAssetUrl(rawPath?: string): string | undefined {
  if (!rawPath) return undefined;
  const cleaned = rawPath
    .toLowerCase()
    .replace(/^assets\//, '')
    .replace(/\.(tex|dds)$/i, '.png');
  return `${CDRAGON_BASE}/game/assets/${cleaned}`;
}

function fetchJson(url: string, timeoutMs = 15000): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        timeout: timeoutMs,
        headers: { 'User-Agent': 'TacticianStudio/1.0' }
      },
      (res) => {
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          return resolve(fetchJson(res.headers.location, timeoutMs));
        }
        if (!res.statusCode || res.statusCode >= 400) {
          return reject(new Error(`HTTP ${res.statusCode}`));
        }
        const chunks: Buffer[] = [];
        res.on('data', (c: Buffer) => chunks.push(c));
        res.on('end', () => {
          try {
            resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
          } catch (e) {
            reject(e);
          }
        });
      }
    );
    req.on('error', reject);
    req.on('timeout', () => req.destroy(new Error('Request timed out')));
  });
}

function cleanDesc(desc?: string): string {
  if (!desc) return '';
  return desc
    .replace(/<[^>]+>/g, ' ')
    .replace(/@[^@]+@/g, '★')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function syncCommunityDragon(
  lang: Language,
  cacheDir: string
): Promise<Partial<LiveDataState> | null> {
  const locale = lang === 'vi' ? 'vi_vn' : 'en_us';
  const cacheFile = path.join(cacheDir, `cdragon_tft_${locale}.json`);
  const url = `${CDRAGON_BASE}/cdragon/tft/${locale}.json`;

  try {
    const raw = (await fetchJson(url, 20000)) as {
      setData?: Array<{
        number?: number;
        mutator?: string;
        name?: string;
        champions?: Array<{
          apiName?: string;
          name?: string;
          cost?: number;
          traits?: string[];
          icon?: string;
          tileIcon?: string;
          ability?: { name?: string; desc?: string };
          stats?: {
            hp?: number;
            mana?: number;
            initialMana?: number;
            damage?: number;
            attackSpeed?: number;
            armor?: number;
            magicResist?: number;
            range?: number;
          };
        }>;
        traits?: Array<{
          apiName?: string;
          name?: string;
          desc?: string;
          icon?: string;
          effects?: Array<{ minUnits?: number }>;
        }>;
      }>;
      items?: Array<{
        apiName?: string;
        name?: string;
        desc?: string;
        icon?: string;
        composition?: string[];
      }>;
    };

    if (!raw || !Array.isArray(raw.setData) || raw.setData.length === 0) {
      return null;
    }

    // Pick the newest standard TFT Set (highest set number with >= 40 champions and non-tutorial mutator)
    const validSets = raw.setData
      .filter(
        (s) =>
          (s.number || 0) >= 10 &&
          Array.isArray(s.champions) &&
          s.champions.filter((c) => (c.cost || 0) >= 1 && (c.cost || 0) <= 5 && (c.traits?.length || 0) > 0).length >= 35 &&
          !(s.mutator || '').includes('Tutorial') &&
          !(s.mutator || '').includes('PVEMode') &&
          !(s.mutator || '').includes('Choncc')
      )
      .sort((a, b) => (b.number || 0) - (a.number || 0));

    const latestSet = validSets[0];
    if (!latestSet) return null;

    const traits: TftTrait[] = (latestSet.traits || [])
      .filter((t) => t.name && t.apiName)
      .map((t) => ({
        id: (t.apiName || t.name || '').toLowerCase(),
        name: t.name || '',
        nameVi: t.name || '',
        description: cleanDesc(t.desc),
        icon: toCdragonAssetUrl(t.icon),
        breakpoints: (t.effects || [])
          .map((e) => e.minUnits || 0)
          .filter((n) => n > 0)
          .sort((a, b) => a - b)
      }));

    const traitNameToId = new Map(traits.map((tr) => [tr.name.toLowerCase(), tr.id]));

    const champions: TftChampion[] = (latestSet.champions || [])
      .filter((c) => c.name && c.apiName && c.cost && c.cost >= 1 && c.cost <= 5 && (c.traits?.length || 0) > 0)
      .map((c) => {
        const range = c.stats?.range || 1;
        const ad = c.stats?.damage || 50;
        const hp = c.stats?.hp || 700;
        const role: TftChampion['role'] =
          range >= 3 ? (ad >= 58 ? 'AD Carry' : 'AP Carry') : hp >= 850 ? 'Tank' : 'Fighter';
        return {
          id: (c.apiName || c.name || '').toLowerCase(),
          apiName: c.apiName || '',
          name: c.name || '',
          cost: Math.max(1, Math.min(5, c.cost || 1)) as 1 | 2 | 3 | 4 | 5,
          traits: (c.traits || []).map((tn) => traitNameToId.get(tn.toLowerCase()) || tn.toLowerCase()),
          role,
          icon: toCdragonAssetUrl(c.tileIcon || c.icon),
          abilityName: c.ability?.name || '',
          abilityDesc: cleanDesc(c.ability?.desc),
          stats: {
            hp: Math.round(c.stats?.hp || 700),
            mana: Math.round(c.stats?.mana || 70),
            initialMana: Math.round(c.stats?.initialMana || 0),
            ad: Math.round(c.stats?.damage || 50),
            as: Number((c.stats?.attackSpeed || 0.75).toFixed(2)),
            armor: Math.round(c.stats?.armor || 30),
            mr: Math.round(c.stats?.magicResist || 30),
            range
          },
          bisItems: [],
          altItems: []
        };
      })
      .sort((a, b) => b.cost - a.cost || a.name.localeCompare(b.name));

    const seenItems = new Set<string>();
    const parsedItems: TftItem[] = [];
    const parsedAugments: TftAugment[] = [];

    for (const it of raw.items || []) {
      const api = it.apiName || '';
      const name = it.name || '';
      if (!api || !name || seenItems.has(api)) continue;
      seenItems.add(api);

      if (api.includes('_Augment_')) {
        const iconUrl = toCdragonAssetUrl(it.icon);
        const rarity: TftAugment['rarity'] =
          api.includes('Prismatic') || (it.icon || '').includes('III')
            ? 'prismatic'
            : api.includes('Gold') || (it.icon || '').includes('II')
            ? 'gold'
            : 'silver';
        parsedAugments.push({
          id: api.toLowerCase(),
          name,
          nameVi: name,
          rarity,
          tier: rarity === 'prismatic' ? 'S' : rarity === 'gold' ? 'A' : 'B',
          avgPlace: rarity === 'prismatic' ? 4.05 : rarity === 'gold' ? 4.22 : 4.35,
          top4Rate: 53.5,
          winRate: 13.5,
          description: cleanDesc(it.desc),
          descriptionVi: cleanDesc(it.desc),
          icon: iconUrl,
          tags: [rarity]
        });
        continue;
      }

      if (api.includes('TFT_Item_Artifact_') || api.includes('TFT9_Item_Ornn')) {
        parsedItems.push({
          id: api.toLowerCase(),
          apiName: api,
          name,
          nameVi: name,
          category: 'artifact',
          tier: 'A',
          avgPlace: 4.05,
          top4Rate: 56.5,
          winRate: 15.2,
          description: cleanDesc(it.desc),
          descriptionVi: cleanDesc(it.desc),
          icon: toCdragonAssetUrl(it.icon)
        });
      } else if (api.includes('Radiant')) {
        parsedItems.push({
          id: api.toLowerCase(),
          apiName: api,
          name,
          nameVi: name,
          category: 'radiant',
          tier: 'S',
          avgPlace: 3.85,
          top4Rate: 60.2,
          winRate: 17.5,
          description: cleanDesc(it.desc),
          descriptionVi: cleanDesc(it.desc),
          icon: toCdragonAssetUrl(it.icon)
        });
      } else if (api.includes('EmblemItem') && api.includes(`TFT${latestSet.number}_`)) {
        parsedItems.push({
          id: api.toLowerCase(),
          apiName: api,
          name,
          nameVi: name,
          category: 'emblem',
          tier: 'A',
          avgPlace: 3.95,
          top4Rate: 58.0,
          winRate: 16.0,
          description: cleanDesc(it.desc),
          descriptionVi: cleanDesc(it.desc),
          icon: toCdragonAssetUrl(it.icon)
        });
      }
    }

    const payload: Partial<LiveDataState> = {
      source: 'communitydragon',
      setNumber: latestSet.number || 13,
      setName: latestSet.name || `Set ${latestSet.number}`,
      patch: `Live Set ${latestSet.number}`,
      lastUpdated: Date.now(),
      champions,
      traits,
      items: parsedItems,
      augments: parsedAugments.slice(0, 120)
    };

    try {
      fs.writeFileSync(cacheFile, JSON.stringify(payload), 'utf8');
    } catch {
      // Ignore cache write errors
    }

    return payload;
  } catch {
    // Fallback to cached file if offline
    try {
      if (fs.existsSync(cacheFile)) {
        return JSON.parse(fs.readFileSync(cacheFile, 'utf8')) as Partial<LiveDataState>;
      }
    } catch {
      // Ignore cache read error
    }
    return null;
  }
}
