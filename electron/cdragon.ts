import fs from 'node:fs';
import path from 'node:path';
import https from 'node:https';
import type {
  ChampionCost,
  Language,
  LiveDataState,
  TftAugment,
  TftChampion,
  TftItem,
  TftTrait
} from '../src/types/tft';

const DDRAGON_BASE = 'https://ddragon.leagueoflegends.com';

function fetchJson(url: string, timeoutMs = 15000): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        timeout: timeoutMs,
        headers: { 'User-Agent': 'TacticianStudio/1.0.1' }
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

function normalizeCost(raw?: number): ChampionCost {
  if (raw === 7) return 7;
  if (raw === 5) return 5;
  if (raw === 4) return 4;
  if (raw === 3) return 3;
  if (raw === 2) return 2;
  return 1;
}

export async function syncCommunityDragon(
  lang: Language,
  cacheDir: string
): Promise<Partial<LiveDataState> | null> {
  const locale = lang === 'vi' ? 'vi_VN' : 'en_US';
  const cacheFile = path.join(cacheDir, `ddragon_tft_${locale}.json`);

  try {
    const versions = (await fetchJson(`${DDRAGON_BASE}/api/versions.json`, 10000)) as string[];
    const version = Array.isArray(versions) && versions[0] ? versions[0] : '16.24.1';
    const cdn = `${DDRAGON_BASE}/cdn/${version}`;

    const [champsRes, traitsRes, itemsRes, augsRes] = (await Promise.all([
      fetchJson(`${cdn}/data/${locale}/tft-champion.json`),
      fetchJson(`${cdn}/data/${locale}/tft-trait.json`),
      fetchJson(`${cdn}/data/${locale}/tft-item.json`),
      fetchJson(`${cdn}/data/${locale}/tft-augments.json`)
    ])) as [
      { data?: Record<string, { id: string; name: string; tier?: number; cost?: number; image?: { full?: string; icon?: string } }> },
      { data?: Record<string, { id: string; name: string; image?: { full?: string } }> },
      { data?: Record<string, { id: string; name: string; image?: { full?: string } }> },
      { data?: Record<string, { id: string; name: string; description?: string; image?: { full?: string } }> }
    ];

    const champions: TftChampion[] = Object.values(champsRes?.data || {})
      .filter((c) => c.id && c.name)
      .map((c) => {
        const cost = normalizeCost(c.cost ?? c.tier);
        const iconFile = c.image?.icon || c.image?.full;
        return {
          id: c.id.toLowerCase(),
          apiName: c.id,
          name: c.name,
          cost,
          traits: [],
          role: (cost >= 4 ? 'AP Carry' : 'Fighter') as TftChampion['role'],
          icon: iconFile ? `${cdn}/img/tft-champion/${iconFile}` : undefined,
          abilityName: '',
          abilityDesc: '',
          stats: {
            hp: 500 + cost * 140,
            mana: 70,
            initialMana: 15,
            ad: 40 + cost * 8,
            as: 0.75,
            armor: 25 + cost * 7,
            mr: 25 + cost * 7,
            range: 2
          },
          bisItems: [],
          altItems: []
        };
      })
      .sort((a, b) => b.cost - a.cost || a.name.localeCompare(b.name));

    const traits: TftTrait[] = Object.values(traitsRes?.data || {})
      .filter((tr) => tr.id && tr.name)
      .map((tr) => ({
        id: tr.id.toLowerCase(),
        name: tr.name,
        nameVi: tr.name,
        description: '',
        icon: tr.image?.full ? `${cdn}/img/tft-trait/${tr.image.full}` : undefined,
        breakpoints: tr.id.includes('UniqueTrait') ? [1] : [2, 4, 6]
      }));

    const items: TftItem[] = [];
    for (const it of Object.values(itemsRes?.data || {})) {
      if (!it.id || !it.name) continue;
      if (/Consumable|PrismaticQuestItem|Small.*Consumable|Large.*Consumable|Encore|Chest|Upgrade|Salvager|Reforger/i.test(it.id)) {
        continue;
      }
      const icon = it.image?.full ? `${cdn}/img/tft-item/${it.image.full}` : undefined;
      let category: TftItem['category'] = 'craftable';
      if (it.id.includes('Component_')) category = 'component';
      else if (it.id.includes('Artifact')) category = 'artifact';
      else if (it.id.includes('Radiant')) category = 'radiant';
      else if (it.id.includes('Emblem')) category = 'emblem';

      items.push({
        id: it.id.toLowerCase(),
        apiName: it.id,
        name: it.name,
        nameVi: it.name,
        category,
        tier: category === 'artifact' || category === 'radiant' ? 'A' : undefined,
        avgPlace: category === 'artifact' ? 4.08 : category === 'radiant' ? 3.88 : undefined,
        top4Rate: category === 'artifact' ? 56.0 : category === 'radiant' ? 59.5 : undefined,
        winRate: category === 'artifact' ? 15.0 : category === 'radiant' ? 17.0 : undefined,
        description: '',
        descriptionVi: '',
        icon
      });
    }

    const augments: TftAugment[] = Object.values(augsRes?.data || {})
      .filter((a) => a.id && a.name)
      .map((a) => {
        const desc = cleanDesc(a.description);
        const low = `${a.id} ${a.name}`.toLowerCase();
        const rarity: TftAugment['rarity'] =
          low.includes('prismatic') || low.includes('iii') || low.includes('kim cương')
            ? 'prismatic'
            : low.includes('gold') || low.includes('ii') || low.includes('vàng') || low.includes('crest') || low.includes('huy hiệu')
            ? 'gold'
            : 'silver';
        return {
          id: a.id.toLowerCase(),
          name: a.name,
          nameVi: a.name,
          rarity,
          tier: rarity === 'prismatic' ? 'S' : rarity === 'gold' ? 'A' : 'B',
          avgPlace: rarity === 'prismatic' ? 4.02 : rarity === 'gold' ? 4.18 : 4.32,
          top4Rate: rarity === 'prismatic' ? 57.2 : rarity === 'gold' ? 54.4 : 51.8,
          winRate: rarity === 'prismatic' ? 16.0 : rarity === 'gold' ? 13.8 : 11.9,
          description: desc,
          descriptionVi: desc,
          icon: a.image?.full ? `${cdn}/img/tft-augment/${a.image.full}` : undefined,
          tags: [rarity]
        };
      });

    const payload: Partial<LiveDataState> = {
      source: 'ddragon',
      setNumber: 19,
      setName: 'Mùa 19 — Prismatic Tour (Bản 19.2)',
      patch: `19.2 (DDragon ${version})`,
      lastUpdated: Date.now(),
      champions,
      traits,
      items,
      augments
    };

    try {
      fs.writeFileSync(cacheFile, JSON.stringify(payload), 'utf8');
    } catch {
      // Ignore cache write error
    }
    return payload;
  } catch {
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
