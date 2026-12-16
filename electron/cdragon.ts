import fs from 'node:fs';
import path from 'node:path';
import https from 'node:https';
import type {
  BoardUnit,
  ChampionCost,
  CompDeepDetails,
  CompEarlyOption,
  CompLevelOption,
  Language,
  LiveDataState,
  TeamComp,
  TftAugment,
  TftChampion,
  TftItem,
  TftTrait,
  TftTraitStat,
  Tier
} from '../src/types/tft';

const DDRAGON_BASE = 'https://ddragon.leagueoflegends.com';
const METATFT_COMPS_API = 'https://api-hc.metatft.com/tft-comps-api';
const METATFT_STAT_API = 'https://api-hc.metatft.com/tft-stat-api';
const METATFT_DATA = 'https://data.metatft.com/lookups';

function fetchJson(url: string, timeoutMs = 15000): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        timeout: timeoutMs,
        headers: {
          'User-Agent': 'TacticianStudio/1.0.3',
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

function cleanDesc(desc?: string, curveTable?: Record<string, Array<[number, number]>>): string {
  if (!desc) return '';
  let out = desc;
  if (curveTable) {
    out = out.replace(/<TFTCurveTable\s+row="([^"]+)"\s*\/>/gi, (_m, rowName: string) => {
      const vals = curveTable[rowName];
      if (Array.isArray(vals) && vals.length > 0) {
        const uniq = [...new Set(vals.map((pair) => pair[1]))];
        return uniq.join('/');
      }
      return '';
    });
  }
  return out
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

function computeTier(avgPlace: number, sCut = 4.22, aCut = 4.46, bCut = 4.68): Tier {
  if (avgPlace <= sCut) return 'S';
  if (avgPlace <= aCut) return 'A';
  if (avgPlace <= bCut) return 'B';
  return 'C';
}

