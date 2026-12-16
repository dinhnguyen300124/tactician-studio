export type Language = 'vi' | 'en';

export type Tier = 'S' | 'A' | 'B' | 'C';

export type ItemCategory = 'component' | 'craftable' | 'artifact' | 'radiant' | 'emblem' | 'support';

export interface TftTraitStat {
  id: string;        // e.g. da_juggernaut19_4
  traitId: string;   // e.g. da_juggernaut19
  traitName: string;
  numUnits: number;  // e.g. 4
  tier: Tier;
  avgPlace: number;
  top4Rate: number;
  winRate: number;
  pickRate: number;
  games: number;
  icon?: string;
}

export interface TftTrait {
  id: string;
  name: string;
  nameVi?: string;
  description: string;
  icon?: string;
  breakpoints: number[]; // e.g., [2, 4, 6]
  tier?: Tier;
  avgPlace?: number;
  top4Rate?: number;
  winRate?: number;
  pickRate?: number;
}

export type ChampionCost = 1 | 2 | 3 | 4 | 5 | 7;

export interface TftChampion {
  id: string;
  apiName: string;
  name: string;
  cost: ChampionCost;
  traits: string[];
  role: 'Tank' | 'AD Carry' | 'AP Carry' | 'Fighter' | 'Assassin' | 'Support';
  icon?: string;
  abilityName: string;
  abilityDesc: string;
  tier?: Tier;
  avgPlace?: number;
  top4Rate?: number;
  winRate?: number;
  pickRate?: number;
  stats: {
    hp: number;
    mana: number;
    initialMana: number;
    ad: number;
    as: number;
    armor: number;
    mr: number;
    range: number;
  };
  bisItems: string[]; // item ids
  altItems: string[]; // item ids
  bestArtifacts?: string[]; // artifact ids
}

export interface TftItem {
  id: string;
  apiName: string;
  name: string;
  nameVi: string;
  category: ItemCategory;
  tier?: Tier;
  avgPlace?: number;
  top4Rate?: number;
  winRate?: number;
  description: string;
  descriptionVi: string;
  statsText?: string;
  composition?: [string, string]; // 2 component ids if craftable
  icon?: string;
  bestHolders?: string[]; // champion ids
  synergyTags?: string[]; // e.g., ['AD', 'AS', 'AP', 'Tank', 'Mana', 'Crit', 'Sustain']
}

export interface TftAugment {
  id: string;
  name: string;
  nameVi: string;
  rarity: 'silver' | 'gold' | 'prismatic';
  tier: Tier;
  avgPlace: number;
  top4Rate: number;
  winRate: number;
  description: string;
  descriptionVi: string;
  icon?: string;
  rounds?: string[];
  tags: string[];
  recommendedComps?: string[];
}

export interface BoardUnit {
  championId: string;
  row: number; // 0..3 (0 = frontline, 3 = backline)
  col: number; // 0..6
  stars: 1 | 2 | 3;
  items: string[];
  isCarry?: boolean;
}

export interface CompEarlyOption {
  level: number;
  units: string[]; // lowercased champion IDs
  winRate: number; // 0..100%
  avgPlace: number;
  count: number;
}

export interface CompLevelOption {
  level: number;
  units: string[];
  traits: string[];
  avgPlace: number;
  count: number;
}

export interface CompDeepDetails {
  clusterCode: string;
  clusterId: number;
  fetchedAt: number;
  earlyOptions: Record<number, CompEarlyOption[]>;
  finalLevels: Array<{ level: number; pickPct: number; avgPlace: number; count: number }>;
  levelOptions: Record<number, CompLevelOption[]>;
  positioning: Record<string, { row: number; col: number; count: number }>;
  unitStats: Array<{
    championId: string;
    pickPct: number;
    avgPlace: number;
    tiers: Array<{ tier: number; avg: number; pcnt: number }>;
  }>;
  itemStats: Array<{
    itemId: string;
    avgPlace: number;
    pickPct: number;
    topHolders: Array<{ championId: string; avgPlace: number; delta: number }>;
  }>;
  traitStats: Array<{
    traitId: string;
    levels: Array<{ level: number; avgPlace: number; count: number }>;
  }>;
  counters: Array<{
    againstCluster: string;
    placeChange: number; // positive = opponent counters you; negative = you beat them
    similarity: number;
  }>;
  proTips: Array<{ author: string; title: string; notes: string }>;
}

export interface TeamComp {
  id: string;
  clusterId?: number;
  clusterCode?: string;
  name: string;
  nameVi: string;
  tier: Tier;
  playstyle: 'Fast 8' | 'Fast 9' | 'Slow Roll 6' | 'Slow Roll 7' | 'Hyper Roll 5' | 'Flex';
  difficulty: 'Dễ' | 'Trung bình' | 'Khó';
  avgPlace: number;
  top4Rate: number;
  winRate: number;
  pickRate: number;
  units: BoardUnit[];
  coreArtifacts: string[]; // artifact ids that spike this comp
  coreEmblems: string[]; // emblem/trait ids
  coreComponents: string[]; // priority components
  coreAugments: string[]; // augment ids
  gameplanVi: string[];
  gameplanEn: string[];
  isCustom?: boolean;
  createdAt?: number;
}

