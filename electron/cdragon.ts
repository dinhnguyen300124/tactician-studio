import fs from 'node:fs';
import path from 'node:path';
import https from 'node:https';
import type {
  BoardUnit,
  ChampionCost,
  Language,
  LiveDataState,
  TeamComp,
  TftAugment,
  TftChampion,
  TftItem,
  TftTrait,
  Tier
} from '../src/types/tft';

const DDRAGON_BASE = 'https://ddragon.leagueoflegends.com';
const METATFT_API = 'https://api-hc.metatft.com/tft-comps-api';
const METATFT_DATA = 'https://data.metatft.com/lookups';

function fetchJson(url: string, timeoutMs = 15000): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        timeout: timeoutMs,
        headers: {
          'User-Agent': 'TacticianStudio/1.0.2',
          Accept: 'application/json'
        }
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

function mapRole(roleStr?: string, range = 1): TftChampion['role'] {
  const r = (roleStr || '').toLowerCase();
  if (r.includes('tank')) return 'Tank';
  if (r.includes('assassin') || r.includes('reaper')) return 'Assassin';
  if (r.includes('fighter') || r.includes('bruiser')) return 'Fighter';
  if (r.includes('marksman') || r.includes('attack')) return range >= 3 ? 'AD Carry' : 'Fighter';
  if (r.includes('caster') || r.includes('magic')) return 'AP Carry';
  if (r.includes('support')) return 'Support';
  return range >= 3 ? 'AD Carry' : 'Tank';
}

function mapPlaystyle(levelling?: string): TeamComp['playstyle'] {
  const lv = (levelling || '').toLowerCase();
  if (lv.includes('fast 9')) return 'Fast 9';
  if (lv.includes('fast 8')) return 'Fast 8';
  if (lv.includes('5')) return 'Hyper Roll 5';
  if (lv.includes('6')) return 'Slow Roll 6';
  if (lv.includes('7')) return 'Slow Roll 7';
  return 'Flex';
}

function mapDifficulty(diff?: number): TeamComp['difficulty'] {
  if (typeof diff !== 'number') return 'Trung bình';
  if (diff <= -0.05) return 'Dễ';
  if (diff >= 0.05) return 'Khó';
  return 'Trung bình';
}

function computeTier(avgPlace: number): Tier {
  if (avgPlace <= 4.22) return 'S';
  if (avgPlace <= 4.46) return 'A';
  if (avgPlace <= 4.68) return 'B';
  return 'C';
}

// Auto-layout units cleanly onto 4x7 TFT Hex Board (Frontline row 0/1, Backline row 3/2)
function layoutBoardUnits(
  unitApiNames: string[],
  champByApi: Map<string, TftChampion>,
  starSet: Set<string>,
  buildsByUnit: Map<string, string[]>,
  playstyle: TeamComp['playstyle']
): BoardUnit[] {
  const isReroll = playstyle === 'Slow Roll 6' || playstyle === 'Slow Roll 7' || playstyle === 'Hyper Roll 5';
  const front: TftChampion[] = [];
  const back: TftChampion[] = [];

  for (const api of unitApiNames) {
    const ch = champByApi.get(api.toLowerCase());
    if (!ch) continue;
    if (ch.stats.range <= 1 || ch.role === 'Tank' || ch.role === 'Fighter') {
      front.push(ch);
    } else {
      back.push(ch);
    }
  }

  // Sort front by tankiness/cost, back by carry items/cost
  front.sort((a, b) => (buildsByUnit.get(b.id)?.length || 0) - (buildsByUnit.get(a.id)?.length || 0) || b.cost - a.cost);
  back.sort((a, b) => (buildsByUnit.get(b.id)?.length || 0) - (buildsByUnit.get(a.id)?.length || 0) || b.cost - a.cost);

  const result: BoardUnit[] = [];
  const frontCols = [3, 2, 4, 1, 5, 0, 6];
  const backCols = [6, 5, 0, 1, 4, 2, 3];

  front.forEach((ch, idx) => {
    const row = idx < 7 ? 0 : 1;
    const col = frontCols[idx % 7];
    const items = (buildsByUnit.get(ch.id) || []).slice(0, 3);
    const should3Star = isReroll && ch.cost <= 3 && starSet.has(ch.apiName.toLowerCase());
    result.push({
      championId: ch.id,
      row,
      col,
      stars: should3Star ? 3 : 2,
      items,
      isCarry: items.length >= 2
    });
  });

  back.forEach((ch, idx) => {
    const row = idx < 7 ? 3 : 2;
    const col = backCols[idx % 7];
    const items = (buildsByUnit.get(ch.id) || []).slice(0, 3);
    const should3Star = isReroll && ch.cost <= 3 && starSet.has(ch.apiName.toLowerCase());
    result.push({
      championId: ch.id,
      row,
      col,
      stars: should3Star ? 3 : 2,
      items,
      isCarry: items.length >= 2 || idx === 0
    });
  });

  return result;
}