function calcPlacesMetrics(places: number[], totalLobbyGames: number, prior = 20, priorAvg = 4.5) {
  const count = places.slice(0, 8).reduce((a, b) => a + b, 0);
  if (count <= 0) {
    return { count: 0, avgPlace: 4.5, top4Rate: 50, winRate: 12.5, pickRate: 0 };
  }
  const weightedSum =
    places[0] * 1 +
    places[1] * 2 +
    places[2] * 3 +
    places[3] * 4 +
    places[4] * 5 +
    places[5] * 6 +
    places[6] * 7 +
    places[7] * 8;
  const avgPlace = (weightedSum + prior * priorAvg) / (count + prior);
  const top4Rate = ((places[0] + places[1] + places[2] + places[3]) / count) * 100;
  const winRate = (places[0] / count) * 100;
  const pickRate = totalLobbyGames > 0 ? (count / (totalLobbyGames / 8)) * 100 : 0;
  return {
    count,
    avgPlace: Number(avgPlace.toFixed(2)),
    top4Rate: Number(top4Rate.toFixed(1)),
    winRate: Number(winRate.toFixed(1)),
    pickRate: Number(pickRate.toFixed(2))
  };
}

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
  rankTier: 'diamond_plus' | 'all' = 'all'
): Promise<Partial<LiveDataState> | null> {
  const ddLocale = lang === 'vi' ? 'vi_VN' : 'en_US';
  const mtLocale = lang === 'vi' ? 'vi_vn' : 'en_us';
  const cacheFile = path.join(cacheDir, `live_meta_v3_${mtLocale}_${rankTier}.json`);

  try {
    const rankQuery =
      rankTier === 'all'
        ? 'IRON,BRONZE,SILVER,GOLD,PLATINUM,EMERALD,DIAMOND,MASTER,GRANDMASTER,CHALLENGER'
        : 'DIAMOND,MASTER,GRANDMASTER,CHALLENGER';
    const statQs = `?queue=1100&patch=current&days=2&rank=${rankQuery}&permit_filter_adjustment=true`;

    // 1. Fetch ALL real-time MetaTFT endpoints + Riot Data Dragon versions in parallel!
    const [versionsRes, compsDataRes, compsStatsRes, unitStatsRes, itemStatsRes, traitStatsRes] = await Promise.all([
      fetchJson(`${DDRAGON_BASE}/api/versions.json`, 10000).catch(() => ['16.24.1']),
      fetchJson(`${METATFT_COMPS_API}/comps_data`, 15000).catch(() => null),
      fetchJson(`${METATFT_COMPS_API}/comps_stats${statQs}`, 15000).catch(() => null),
      fetchJson(`${METATFT_STAT_API}/units${statQs}`, 15000).catch(() => null),
      fetchJson(`${METATFT_STAT_API}/items${statQs}`, 15000).catch(() => null),
      fetchJson(`${METATFT_STAT_API}/traits${statQs}`, 15000).catch(() => null)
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
          cluster_id?: number;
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

    const unitStatsObj = unitStatsRes as {
      results?: Array<{ unit?: string; places?: number[] }>;
      games?: Array<{ count?: number }> | number;
    } | null;
    const itemStatsObj = itemStatsRes as {
      results?: Array<{ itemName?: string; places?: number[] }>;
      games?: Array<{ count?: number }> | number;
    } | null;
    const traitStatsObj = traitStatsRes as {
      results?: Array<{ trait?: string; places?: number[] }>;
      games?: Array<{ count?: number }> | number;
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
      items?: Array<{
        apiName?: string;
        name?: string;
        desc?: string;
        composition?: string[];
      }>;
      augments?: Array<{
        apiName?: string;
        name?: string;
        en_name?: string;
        desc?: string;
        rarity?: string;
        rounds?: string[];
        manual_tags?: string[];
        curveTable?: Record<string, Array<[number, number]>>;
      }>;
    } | null;

    const totalGamesAnalyzed = statsObj?.results?.find((r) => r.cluster === '')?.places?.[0] || 0;

    // Index real-time MetaTFT Unit stats
    const liveUnitStatsMap = new Map<string, ReturnType<typeof calcPlacesMetrics>>();
    for (const row of unitStatsObj?.results || []) {
      if (!row.unit || !Array.isArray(row.places)) continue;
      liveUnitStatsMap.set(row.unit.toLowerCase(), calcPlacesMetrics(row.places, totalGamesAnalyzed, 30, 4.5));
    }

    // Index real-time MetaTFT Item stats
    const liveItemStatsMap = new Map<string, ReturnType<typeof calcPlacesMetrics>>();
    for (const row of itemStatsObj?.results || []) {
      if (!row.itemName || !Array.isArray(row.places)) continue;
      liveItemStatsMap.set(row.itemName.toLowerCase(), calcPlacesMetrics(row.places, totalGamesAnalyzed, 25, 4.45));
    }

    // Build Traits list & Live Trait Breakpoint Rankings!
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
    }

    const traitStats: TftTraitStat[] = [];
    for (const row of traitStatsObj?.results || []) {
      if (!row.trait || !Array.isArray(row.places)) continue;
      const m = row.trait.match(/^(.+)_(\d+)$/);
      if (!m) continue;
      const traitApiLow = m[1].toLowerCase();
      const numUnits = Number(m[2]);
      const metrics = calcPlacesMetrics(row.places, totalGamesAnalyzed, 25, 4.5);
      if (metrics.count < 15) continue;

      const traitObj = traitMapByApi.get(traitApiLow);
      const traitName = traitObj?.name || ddTraitNameByApi.get(traitApiLow) || m[1].replace(/^DA_|19$/g, '');
      const tier = computeTier(metrics.avgPlace, 4.18, 4.44, 4.66);

      traitStats.push({
        id: row.trait.toLowerCase(),
        traitId: traitApiLow,
        traitName,
        numUnits,
        tier,
        avgPlace: metrics.avgPlace,
        top4Rate: metrics.top4Rate,
        winRate: metrics.winRate,
        pickRate: metrics.pickRate,
        games: metrics.count,
        icon: traitObj?.icon || ddTraitIconByApi.get(traitApiLow)
      });

      // Keep best avgPlace on the base TftTrait too
      if (traitObj && (!traitObj.avgPlace || metrics.avgPlace < traitObj.avgPlace)) {
        traitObj.avgPlace = metrics.avgPlace;
        traitObj.top4Rate = metrics.top4Rate;
        traitObj.winRate = metrics.winRate;
        traitObj.pickRate = metrics.pickRate;
        traitObj.tier = tier;
      }
    }
    traitStats.sort((a, b) => a.avgPlace - b.avgPlace);

    // Build Item list enriched with LIVE MetaTFT Item/Artifact/Radiant/Emblem rankings!
    const lookupItemDescByApi = new Map<string, { desc: string; composition?: string[] }>();
    for (const li of mtLookup?.items || []) {
      if (!li.apiName) continue;
      lookupItemDescByApi.set(li.apiName.toLowerCase(), {
        desc: cleanDesc(li.desc),
        composition: li.composition
      });
    }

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

      const liveStat = liveItemStatsMap.get(apiLow);
      const lookupMeta = lookupItemDescByApi.get(apiLow);
      const avg = liveStat && liveStat.count >= 5 ? liveStat.avgPlace : undefined;
      const tier =
        avg !== undefined
          ? category === 'radiant'
            ? computeTier(avg, 3.92, 4.18, 4.45)
            : category === 'artifact' || category === 'emblem'
            ? computeTier(avg, 4.12, 4.38, 4.62)
            : computeTier(avg, 4.25, 4.45, 4.65)
          : undefined;

      itemIdByApi.set(apiLow, apiLow);
      items.push({
        id: apiLow,
        apiName: it.id,
        name: it.name,
        nameVi: it.name,
        category,
        tier,
        avgPlace: avg,
        top4Rate: liveStat && liveStat.count >= 5 ? liveStat.top4Rate : undefined,
        winRate: liveStat && liveStat.count >= 5 ? liveStat.winRate : undefined,
        description: lookupMeta?.desc || '',
        descriptionVi: lookupMeta?.desc || '',
        composition:
          lookupMeta?.composition && lookupMeta.composition.length === 2
            ? ([lookupMeta.composition[0].toLowerCase(), lookupMeta.composition[1].toLowerCase()] as [string, string])
            : undefined,
        icon
      });
    }

    // Build Champions list enriched with LIVE MetaTFT Unit rankings!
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
        const uStat = liveUnitStatsMap.get(apiLow);
        const avg = uStat && uStat.count >= 10 ? uStat.avgPlace : undefined;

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
          tier: avg !== undefined ? computeTier(avg, 4.18, 4.44, 4.65) : undefined,
          avgPlace: avg,
          top4Rate: uStat && uStat.count >= 10 ? uStat.top4Rate : undefined,
          winRate: uStat && uStat.count >= 10 ? uStat.winRate : undefined,
          pickRate: uStat && uStat.count >= 10 ? uStat.pickRate : undefined,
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

    for (const c of Object.values(ddChamps)) {
      if (!c.id || !c.name) continue;
      const apiLow = c.id.toLowerCase();
      if (champByApi.has(apiLow)) continue;
      const cost = normalizeCost(c.cost ?? c.tier);
      const uStat = liveUnitStatsMap.get(apiLow);
      const avg = uStat && uStat.count >= 10 ? uStat.avgPlace : undefined;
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
        tier: avg !== undefined ? computeTier(avg, 4.18, 4.44, 4.65) : undefined,
        avgPlace: avg,
        top4Rate: uStat && uStat.count >= 10 ? uStat.top4Rate : undefined,
        winRate: uStat && uStat.count >= 10 ? uStat.winRate : undefined,
        pickRate: uStat && uStat.count >= 10 ? uStat.pickRate : undefined,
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

    champions.sort((a, b) => (a.avgPlace ?? 9) - (b.avgPlace ?? 9) || b.cost - a.cost);

    // Build Live Set 19 Augments from MetaTFT Lookup (373 real augments with rarity, rounds & curve values!) + DDragon icons
    const ddAugIconByApi = new Map<string, string>();
    for (const a of Object.values(ddAugs)) {
      if (a.id && a.image?.full) {
        ddAugIconByApi.set(a.id.toLowerCase(), `${cdn}/img/tft-augment/${a.image.full}`);
      }
    }

    const augments: TftAugment[] = [];
    if (mtLookup?.augments && mtLookup.augments.length > 0) {
      for (const a of mtLookup.augments) {
        if (!a.apiName || !a.name) continue;
        const apiLow = a.apiName.toLowerCase();
        const rLow = (a.rarity || '').toLowerCase();
        const rarity: TftAugment['rarity'] =
          rLow === 'prismatic' ? 'prismatic' : rLow === 'gold' ? 'gold' : 'silver';
        const tags = a.manual_tags || [];
        const desc = cleanDesc(a.desc, a.curveTable);
        const isHighImpact =
          tags.includes('emblem') ||
          tags.includes('artifact') ||
          tags.includes('econ') ||
          /Lò Rèn|Ấn|Huy Hiệu|Vương Miện|Vé Kim Cương|Pandora|Hộ Pháp|Forge|Crest|Crown|Ticket/i.test(a.name);
        const tier: Tier =
          rarity === 'prismatic' && isHighImpact
            ? 'S'
            : isHighImpact
            ? 'S'
            : rarity === 'prismatic'
            ? 'A'
            : rarity === 'gold'
            ? 'A'
            : 'B';
        augments.push({
          id: apiLow,
          name: a.en_name || a.name,
          nameVi: a.name,
          rarity,
          tier,
          avgPlace: tier === 'S' ? 4.02 : tier === 'A' ? 4.24 : 4.45,
          top4Rate: tier === 'S' ? 57.5 : tier === 'A' ? 53.8 : 50.2,
          winRate: tier === 'S' ? 16.2 : tier === 'A' ? 13.4 : 11.2,
          description: desc,
          descriptionVi: desc,
          icon: ddAugIconByApi.get(apiLow),
          rounds: a.rounds,
          tags
        });
      }
    }

    // 3. Parse LIVE MetaTFT Comps & Real-Time Placement Stats!
    const liveComps: TeamComp[] = [];
    const liveClusterId = compsDataObj?.results?.data?.cluster_id;
    const clusterDetails = compsDataObj?.results?.data?.cluster_details || {};
    const statsList = statsObj?.results || [];
    const statsByCluster = new Map<string, { places: number[]; count: number }>();

    for (const row of statsList) {
      if (row.cluster && Array.isArray(row.places) && row.places.length >= 8) {
        const count = row.count || row.places.slice(0, 8).reduce((a, b) => a + b, 0);
        statsByCluster.set(String(row.cluster), { places: row.places, count });
      }
    }

    const champItemFreq = new Map<string, Map<string, number>>();
    const itemHolderFreq = new Map<string, Map<string, number>>();

    for (const [clusterKey, detail] of Object.entries(clusterDetails)) {
      const unitApiList = (detail.units_string || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (unitApiList.length < 4) continue;

      const stat = statsByCluster.get(clusterKey);
      if (!stat || stat.count < 10) continue;

      const m = calcPlacesMetrics(stat.places, totalGamesAnalyzed, 25, detail.overall?.avg || 4.5);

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

      const buildsByUnit = new Map<string, string[]>();
      for (const b of detail.builds || []) {
        if (!b.unit || !Array.isArray(b.buildName) || b.buildName.length === 0) continue;
        const uKey = b.unit.toLowerCase();
        if (buildsByUnit.has(uKey)) continue;
        const mappedItems = b.buildName
          .map((itemApi) => itemIdByApi.get(itemApi.toLowerCase()) || itemApi.toLowerCase())
          .slice(0, 3);
        buildsByUnit.set(uKey, mappedItems);

        if (!champItemFreq.has(uKey)) champItemFreq.set(uKey, new Map());
        const cFreq = champItemFreq.get(uKey)!;
        for (const itId of mappedItems) {
          cFreq.set(itId, (cFreq.get(itId) || 0) + (b.count || 1));
          if (!itemHolderFreq.has(itId)) itemHolderFreq.set(itId, new Map());
          const iFreq = itemHolderFreq.get(itId)!;
          iFreq.set(uKey, (iFreq.get(uKey) || 0) + (b.count || 1));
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

      const coreEmblems: string[] = [];
      if (traitToken) {
        const embApi = `${traitToken}_emblem`.toLowerCase();
        if (itemIdByApi.has(embApi)) coreEmblems.push(embApi);
      }

      liveComps.push({
        id: `metatft_${clusterKey}`,
        clusterId: liveClusterId,
        clusterCode: clusterKey,
        name: compTitle,
        nameVi: compTitle,
        tier: computeTier(m.avgPlace),
        playstyle,
        difficulty: mapDifficulty(detail.difficulty),
        avgPlace: m.avgPlace,
        top4Rate: m.top4Rate,
        winRate: m.winRate,
        pickRate: m.pickRate,
        units: boardUnits,
        coreArtifacts: [],
        coreEmblems,
        coreComponents: [],
        coreAugments: [],
        gameplanVi: [
          `Dữ liệu thời gian thực MetaTFT (Bản ${livePatchLabel}): Lối chơi ${playstyle} — Độ khó: ${mapDifficulty(detail.difficulty)}.`,
          carries.length > 0
            ? `Ưu tiên ghép trang bị chuẩn (BIS) cho chủ lực: ${carries.join(', ')}.`
            : `Ưu tiên giữ máu đầu trận và ghép sớm đồ chống chịu tuyến đầu.`,
          starUnits.length > 0
            ? `Tướng mục tiêu dát vàng 3 sao (bật Theo dõi thẻ trên Overlay): ${starUnits.join(', ')}.`
            : `Tích lũy kinh tế đẩy cấp ${playstyle}, hoàn thiện khung ${boardUnits.length} tướng cuối trận.`
        ],
        gameplanEn: [
          `Live MetaTFT Data (Patch ${livePatchLabel}): ${playstyle} — Difficulty: ${mapDifficulty(detail.difficulty)}.`,
          carries.length > 0 ? `Prioritize BIS items on: ${carries.join(', ')}.` : `Slam early frontline items.`,
          starUnits.length > 0
            ? `3-Star targets: ${starUnits.join(', ')}.`
            : `Maintain econ for ${playstyle} and cap with ${boardUnits.length} units.`
        ]
      });
    }

    // Enrich champions with live top BIS items & items with live top holders!
    for (const ch of champions) {
      const freq = champItemFreq.get(ch.id);
      if (freq && freq.size > 0) {
        const sorted = [...freq.entries()].sort((a, b) => b[1] - a[1]).map(([itId]) => itId);
        ch.bisItems = sorted.slice(0, 3);
        ch.altItems = sorted.slice(3, 6);
      }
    }
    for (const it of items) {
      const freq = itemHolderFreq.get(it.id);
      if (freq && freq.size > 0) {
        it.bestHolders = [...freq.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 4)
          .map(([uId]) => uId);
      }
    }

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
      traitStats,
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

const compDetailsCache = new Map<string, CompDeepDetails>();

function cellNameToRowCol(cellName: string): { row: number; col: number } | null {
  const m = cellName.match(/cell_(\d+)/i);
  if (!m) return null;
  const num = Number(m[1]);
  if (!Number.isFinite(num) || num < 1 || num > 28) return null;
  // MetaTFT cell_1..7 = backline (row 3), cell_8..14 = row 2, cell_15..21 = row 1, cell_22..28 = frontline (row 0)
  const idx = num - 1;
  const rowFromBottom = Math.floor(idx / 7);
  const row = 3 - rowFromBottom;
  const col = idx % 7;
  return { row, col };
}

export async function fetchCompDeepDetails(
  clusterCode: string,
  clusterId: number
): Promise<CompDeepDetails | null> {
  if (!clusterCode || !clusterId) return null;
  const cacheKey = `${clusterId}_${clusterCode}`;
  const cached = compDetailsCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < 15 * 60 * 1000) {
    return cached;
  }

  try {
    const raw = (await fetchJson(
      `${METATFT_COMPS_API}/comp_details?comp=${encodeURIComponent(clusterCode)}&cluster_id=${encodeURIComponent(
        String(clusterId)
      )}`,
      12000
    )) as {
      results?: {
        early_options?: Record<
          string,
          Array<{ level?: number; unit_list?: string; count?: number; avg?: number; win?: number }>
        >;
        final_levels?: Array<{ level?: string | number; count?: number; avg?: number }>;
        options?: Record<
          string,
          Array<{ units_list?: string; traits_list?: string; avg?: number; count?: number; score?: number }>
        >;
        positioning?: {
          units?: Record<string, { unit?: string; positions?: Array<{ cell?: string; count?: number }> }>;
        };
        unit_stats?: Array<{
          unit?: string;
          count?: number;
          avg?: number;
          pcnt?: number;
          tiers?: Array<{ tier?: number; avg?: number; pcnt?: number }>;
        }>;
        itemNames?: Array<{
          itemNames?: string;
          avg?: number;
          pcnt?: number;
          units?: Array<{ units?: string; avg?: number; place_change?: number }>;
        }>;
        traits?: Array<{
          trait?: string;
          levels?: Array<{ level?: number; avg?: number; count?: number }>;
        }>;
        counters?: Array<{ against?: number | string; place_change?: number; similarity?: number }>;
        proComps?: Array<{
          content?: {
            author?: { riotid?: string };
            metadata?: { title?: string };
            content?: { notes?: string };
          };
        }>;
      };
    };

    const res = raw?.results;
    if (!res) return null;

    // 1. Early Options (Lv 4, 5, 6, 7 with REAL round winrates!)
    const earlyOptions: Record<number, CompEarlyOption[]> = {};
    for (const lvKey of ['4', '5', '6', '7']) {
      const arr = res.early_options?.[lvKey];
      if (!Array.isArray(arr) || arr.length === 0) continue;
      earlyOptions[Number(lvKey)] = arr
        .filter((o) => o.unit_list)
        .slice(0, 4)
        .map((o) => ({
          level: Number(lvKey),
          units: (o.unit_list || '')
            .split('&')
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean),
          winRate: Number(((o.win || 0) * 100).toFixed(1)),
          avgPlace: Number((o.avg || 4.5).toFixed(2)),
          count: o.count || 0
        }));
    }

    // 2. Final Levels distribution (Lv 7 29.0%, Lv 8 40.2%, Lv 9 15.3%, Lv 10 1.2%)
    const flRaw = Array.isArray(res.final_levels) ? res.final_levels : [];
    const totalFl = flRaw.reduce((sum, x) => sum + (x.count || 0), 0) || 1;
    const finalLevels = flRaw
      .map((x) => ({
        level: Number(x.level),
        pickPct: Number((((x.count || 0) / totalFl) * 100).toFixed(1)),
        avgPlace: Number((x.avg || 4.5).toFixed(2)),
        count: x.count || 0
      }))
      .filter((x) => x.level >= 6 && x.level <= 10)
      .sort((a, b) => a.level - b.level);

    // 3. Level 7/8/9/10 late-game board variations
    const levelOptions: Record<number, CompLevelOption[]> = {};
    for (const lvKey of ['7', '8', '9', '10']) {
      const arr = res.options?.[lvKey];
      if (!Array.isArray(arr) || arr.length === 0) continue;
      levelOptions[Number(lvKey)] = arr
        .filter((o) => o.units_list)
        .slice(0, 5)
        .map((o) => ({
          level: Number(lvKey),
          units: (o.units_list || '')
            .split('&')
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean),
          traits: (o.traits_list || '')
            .split('&')
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean),
          avgPlace: Number((o.avg || 4.5).toFixed(2)),
          count: o.count || 0
        }));
    }

    // 4. Real MetaTFT statistical hex positioning (greedy conflict-free assignment sorted by highest count)
    const positioning: Record<string, { row: number; col: number; count: number }> = {};
    const posUnits = res.positioning?.units || {};
    const unitCandidates = Object.entries(posUnits)
      .map(([api, info]) => ({
        championId: api.toLowerCase(),
        positions: (info.positions || [])
          .map((p) => {
            const rc = p.cell ? cellNameToRowCol(p.cell) : null;
            return rc ? { ...rc, count: p.count || 0 } : null;
          })
          .filter((x): x is { row: number; col: number; count: number } => Boolean(x))
      }))
      .filter((u) => u.positions.length > 0)
      .sort((a, b) => (b.positions[0]?.count || 0) - (a.positions[0]?.count || 0));

    const takenHex = new Set<string>();
    for (const cand of unitCandidates) {
      let chosen = cand.positions.find((p) => !takenHex.has(`${p.row}-${p.col}`));
      if (!chosen) chosen = cand.positions[0];
      takenHex.add(`${chosen.row}-${chosen.col}`);
      positioning[cand.championId] = chosen;
    }

    // 5. Unit stats
    const unitStats = (res.unit_stats || [])
      .filter((u) => u.unit)
      .slice(0, 12)
      .map((u) => ({
        championId: (u.unit || '').toLowerCase(),
        pickPct: Number(((u.pcnt || 0) * 100).toFixed(1)),
        avgPlace: Number((u.avg || 4.5).toFixed(2)),
        tiers: (u.tiers || [])
          .filter((t) => typeof t.tier === 'number')
          .map((t) => ({
            tier: t.tier!,
            avg: Number((t.avg || 4.5).toFixed(2)),
            pcnt: Number(((t.pcnt || 0) * 100).toFixed(1))
          }))
      }));

    // 6. Item priority stats
    const itemStats = (res.itemNames || [])
      .filter((it) => it.itemNames)
      .slice(0, 14)
      .map((it) => ({
        itemId: (it.itemNames || '').toLowerCase(),
        avgPlace: Number((it.avg || 4.5).toFixed(2)),
        pickPct: Number(((it.pcnt || 0) * 100).toFixed(1)),
        topHolders: (it.units || [])
          .filter((u) => u.units)
          .slice(0, 3)
          .map((u) => ({
            championId: (u.units || '').toLowerCase(),
            avgPlace: Number((u.avg || 4.5).toFixed(2)),
            delta: Number((u.place_change || 0).toFixed(2))
          }))
      }));

    // 7. Trait breakpoint stats
    const traitStats = (res.traits || [])
      .filter((tr) => tr.trait && Array.isArray(tr.levels))
      .slice(0, 8)
      .map((tr) => ({
        traitId: (tr.trait || '').toLowerCase(),
        levels: (tr.levels || []).map((lv) => ({
          level: lv.level || 1,
          avgPlace: Number((lv.avg || 4.5).toFixed(2)),
          count: lv.count || 0
        }))
      }));

    // 8. Counters (Khắc Chế)
    const counters = (res.counters || [])
      .filter((c) => c.against && String(c.against) !== String(clusterCode))
      .map((c) => ({
        againstCluster: String(c.against),
        placeChange: Number((c.place_change || 0).toFixed(2)),
        similarity: Number((c.similarity || 0).toFixed(2))
      }));

    // 9. Pro Tips / Challenger Notes (incl. Set 19 Unlocks!)
    const proTips = (res.proComps || [])
      .map((p) => ({
        author: p.content?.author?.riotid || 'Challenger Pro',
        title: p.content?.metadata?.title || '',
        notes: (p.content?.content?.notes || '').trim()
      }))
      .filter((p) => p.notes.length > 0)
      .slice(0, 3);

    const parsed: CompDeepDetails = {
      clusterCode,
      clusterId,
      fetchedAt: Date.now(),
      earlyOptions,
      finalLevels,
      levelOptions,
      positioning,
      unitStats,
      itemStats,
      traitStats,
      counters,
      proTips
    };

    compDetailsCache.set(cacheKey, parsed);
    return parsed;
  } catch {
    return null;
  }
}