export interface AppSettings {
  language: Language;
  launchAtStartup: boolean;
  inGameAnimations: boolean;
  overlayWindowMode: boolean;
  overlayOpacity: number; // 0.35..1
  overlayClickThrough: boolean;
  // Game features
  autoAcceptQueue: boolean;
  autoWatchScreen: boolean;
  showItemCheatSheet: boolean;
  shopCardHint: boolean;
  matchHistoryEnabled: boolean;
  artifactRadiantRankings: boolean;
  augmentDataEnabled: boolean;
  artifactCompMatcher: boolean;
  // Advanced (100% Free & Unlocked)
  mark3Star: boolean;
  alert3Star: boolean;
  alert3StarSound: boolean;
  alert3StarThreshold: number; // default 6 copies
  poolTracker: boolean;
  smartArtifactMatcher: boolean;
  // Global Hotkeys (Electron Accelerator format)
  hotkeyToggleOverlay: string;
  hotkeyShowMain: string;
  hotkeyArtifactMatcher: string;
  hotkeyToggleLock: string;
  hotkeyScanScreen: string;
  // Auto-Update via GitHub Releases
  autoCheckUpdates: boolean;
  autoDownloadUpdates: boolean;
  updateRepo: string; // e.g., "username/tactician-studio"
  // Real-time MetaTFT Sync
  autoSyncMeta: boolean;
  metaSyncIntervalMin: number; // default 10 min
  metaRankTier: 'diamond_plus' | 'all';
}

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'vi',
  launchAtStartup: false,
  inGameAnimations: true,
  overlayWindowMode: true,
  overlayOpacity: 0.92,
  overlayClickThrough: false,
  autoAcceptQueue: false,
  autoWatchScreen: true,
  showItemCheatSheet: true,
  shopCardHint: true,
  matchHistoryEnabled: true,
  artifactRadiantRankings: true,
  augmentDataEnabled: true,
  artifactCompMatcher: true,
  mark3Star: true,
  alert3Star: true,
  alert3StarSound: true,
  alert3StarThreshold: 6,
  poolTracker: true,
  smartArtifactMatcher: true,
  hotkeyToggleOverlay: 'Alt+Q',
  hotkeyShowMain: 'CommandOrControl+`',
  hotkeyArtifactMatcher: 'Alt+F6',
  hotkeyToggleLock: 'Alt+L',
  hotkeyScanScreen: 'Alt+S',
  autoCheckUpdates: true,
  autoDownloadUpdates: true,
  updateRepo: 'dinhnguyen300124/tactician-studio',
  autoSyncMeta: true,
  metaSyncIntervalMin: 10,
  metaRankTier: 'all'
};

export interface UpdateState {
  status: 'idle' | 'checking' | 'available' | 'not-available' | 'downloading' | 'downloaded' | 'error';
  currentVersion: string;
  latestVersion?: string;
  progressPercent?: number;
  bytesPerSecond?: number;
  releaseNotes?: string;
  error?: string;
  isPackaged: boolean;
  repo: string;
}

export interface TrackedUnitState {
  championId: string;
  owned: number;       // copies you own (0..9)
  opponents: number;   // copies scouted on opponent boards/benches
  marked3Star: boolean;
  opponentNear3Star: boolean; // flag when an opponent holds >= threshold copies
}

export interface LcuStatus {
  connected: boolean;
  summonerName?: string;
  tagLine?: string;
  phase?: string; // None, Lobby, Matchmaking, ReadyCheck, InProgress, etc.
  autoAcceptCount: number;
  lastError?: string;
}

export interface LcuMatchRecord {
  matchId: string;
  timestamp: number;
  placement: number;
  level: number;
  queueName: string;
  durationSec: number;
  units: { championId: string; name: string; tier: number; rarity: number }[];
  traits: { name: string; numUnits: number; style: number }[];
}

export interface LiveDataState {
  source: 'metatft-live' | 'ddragon' | 'communitydragon' | 'builtin';
  setNumber: number;
  setName: string;
  patch: string;
  ddragonVersion?: string;
  metaUpdatedAt?: number;
  gamesAnalyzed?: number;
  rankFilterLabel?: string;
  lastUpdated: number;
  champions: TftChampion[];
  traits: TftTrait[];
  traitStats?: TftTraitStat[];
  items: TftItem[];
  augments: TftAugment[];
  comps: TeamComp[];
}

export interface CaptureSourceInfo {
  id: string;
  name: string;
  thumbnailDataUrl: string;
  isGameLikely: boolean;
}

export interface SavedRecording {
  fileName: string;
  filePath: string;
  sizeBytes: number;
  createdAt: number;
}