export async function syncCommunityDragon(
  lang: Language,
  cacheDir: string,
  rankTier: 'diamond_plus' | 'all' = 'diamond_plus'
): Promise<Partial<LiveDataState> | null> {
  const ddLocale = lang === 'vi' ? 'vi_VN' : 'en_US';
  const mtLocale = lang === 'vi' ? 'vi_vn' : 'en_us';
  const cacheFile = path.join(cacheDir, `live_meta_${mtLocale}_${rankTier}.json`);

  try {
    // 1. Fetch Riot Data Dragon versions + MetaTFT live comps & stats in parallel
    const rankQuery =
      rankTier === 'all'
        ? 'IRON,BRONZE,SILVER,GOLD,PLATINUM,EMERALD,DIAMOND,MASTER,GRANDMASTER,CHALLENGER'
        : 'DIAMOND,MASTER,GRANDMASTER,CHALLENGER';

    const [versionsRes, compsDataRes, compsStatsRes] = await Promise.all([
      fetchJson(`${DDRAGON_BASE}/api/versions.json`, 10000).catch(() => ['16.24.1']),
      fetchJson(`${METATFT_API}/comps_data`, 15000).catch(() => null),
      fetchJson(
        `${METATFT_API}/comps_stats?queue=1100&patch=current&days=2&rank=${rankQuery}&permit_filter_adjustment=true`,
        15000
      ).catch(() => null)
    ]);

    const ddragonVersion =
      Array.isArray(versionsRes) && typeof versionsRes[0] === 'string' ? versionsRes[0] : '16.24.1';
    const cdn = `${DDRAGON_BASE}/cdn/${ddragonVersion}`;

    const statsObj = compsStatsRes as {
      tft_set?: string;
      resolved_patch?: { patch?: string; b_patch_version?: string };
      updated?: number;
      results?: Array<{ cluster?: string; places?: number[]; count?: number }>;
    } | null;

    const compsDataObj = compsDataRes as {
      results?: {
        data?: {
          tft_set?: string;
          cluster_details?: Record<
            string,
            {
              Cluster?: number;
              units_string?: string;
              traits_string?: string;
              name?: Array<{ name?: string; type?: string; score?: number }>;
              overall?: { count?: number; avg?: number };
              stars?: string[];
              builds?: Array<{ unit?: string; buildName?: string[]; count?: number; avg?: number }>;
              difficulty?: number;
              levelling?: string;
            }
          >;
        };
      };
    } | null;

    const tftSetKey = statsObj?.tft_set || compsDataObj?.results?.data?.tft_set || 'TFTSet19';
    const setNumMatch = tftSetKey.match(/(\d+)/);
    const setNumber = setNumMatch ? Number(setNumMatch[1]) : 19;
    const rawPatch = statsObj?.resolved_patch?.patch || `${setNumber}.2`;
    const bPatch = statsObj?.resolved_patch?.b_patch_version || '';
    const livePatchLabel = `${rawPatch}${bPatch}`;

    // 2. Fetch Riot Data Dragon HD assets + MetaTFT Set Lookup in parallel
    const [ddChampsRes, ddTraitsRes, ddItemsRes, ddAugsRes, mtLookupRes] = await Promise.all([
      fetchJson(`${cdn}/data/${ddLocale}/tft-champion.json`, 15000).catch(() => ({ data: {} })),
      fetchJson(`${cdn}/data/${ddLocale}/tft-trait.json`, 15000).catch(() => ({ data: {} })),
      fetchJson(`${cdn}/data/${ddLocale}/tft-item.json`, 15000).catch(() => ({ data: {} })),
      fetchJson(`${cdn}/data/${ddLocale}/tft-augments.json`, 15000).catch(() => ({ data: {} })),
      fetchJson(`${METATFT_DATA}/${tftSetKey}_latest_${mtLocale}.json`, 15000).catch(() => null)
    ]);

    const ddChamps = (ddChampsRes as { data?: Record<string, { id: string; name: string; tier?: number; cost?: number; image?: { full?: string; icon?: string } }> })?.data || {};
    const ddTraits = (ddTraitsRes as { data?: Record<string, { id: string; name: string; image?: { full?: string } }> })?.data || {};
    const ddItems = (ddItemsRes as { data?: Record<string, { id: string; name: string; image?: { full?: string } }> })?.data || {};
    const ddAugs = (ddAugsRes as { data?: Record<string, { id: string; name: string; description?: string; image?: { full?: string } }> })?.data || {};

    const mtLookup = mtLookupRes as {
      units?: Array<{
        apiName?: string;
        name?: string;
        cost?: number;
        traits?: string[];
        traitApiNames?: string[];
        role?: string;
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
        ability?: { name?: string; desc?: string };
      }>;
      traits?: Array<{
        apiName?: string;
        name?: string;
        desc?: string;
        effects?: Array<{ minUnits?: number }>;
      }>;
    } | null;

    // Build Trait lookup map (combining MetaTFT real breakpoints/descriptions + Riot DDragon icons)
    const ddTraitIconByApi = new Map<string, string>();
    const ddTraitNameByApi = new Map<string, string>();
    for (const tr of Object.values(ddTraits)) {
      if (!tr.id) continue;
      if (tr.image?.full) ddTraitIconByApi.set(tr.id.toLowerCase(), `${cdn}/img/tft-trait/${tr.image.full}`);
      if (tr.name) ddTraitNameByApi.set(tr.id.toLowerCase(), tr.name);
    }

    const traits: TftTrait[] = [];
    const traitMapByApi = new Map<string, TftTrait>();
    if (mtLookup?.traits && mtLookup.traits.length > 0) {
      for (const tr of mtLookup.traits) {
        if (!tr.apiName || !tr.name) continue;
        const apiLow = tr.apiName.toLowerCase();
        const bps = (tr.effects || [])
          .map((e) => e.minUnits || 0)
          .filter((n) => n > 0)
          .sort((a, b) => a - b);
        const obj: TftTrait = {
          id: apiLow,
          name: tr.name,
          nameVi: tr.name,
          description: cleanDesc(tr.desc),
          icon: ddTraitIconByApi.get(apiLow),
          breakpoints: bps.length > 0 ? bps : [2, 4, 6]
        };
        traits.push(obj);
        traitMapByApi.set(apiLow, obj);
      }
    } else {
      for (const tr of Object.values(ddTraits)) {
        if (!tr.id || !tr.name) continue;
        const apiLow = tr.id.toLowerCase();
        const obj: TftTrait = {
          id: apiLow,
          name: tr.name,
          nameVi: tr.name,
          description: '',
          icon: tr.image?.full ? `${cdn}/img/tft-trait/${tr.image.full}` : undefined,
          breakpoints: tr.id.includes('UniqueTrait') ? [1] : [2, 4, 6]
        };
        traits.push(obj);
        traitMapByApi.set(apiLow, obj);
      }
    }

    // Build Item list from Riot Data Dragon HD items
    const items: TftItem[] = [];
    const itemIdByApi = new Map<string, string>();
    for (const it of Object.values(ddItems)) {
      if (!it.id || !it.name) continue;
      if (/Consumable|PrismaticQuestItem|Small.*Consumable|Large.*Consumable|Encore|Chest|Upgrade|Salvager|Reforger/i.test(it.id)) {
        continue;
      }
      const apiLow = it.id.toLowerCase();
      const icon = it.image?.full ? `${cdn}/img/tft-item/${it.image.full}` : undefined;
      let category: TftItem['category'] = 'craftable';
      if (it.id.includes('Component_')) category = 'component';
      else if (it.id.includes('Artifact')) category = 'artifact';
      else if (it.id.includes('Radiant')) category = 'radiant';
      else if (it.id.includes('Emblem')) category = 'emblem';

      itemIdByApi.set(apiLow, apiLow);
      items.push({
        id: apiLow,
        apiName: it.id,
        name: it.name,
        nameVi: it.name,
        category,
        tier: category === 'artifact' || category === 'radiant' ? 'A' : undefined,
        avgPlace: category === 'artifact' ? 4.05 : category === 'radiant' ? 3.85 : undefined,
        top4Rate: category === 'artifact' ? 56.5 : category === 'radiant' ? 60.0 : undefined,
        winRate: category === 'artifact' ? 15.2 : category === 'radiant' ? 17.5 : undefined,
        description: '',
        descriptionVi: '',
        icon
      });
    }

    // Build Champion list (Riot DDragon HD icons + MetaTFT live traits/stats/abilities)
    const ddChampIconByApi = new Map<string, string>();
    const ddChampNameByApi = new Map<string, string>();
    for (const c of Object.values(ddChamps)) {
      if (!c.id) continue;
      const iconFile = c.image?.icon || c.image?.full;
      if (iconFile) ddChampIconByApi.set(c.id.toLowerCase(), `${cdn}/img/tft-champion/${iconFile}`);
      if (c.name) ddChampNameByApi.set(c.id.toLowerCase(), c.name);
    }

    const champions: TftChampion[] = [];
    const champByApi = new Map<string, TftChampion>();

    if (mtLookup?.units && mtLookup.units.length > 0) {
      for (const u of mtLookup.units) {
        if (!u.apiName || !u.name || !u.cost || u.cost < 1 || u.cost > 7) continue;
        if (!u.traitApiNames || u.traitApiNames.length === 0) continue;
        const apiLow = u.apiName.toLowerCase();
        const cost = normalizeCost(u.cost);
        const range = u.stats?.range || 1;
        const ch: TftChampion = {
          id: apiLow,
          apiName: u.apiName,
          name: ddChampNameByApi.get(apiLow) || u.name,
          cost,
          traits: u.traitApiNames.map((t) => t.toLowerCase()),
          role: mapRole(u.role, range),
          icon: ddChampIconByApi.get(apiLow),
          abilityName: u.ability?.name || '',
          abilityDesc: cleanDesc(u.ability?.desc),
          stats: {
            hp: Math.round(u.stats?.hp || 500 + cost * 140),
            mana: Math.round(u.stats?.mana || 70),
            initialMana: Math.round(u.stats?.initialMana || 15),
            ad: Math.round(u.stats?.damage || 45 + cost * 7),
            as: Number((u.stats?.attackSpeed || 0.75).toFixed(2)),
            armor: Math.round(u.stats?.armor || 25 + cost * 7),
            mr: Math.round(u.stats?.magicResist || 25 + cost * 7),
            range
          },
          bisItems: [],
          altItems: []
        };
        champions.push(ch);
        champByApi.set(apiLow, ch);
      }
    }

    // Fallback: include any DDragon champion missing from lookup
    for (const c of Object.values(ddChamps)) {
      if (!c.id || !c.name) continue;
      const apiLow = c.id.toLowerCase();
      if (champByApi.has(apiLow)) continue;
      const cost = normalizeCost(c.cost ?? c.tier);
      const ch: TftChampion = {
        id: apiLow,
        apiName: c.id,
        name: c.name,
        cost,
        traits: [],
        role: (cost >= 4 ? 'AP Carry' : 'Fighter') as TftChampion['role'],
        icon: ddChampIconByApi.get(apiLow),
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
      champions.push(ch);
      champByApi.set(apiLow, ch);
    }

    champions.sort((a, b) => b.cost - a.cost || a.name.localeCompare(b.name));

    // Build Augments from Riot Data Dragon
    const augments: TftAugment[] = Object.values(ddAugs)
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

    // 3. Parse LIVE MetaTFT Comps & Real-Time Placement Stats!
    const liveComps: TeamComp[] = [];
    const clusterDetails = compsDataObj?.results?.data?.cluster_details || {};
    const statsList = statsObj?.results || [];
    const totalGamesAnalyzed = statsList.find((r) => r.cluster === '')?.places?.[0] || 0;
    const statsByCluster = new Map<string, { places: number[]; count: number }>();

    for (const row of statsList) {
      if (row.cluster && Array.isArray(row.places) && row.places.length >= 8) {
        const count = row.count || row.places.slice(0, 8).reduce((a, b) => a + b, 0);
        statsByCluster.set(String(row.cluster), { places: row.places, count });
      }
    }

    // Track best items per champion across live comps to enrich Champion BIS automatically!
    const champItemFreq = new Map<string, Map<string, number>>();

    for (const [clusterKey, detail] of Object.entries(clusterDetails)) {
      const unitApiList = (detail.units_string || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (unitApiList.length < 4) continue;

      const stat = statsByCluster.get(clusterKey);
      let avgPlace = detail.overall?.avg || 4.45;
      let top4Rate = 52.0;
      let winRate = 12.5;
      let pickRate = 0.25;

      if (stat && stat.count >= 10) {
        const p = stat.places;
        const total = stat.count;
        const weightedSum =
          p[0] * 1 + p[1] * 2 + p[2] * 3 + p[3] * 4 + p[4] * 5 + p[5] * 6 + p[6] * 7 + p[7] * 8;
        // Bayesian smoothing (prior=25) prevents tiny 5-game outliers right after a new patch drop
        const prior = 25;
        const priorAvg = detail.overall?.avg || 4.5;
        avgPlace = (weightedSum + prior * priorAvg) / (total + prior);
        top4Rate = ((p[0] + p[1] + p[2] + p[3]) / total) * 100;
        winRate = (p[0] / total) * 100;
        if (totalGamesAnalyzed > 0) {
          pickRate = (total / (totalGamesAnalyzed / 8)) * 100;
        }
      } else {
        continue;
      }

      // Resolve live localized comp name from MetaTFT cluster `name` tokens (unit first, then trait)
      const nameTokens = detail.name || [];
      const unitToken = nameTokens.find((n) => n.type === 'unit')?.name;
      const traitToken = nameTokens.find((n) => n.type === 'trait')?.name;
      const unitLabel = unitToken ? champByApi.get(unitToken.toLowerCase())?.name || unitToken.replace(/^DA_|19$/g, '') : '';
      const traitLabel = traitToken
        ? traitMapByApi.get(traitToken.toLowerCase())?.name ||
          ddTraitNameByApi.get(traitToken.toLowerCase()) ||
          traitToken.replace(/^DA_|19$/g, '')
        : '';
      const compTitle = [unitLabel, traitLabel].filter(Boolean).join(' ') || `Meta Comp #${clusterKey}`;

      // Map top BIS build per unit from MetaTFT `builds`
      const buildsByUnit = new Map<string, string[]>();
      for (const b of detail.builds || []) {
        if (!b.unit || !Array.isArray(b.buildName) || b.buildName.length === 0) continue;
        const uKey = b.unit.toLowerCase();
        if (buildsByUnit.has(uKey)) continue; // First entry is highest-count/score build
        const mappedItems = b.buildName
          .map((itemApi) => itemIdByApi.get(itemApi.toLowerCase()) || itemApi.toLowerCase())
          .slice(0, 3);
        buildsByUnit.set(uKey, mappedItems);

        // Record for champion BIS enrichment
        if (!champItemFreq.has(uKey)) champItemFreq.set(uKey, new Map());
        const freq = champItemFreq.get(uKey)!;
        for (const itId of mappedItems) {
          freq.set(itId, (freq.get(itId) || 0) + (b.count || 1));
        }
      }

      const playstyle = mapPlaystyle(detail.levelling);
      const starSet = new Set((detail.stars || []).map((s) => s.toLowerCase()));
      const boardUnits = layoutBoardUnits(unitApiList, champByApi, starSet, buildsByUnit, playstyle);
      if (boardUnits.length < 4) continue;

      const carries = boardUnits
        .filter((u) => u.isCarry)
        .map((u) => champByApi.get(u.championId)?.name)
        .filter(Boolean)
        .slice(0, 3);

      const starUnits = boardUnits
        .filter((u) => u.stars === 3)
        .map((u) => `${champByApi.get(u.championId)?.name} 3★`)
        .slice(0, 4);

      const gameplanVi = [
        `Dữ liệu thời gian thực MetaTFT (Bản ${livePatchLabel}): Lối chơi ${playstyle} — Độ khó: ${mapDifficulty(detail.difficulty)}.`,
        carries.length > 0
          ? `Ưu tiên ghép trang bị chuẩn (BIS) cho chủ lực: ${carries.join(', ')}.`
          : `Ưu tiên giữ máu đầu trận và ghép sớm đồ chống chịu tuyến đầu.`,
        starUnits.length > 0
          ? `Tướng mục tiêu dát vàng 3 sao (nhớ bật Theo dõi thẻ trên Overlay): ${starUnits.join(', ')}.`
          : `Tích lũy kinh tế để đẩy cấp nhanh ${playstyle}, hoàn thiện khung ${boardUnits.length} tướng cuối trận.`
      ];

      const gameplanEn = [
        `Live MetaTFT Data (Patch ${livePatchLabel}): ${playstyle} playstyle — Difficulty: ${mapDifficulty(detail.difficulty)}.`,
        carries.length > 0
          ? `Prioritize BIS items on carries: ${carries.join(', ')}.`
          : `Prioritize early frontline items to save HP.`,
        starUnits.length > 0
          ? `3-Star roll targets (track via Overlay Pool Tracker): ${starUnits.join(', ')}.`
          : `Maintain econ to hit ${playstyle} and cap your ${boardUnits.length}-unit board.`
      ];

      // Derive matching emblems for Smart Artifact Matcher
      const coreEmblems: string[] = [];
      if (traitToken) {
        const embApi = `${traitToken}_emblem`.toLowerCase();
        if (itemIdByApi.has(embApi)) coreEmblems.push(embApi);
      }

      liveComps.push({
        id: `metatft_${clusterKey}`,
        name: compTitle,
        nameVi: compTitle,
        tier: computeTier(avgPlace),
        playstyle,
        difficulty: mapDifficulty(detail.difficulty),
        avgPlace: Number(avgPlace.toFixed(2)),
        top4Rate: Number(top4Rate.toFixed(1)),
        winRate: Number(winRate.toFixed(1)),
        pickRate: Number(pickRate.toFixed(2)),
        units: boardUnits,
        coreArtifacts: [],
        coreEmblems,
        coreComponents: [],
        coreAugments: [],
        gameplanVi,
        gameplanEn
      });
    }

    // Enrich champions with live top BIS items computed across all live MetaTFT comps
    for (const ch of champions) {
      const freq = champItemFreq.get(ch.id);
      if (freq && freq.size > 0) {
        const sorted = [...freq.entries()]
          .sort((a, b) => b[1] - a[1])
          .map(([itId]) => itId);
        ch.bisItems = sorted.slice(0, 3);
        ch.altItems = sorted.slice(3, 6);
      }
    }

    // Sort comps by Avg Placement ascending (just like MetaTFT default!)
    liveComps.sort((a, b) => a.avgPlace - b.avgPlace);

    const payload: Partial<LiveDataState> = {
      source: liveComps.length > 0 ? 'metatft-live' : 'ddragon',
      setNumber,
      setName: `Mùa ${setNumber} — MetaTFT Live (Bản ${livePatchLabel})`,
      patch: livePatchLabel,
      ddragonVersion,
      metaUpdatedAt: statsObj?.updated || Date.now(),
      gamesAnalyzed: totalGamesAnalyzed,
      rankFilterLabel: rankTier === 'all' ? 'Tất cả bậc' : 'Kim Cương+',
      lastUpdated: Date.now(),
      champions,
      traits,
      items,
      augments,
      comps: liveComps.length > 0 ? liveComps : undefined
    };

    try {
      fs.writeFileSync(cacheFile, JSON.stringify(payload), 'utf8');
    } catch {
      // Ignore cache write errors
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
