import type { LiveDataState, TeamComp, TftAugment, TftChampion, TftItem, TftTrait } from '../types/tft';

export const BUILTIN_TRAITS: TftTrait[] = [
  { id: 'vanguard', name: 'Vanguard', nameVi: 'Tiên Phong', description: 'Gain Shield and Durability at combat start.', breakpoints: [2, 4, 6] },
  { id: 'bruiser', name: 'Bruiser', nameVi: 'Đấu Sĩ', description: 'Team gains flat Health; Bruisers gain massive Bonus Max Health.', breakpoints: [2, 4, 6] },
  { id: 'bastion', name: 'Bastion', nameVi: 'Can Trường', description: 'Gain Armor and Magic Resist, doubled for the first 10 seconds.', breakpoints: [2, 4, 6] },
  { id: 'sniper', name: 'Sniper', nameVi: 'Bắn Tỉa', description: 'Deal increased Damage Amp per hex of distance to target.', breakpoints: [2, 4, 6] },
  { id: 'sorcerer', name: 'Sorcerer', nameVi: 'Phù Thủy', description: 'Team gains AP; Sorcerers gain huge Bonus AP and reduce target MR.', breakpoints: [2, 4, 6] },
  { id: 'slayer', name: 'Slayer', nameVi: 'Đồ Tể', description: 'Gain Bonus AD and Omnivamp; overhealing shields allies.', breakpoints: [2, 4, 6] },
  { id: 'strategist', name: 'Strategist', nameVi: 'Quân Sư', description: 'Frontline gains Shield; Backline gains Damage Amp.', breakpoints: [2, 3, 4, 5] },
  { id: 'marksman', name: 'Marksman', nameVi: 'Xạ Thủ', description: 'Gain Attack Damage; gains extra AD after 8 seconds of combat.', breakpoints: [2, 4] },
  { id: 'quickstriker', name: 'Quickstriker', nameVi: 'Liên Kích', description: 'Gain scaling Attack Speed based on target missing Health.', breakpoints: [2, 3, 4] },
  { id: 'scholar', name: 'Scholar', nameVi: 'Học Giả', description: 'Gain bonus Mana on attacks.', breakpoints: [2, 4, 6] },
  { id: 'conqueror', name: 'Conqueror', nameVi: 'Chinh Phục', description: 'Takedowns grant War Chest stacks for loot and bonus AD/AP.', breakpoints: [2, 4, 6] },
  { id: 'rebel', name: 'Rebel', nameVi: 'Nổi Loạn', description: 'Gain Max Health; at 30% team HP gain Attack Speed and stun enemies.', breakpoints: [3, 5, 7] },
  { id: 'academy', name: 'Academy', nameVi: 'Học Viện', description: 'Sponsors extra completed items each game with bonus HP & Damage Amp.', breakpoints: [3, 4, 5, 6] },
  { id: 'watcher', name: 'Watcher', nameVi: 'Giám Sát', description: 'Gain Durability, increased while above 50% Health.', breakpoints: [2, 4, 6] },
  { id: 'dominator', name: 'Dominator', nameVi: 'Thống Trị', description: 'Gain Shield at combat start and stacking AP whenever Mana is spent.', breakpoints: [2, 4, 6] },
  { id: 'ambusher', name: 'Ambusher', nameVi: 'Phục Kích', description: 'Abilities can critically strike; gain Crit Chance and Crit Damage.', breakpoints: [2, 3, 4, 5] }
];

export const BUILTIN_ITEMS: TftItem[] = [
  // 8 Base Components
  { id: 'bf_sword', apiName: 'TFT_Item_BFSword', name: 'B.F. Sword', nameVi: 'Kiếm B.F.', category: 'component', description: '+10% Attack Damage', descriptionVi: '+10% Sức mạnh Công kích', statsText: '+10% AD', synergyTags: ['AD'] },
  { id: 'recurve_bow', apiName: 'TFT_Item_RecurveBow', name: 'Recurve Bow', nameVi: 'Cung Gỗ', category: 'component', description: '+10% Attack Speed', descriptionVi: '+10% Tốc độ Đánh', statsText: '+10% AS', synergyTags: ['AS'] },
  { id: 'needlessly_large_rod', apiName: 'TFT_Item_NeedlesslyLargeRod', name: 'Needlessly Large Rod', nameVi: 'Gậy Quá Khổ', category: 'component', description: '+10 Ability Power', descriptionVi: '+10 Sức mạnh Phép thuật', statsText: '+10 AP', synergyTags: ['AP'] },
  { id: 'tear', apiName: 'TFT_Item_TearOfTheGoddess', name: 'Tear of the Goddess', nameVi: 'Nước Mắt Nữ Thần', category: 'component', description: '+15 Mana', descriptionVi: '+15 Năng lượng', statsText: '+15 Mana', synergyTags: ['Mana'] },
  { id: 'chain_vest', apiName: 'TFT_Item_ChainVest', name: 'Chain Vest', nameVi: 'Giáp Lưới', category: 'component', description: '+20 Armor', descriptionVi: '+20 Giáp', statsText: '+20 Armor', synergyTags: ['Tank'] },
  { id: 'negatron_cloak', apiName: 'TFT_Item_NegatronCloak', name: 'Negatron Cloak', nameVi: 'Áo Choàng Bạc', category: 'component', description: '+20 Magic Resist', descriptionVi: '+20 Kháng phép', statsText: '+20 MR', synergyTags: ['Tank'] },
  { id: 'giants_belt', apiName: 'TFT_Item_GiantsBelt', name: "Giant's Belt", nameVi: 'Đai Khổng Lồ', category: 'component', description: '+150 Health', descriptionVi: '+150 Máu', statsText: '+150 HP', synergyTags: ['Tank'] },
  { id: 'sparring_gloves', apiName: 'TFT_Item_SparringGloves', name: 'Sparring Gloves', nameVi: 'Găng Đấu Tập', category: 'component', description: '+20% Crit Chance', descriptionVi: '+20% Tỉ lệ Chí mạng', statsText: '+20% Crit', synergyTags: ['Crit'] },

  // Craftable Completed Items
  {
    id: 'infinity_edge', apiName: 'TFT_Item_InfinityEdge', name: 'Infinity Edge', nameVi: 'Vô Cực Kiếm',
    category: 'craftable', tier: 'S', avgPlace: 4.18, top4Rate: 54.6, winRate: 13.8,
    composition: ['bf_sword', 'sparring_gloves'], statsText: '+35% AD, +35% Crit',
    description: 'Abilities can critically strike. If already able to crit, gain +10% Crit Damage.',
    descriptionVi: 'Kỹ năng có thể chí mạng. Nếu đã có sẵn khả năng chí mạng, nhận thêm +10% Sát thương Chí mạng.',
    bestHolders: ['jinx', 'caitlyn', 'twitch', 'draven', 'ambessa'], synergyTags: ['AD', 'Crit']
  },
  {
    id: 'guinsoos_rageblade', apiName: 'TFT_Item_GuinsoosRageblade', name: "Guinsoo's Rageblade", nameVi: 'Cuồng Đao Guinsoo',
    category: 'craftable', tier: 'S', avgPlace: 4.12, top4Rate: 55.4, winRate: 14.5,
    composition: ['recurve_bow', 'needlessly_large_rod'], statsText: '+10% AS, +10 AP',
    description: 'Attacks grant +5% stacking Attack Speed.',
    descriptionVi: 'Đòn đánh cộng dồn +5% Tốc độ Đánh vô hạn trong giao tranh.',
    bestHolders: ['twitch', 'jinx', 'kogmaw', 'zeri', 'kalista'], synergyTags: ['AS', 'AD', 'AP']
  },
  {
    id: 'spear_of_shojin', apiName: 'TFT_Item_SpearOfShojin', name: 'Spear of Shojin', nameVi: 'Ngọn Giáo Shojin',
    category: 'craftable', tier: 'S', avgPlace: 4.19, top4Rate: 54.2, winRate: 13.4,
    composition: ['bf_sword', 'tear'], statsText: '+15% AD, +15 AP, +15 Mana',
    description: 'Attacks restore 5 bonus Mana.',
    descriptionVi: 'Đòn đánh hồi thêm 5 Năng lượng.',
    bestHolders: ['zoe', 'heimerdinger', 'malzahar', 'jinx', 'caitlyn'], synergyTags: ['Mana', 'AP', 'AD']
  },
  {
    id: 'blue_buff', apiName: 'TFT_Item_BlueBuff', name: 'Blue Buff', nameVi: 'Bùa Xanh',
    category: 'craftable', tier: 'A', avgPlace: 4.28, top4Rate: 52.8, winRate: 12.9,
    composition: ['tear', 'tear'], statsText: '+30 Mana, +15% AD, +15 AP',
    description: 'Max Mana reduced by 10. Takedowns grant +8% Damage Amp for 8s.',
    descriptionVi: 'Giảm 10 Năng lượng tối đa. Tham gia hạ gục tăng 8% Khuếch đại Sát thương trong 8 giây.',
    bestHolders: ['heimerdinger', 'leblanc', 'malzahar', 'silco'], synergyTags: ['Mana', 'AP']
  },
  {
    id: 'jeweled_gauntlet', apiName: 'TFT_Item_JeweledGauntlet', name: 'Jeweled Gauntlet', nameVi: 'Găng Bảo Thạch',
    category: 'craftable', tier: 'S', avgPlace: 4.21, top4Rate: 53.9, winRate: 13.6,
    composition: ['needlessly_large_rod', 'sparring_gloves'], statsText: '+35 AP, +35% Crit',
    description: 'Abilities can critically strike.',
    descriptionVi: 'Kỹ năng có thể gây sát thương chí mạng.',
    bestHolders: ['zoe', 'leblanc', 'silco', 'ekko', 'rumble'], synergyTags: ['AP', 'Crit']
  },
  {
    id: 'nashors_tooth', apiName: 'TFT_Item_NashorsTooth', name: "Nashor's Tooth", nameVi: 'Nanh Nashor',
    category: 'craftable', tier: 'A', avgPlace: 4.25, top4Rate: 53.4, winRate: 13.1,
    composition: ['recurve_bow', 'giants_belt'], statsText: '+10 AP, +10% AS, +150 HP',
    description: 'After casting an Ability, gain 40% Attack Speed for 5 seconds.',
    descriptionVi: 'Sau khi tung chiêu, nhận +40% Tốc độ Đánh trong 5 giây.',
    bestHolders: ['heimerdinger', 'zoe', 'silco', 'malzahar', 'kogmaw'], synergyTags: ['AP', 'AS']
  },
  {
    id: 'bloodthirster', apiName: 'TFT_Item_Bloodthirster', name: 'Bloodthirster', nameVi: 'Huyết Kiếm',
    category: 'craftable', tier: 'S', avgPlace: 4.15, top4Rate: 55.1, winRate: 14.2,
    composition: ['bf_sword', 'negatron_cloak'], statsText: '+15% AD, +15 AP, +20 MR, +20% Omnivamp',
    description: 'Once per combat at 40% Health, gain a 25% Max Health Shield.',
    descriptionVi: 'Mỗi giao tranh 1 lần khi còn 40% Máu, tạo lá chắn bằng 25% Máu tối đa.',
    bestHolders: ['ambessa', 'vi', 'sevika', 'ekko', 'rumble', 'mordekaiser'], synergyTags: ['AD', 'Sustain', 'Fighter']
  },
  {
    id: 'titans_resolve', apiName: 'TFT_Item_TitansResolve', name: "Titan's Resolve", nameVi: 'Quyền Năng Khổng Lồ',
    category: 'craftable', tier: 'S', avgPlace: 4.22, top4Rate: 54.0, winRate: 13.5,
    composition: ['recurve_bow', 'chain_vest'], statsText: '+10% AS, +20 Armor',
    description: 'Attacking or taking damage grants 2% AD & 2 AP up to 25 stacks. At max stacks gain +20 Armor & MR.',
    descriptionVi: 'Đánh hoặc chịu sát thương cộng dồn 2% AD và 2 AP (tối đa 25 tầng). Đủ tầng nhận +20 Giáp & Kháng phép.',
    bestHolders: ['ambessa', 'vi', 'ekko', 'sevika', 'draven'], synergyTags: ['Fighter', 'Tank', 'AD']
  },
  {
    id: 'last_whisper', apiName: 'TFT_Item_LastWhisper', name: 'Last Whisper', nameVi: 'Cung Xanh',
    category: 'craftable', tier: 'A', avgPlace: 4.29, top4Rate: 52.6, winRate: 12.6,
    composition: ['recurve_bow', 'sparring_gloves'], statsText: '+15% AD, +20% AS, +20% Crit',
    description: 'Physical damage applies 30% Sunder for 3 seconds.',
    descriptionVi: 'Sát thương vật lý gây 30% Phân Tách (giảm giáp) trong 3 giây.',
    bestHolders: ['jinx', 'twitch', 'caitlyn', 'corki'], synergyTags: ['AD', 'AS', 'Crit']
  },
  {
    id: 'warmogs_armor', apiName: 'TFT_Item_WarmogsArmor', name: "Warmog's Armor", nameVi: 'Giáp Máu Warmog',
    category: 'craftable', tier: 'S', avgPlace: 4.14, top4Rate: 55.3, winRate: 14.1,
    composition: ['giants_belt', 'giants_belt'], statsText: '+600 HP, +12% Max HP',
    description: 'Gain massive flat and percentage Maximum Health.',
    descriptionVi: 'Tăng lượng Máu tối đa khổng lồ cho chống chịu tuyến đầu.',
    bestHolders: ['illaoi', 'mundo', 'garen', 'elise', 'scar'], synergyTags: ['Tank']
  },
  {
    id: 'gargoyle_stoneplate', apiName: 'TFT_Item_GargoyleStoneplate', name: 'Gargoyle Stoneplate', nameVi: 'Thú Tượng Thạch Giáp',
    category: 'craftable', tier: 'S', avgPlace: 4.20, top4Rate: 54.4, winRate: 13.7,
    composition: ['chain_vest', 'negatron_cloak'], statsText: '+25 Armor, +25 MR, +100 HP',
    description: 'Gain +10 Armor and +10 MR for each enemy targeting the holder.',
    descriptionVi: 'Nhận thêm +10 Giáp và +10 Kháng phép với mỗi kẻ địch đang nhắm vào tướng sở hữu.',
    bestHolders: ['illaoi', 'mundo', 'garen', 'scar', 'swain'], synergyTags: ['Tank']
  },
  {
    id: 'sunfire_cape', apiName: 'TFT_Item_RedBuff', name: 'Sunfire Cape', nameVi: 'Áo Choàng Lửa',
    category: 'craftable', tier: 'A', avgPlace: 4.31, top4Rate: 52.3, winRate: 12.2,
    composition: ['chain_vest', 'giants_belt'], statsText: '+20 Armor, +250 HP',
    description: 'Every 2 seconds, Burn and Wound a nearby enemy for 10 seconds.',
    descriptionVi: 'Mỗi 2 giây gây Thiêu Đốt và Vết Thương Sâu lên kẻ địch trong phạm vi 2 ô.',
    bestHolders: ['illaoi', 'elise', 'garen', 'scar'], synergyTags: ['Tank']
  },
  {
    id: 'dragons_claw', apiName: 'TFT_Item_DragonsClaw', name: "Dragon's Claw", nameVi: 'Vuốt Rồng',
    category: 'craftable', tier: 'A', avgPlace: 4.26, top4Rate: 53.2, winRate: 12.8,
    composition: ['negatron_cloak', 'negatron_cloak'], statsText: '+75 MR, +9% Max HP',
    description: 'Every 2 seconds, heal 2.5% Maximum Health.',
    descriptionVi: 'Mỗi 2 giây hồi phục 2.5% Máu tối đa.',
    bestHolders: ['mundo', 'illaoi', 'garen', 'scar'], synergyTags: ['Tank']
  },
  {
    id: 'bramble_vest', apiName: 'TFT_Item_BrambleVest', name: 'Bramble Vest', nameVi: 'Áo Choàng Gai',
    category: 'craftable', tier: 'A', avgPlace: 4.30, top4Rate: 52.5, winRate: 12.4,
    composition: ['chain_vest', 'chain_vest'], statsText: '+65 Armor, +7% Max HP',
    description: 'Take 8% reduced damage from attacks. Deals AoE magic damage when hit.',
    descriptionVi: 'Giảm 8% sát thương từ đòn đánh thường và phản sát thương phép xung quanh.',
    bestHolders: ['illaoi', 'garen', 'mundo', 'scar'], synergyTags: ['Tank']
  },
  {
    id: 'ionic_spark', apiName: 'TFT_Item_IonicSpark', name: 'Ionic Spark', nameVi: 'Nỏ Sét',
    category: 'craftable', tier: 'A', avgPlace: 4.24, top4Rate: 53.6, winRate: 13.0,
    composition: ['needlessly_large_rod', 'negatron_cloak'], statsText: '+15 AP, +25 MR, +150 HP',
    description: '30% Shred enemies within 2 hexes and zap them when they cast.',
    descriptionVi: 'Giảm 30% Kháng phép kẻ địch trong 2 ô và giật sét khi chúng tung chiêu.',
    bestHolders: ['illaoi', 'elise', 'ekko', 'rumble', 'swain'], synergyTags: ['Tank', 'AP']
  },
  {
    id: 'morellonomicon', apiName: 'TFT_Item_Morellonomicon', name: 'Morellonomicon', nameVi: 'Quỷ Thư Morello',
    category: 'craftable', tier: 'A', avgPlace: 4.23, top4Rate: 53.8, winRate: 13.3,
    composition: ['needlessly_large_rod', 'giants_belt'], statsText: '+25 AP, +150 HP, +10% AS',
    description: 'Attacks and Abilities deal 1% Burn and 33% Wound for 10s.',
    descriptionVi: 'Đòn đánh và kỹ năng gây Thiêu Đốt và Giảm Hồi Máu trong 10 giây.',
    bestHolders: ['malzahar', 'zoe', 'leblanc', 'silco', 'elise'], synergyTags: ['AP']
  },
  {
    id: 'steraks_gage', apiName: 'TFT_Item_SteraksGage', name: "Sterak's Gage", nameVi: 'Móng Vuốt Sterak',
    category: 'craftable', tier: 'A', avgPlace: 4.27, top4Rate: 53.0, winRate: 12.8,
    composition: ['bf_sword', 'giants_belt'], statsText: '+15% AD, +200 HP',
    description: 'Once per combat at 60% HP, gain +25% Max HP and +35% AD.',
    descriptionVi: 'Khi còn 60% Máu, tăng +25% Máu tối đa và +35% SMCK.',
    bestHolders: ['vi', 'ambessa', 'sevika', 'mordekaiser'], synergyTags: ['Fighter', 'AD']
  },
  {
    id: 'rabadons_deathcap', apiName: 'TFT_Item_RabadonsDeathcap', name: "Rabadon's Deathcap", nameVi: 'Mũ Phù Thủy Rabadon',
    category: 'craftable', tier: 'A', avgPlace: 4.26, top4Rate: 53.1, winRate: 13.2,
    composition: ['needlessly_large_rod', 'needlessly_large_rod'], statsText: '+50 AP, +15% Damage Amp',
    description: 'Massive Ability Power and flat Damage Amplification.',
    descriptionVi: 'Cung cấp lượng SMPT cực lớn cùng 15% Khuếch đại Sát thương.',
    bestHolders: ['zoe', 'leblanc', 'heimerdinger', 'rumble'], synergyTags: ['AP']
  },
  {
    id: 'red_buff', apiName: 'TFT_Item_RapidFireCannon', name: 'Red Buff', nameVi: 'Bùa Đỏ',
    category: 'craftable', tier: 'S', avgPlace: 4.17, top4Rate: 54.8, winRate: 13.9,
    composition: ['recurve_bow', 'recurve_bow'], statsText: '+40% AS, +6% Damage Amp',
    description: 'Attacks and Abilities apply Burn and Wound for 5 seconds.',
    descriptionVi: 'Đòn đánh và kỹ năng gây Thiêu Đốt và Vết Thương Sâu trong 5 giây.',
    bestHolders: ['twitch', 'jinx', 'kogmaw', 'corki'], synergyTags: ['AS', 'AD']
  },
  {
    id: 'hand_of_justice', apiName: 'TFT_Item_UnstableConcoction', name: 'Hand of Justice', nameVi: 'Bàn Tay Công Lý',
    category: 'craftable', tier: 'A', avgPlace: 4.28, top4Rate: 52.9, winRate: 12.9,
    composition: ['tear', 'sparring_gloves'], statsText: '+15 Mana, +20% Crit',
    description: 'Gain 15% AD/AP and 15% Omnivamp; doubles one effect randomly each round.',
    descriptionVi: 'Nhận 15% SMCK/SMPT và 15% Hút máu toàn phần; gấp đôi một chỉ số mỗi vòng.',
    bestHolders: ['ekko', 'ambessa', 'vi', 'sevika', 'rumble'], synergyTags: ['Crit', 'Sustain', 'Fighter']
  },

  // ARTIFACTS (Tạo Tác — Ranked Tier S/A/B/C)
  {
    id: 'art_manazane', apiName: 'TFT_Item_Artifact_Manazane', name: 'Manazane', nameVi: 'Thần Kiếm Muramana',
    category: 'artifact', tier: 'S', avgPlace: 3.74, top4Rate: 62.8, winRate: 19.4,
    statsText: '+15% AD, +15% AS, +15 Mana',
    description: 'Once per combat: after casting an Ability, restore 120 Mana over 5 seconds.',
    descriptionVi: 'Mỗi giao tranh 1 lần: sau khi tung chiêu đầu tiên, hồi 120 Năng lượng trong 5 giây.',
    bestHolders: ['heimerdinger', 'zoe', 'malzahar', 'caitlyn', 'leblanc'], synergyTags: ['Mana', 'AP', 'AD']
  },
  {
    id: 'art_sniper_focus', apiName: 'TFT_Item_Artifact_SnipersFocus', name: "Sniper's Focus", nameVi: 'Kính Nhắm Thiện Xạ',
    category: 'artifact', tier: 'S', avgPlace: 3.81, top4Rate: 61.5, winRate: 18.6,
    statsText: '+15% AD, +15 AP, +15% AS, +1 Range',
    description: '+1 Attack Range. Deal +9% increased damage for each hex between holder and target.',
    descriptionVi: '+1 tầm đánh. Gây thêm +9% sát thương với mỗi ô khoảng cách giữa chủ sở hữu và mục tiêu.',
    bestHolders: ['twitch', 'jinx', 'caitlyn', 'kogmaw', 'ambessa'], synergyTags: ['AD', 'AS', 'AP']
  },
  {
    id: 'art_fishbones', apiName: 'TFT_Item_Artifact_Fishbones', name: 'Fishbones', nameVi: 'Xương Cá',
    category: 'artifact', tier: 'S', avgPlace: 3.85, top4Rate: 60.4, winRate: 17.8,
    statsText: '+20% AD, +30% AS',
    description: 'Doubles Attack Range and causes each attack to target a random enemy.',
    descriptionVi: 'Nhân đôi tầm đánh và mỗi đòn đánh nhắm ngẫu nhiên vào một kẻ địch (cực mạnh để hạ tuyến sau).',
    bestHolders: ['twitch', 'jinx', 'draven', 'corki', 'caitlyn'], synergyTags: ['AD', 'AS']
  },
  {
    id: 'art_zhonyas', apiName: 'TFT_Item_Artifact_ZhonyasParadox', name: "Zhonya's Paradox", nameVi: 'Nghịch Lý Zhonya',
    category: 'artifact', tier: 'S', avgPlace: 3.88, top4Rate: 59.8, winRate: 17.2,
    statsText: '+45 AP, +30 Armor, +30 MR',
    description: 'Once per combat at 40% Health, become invulnerable and untargetable for 3 seconds.',
    descriptionVi: 'Khi còn 40% Máu, trở nên bất tử và không thể bị chỉ định trong 3 giây.',
    bestHolders: ['ekko', 'rumble', 'mordekaiser', 'swain', 'zoe'], synergyTags: ['AP', 'Fighter', 'Tank']
  },
  {
    id: 'art_talisman', apiName: 'TFT_Item_Artifact_TalismanOfAscension', name: 'Talisman of Ascension', nameVi: 'Bùa Thăng Hoa',
    category: 'artifact', tier: 'S', avgPlace: 3.92, top4Rate: 58.9, winRate: 16.9,
    statsText: '+400 HP, +20% AD, +20 AP',
    description: 'After 22 seconds, gain +100% Max Health and +120% Damage for the rest of combat.',
    descriptionVi: 'Sau 22 giây giao tranh, nhận +100% Máu tối đa và +120% Sát thương đến hết trận.',
    bestHolders: ['mundo', 'illaoi', 'garen', 'mordekaiser', 'swain'], synergyTags: ['Tank', 'Fighter']
  },
  {
    id: 'art_rapidfire', apiName: 'TFT_Item_Artifact_RapidFirecannon', name: 'Rapid Firecannon', nameVi: 'Đại Bác Liên Thanh',
    category: 'artifact', tier: 'S', avgPlace: 3.90, top4Rate: 59.3, winRate: 17.5,
    statsText: '+66% AS, +1 Range',
    description: 'Gain +1 Attack Range, increased by 1 whenever the holder scores a takedown.',
    descriptionVi: '+1 tầm đánh, tăng thêm 1 tầm đánh mỗi khi hạ gục kẻ địch (rất hợp đấu sĩ tay ngắn).',
    bestHolders: ['mordekaiser', 'ambessa', 'vi', 'sevika', 'draven'], synergyTags: ['AS', 'Fighter', 'AD']
  },
  {
    id: 'art_blighting_jewel', apiName: 'TFT_Item_Artifact_BlightingJewel', name: 'Blighting Jewel', nameVi: 'Đá Hắc Hóa',
    category: 'artifact', tier: 'A', avgPlace: 4.01, top4Rate: 57.4, winRate: 15.8,
    statsText: '+40 AP',
    description: 'Dealing magic damage reduces Magic Resist by 4. At 0 MR, holder gains 5 Mana per hit.',
    descriptionVi: 'Gây sát thương phép trừ 4 Kháng phép mục tiêu. Khi mục tiêu còn 0 Kháng phép, hồi 5 Năng lượng mỗi lần gây sát thương.',
    bestHolders: ['malzahar', 'heimerdinger', 'silco', 'leblanc'], synergyTags: ['AP', 'Mana']
  },
  {
    id: 'art_silvermere', apiName: 'TFT_Item_Artifact_SilvermereDawn', name: 'Silvermere Dawn', nameVi: 'Chùy Bạch Ngân',
    category: 'artifact', tier: 'A', avgPlace: 4.05, top4Rate: 56.8, winRate: 15.4,
    statsText: '+120% AD, +50 Armor, +50 MR',
    description: 'Grants stun immunity; attacks stun target for 0.8s. Attack speed is locked at 0.5.',
    descriptionVi: 'Miễn nhiễm làm choáng; đòn đánh làm choáng mục tiêu 0.8 giây. Khóa Tốc đánh ở 0.5.',
    bestHolders: ['vi', 'ambessa', 'sevika', 'garen'], synergyTags: ['Fighter', 'AD', 'Tank']
  },
  {
    id: 'art_wits_end', apiName: 'TFT_Item_Artifact_WitsEnd', name: "Wit's End", nameVi: 'Đao Tím',
    category: 'artifact', tier: 'A', avgPlace: 4.08, top4Rate: 56.1, winRate: 14.9,
    statsText: '+30% AS, +30 MR',
    description: 'Attacks deal bonus magic damage and heal for 35% of all magic damage dealt.',
    descriptionVi: 'Đòn đánh gây thêm sát thương phép và hồi máu bằng 35% sát thương phép gây ra.',
    bestHolders: ['kogmaw', 'mordekaiser', 'ekko', 'twitch'], synergyTags: ['AS', 'AP', 'Sustain']
  },
  {
    id: 'art_innervating_locket', apiName: 'TFT_Item_Artifact_InnervatingLocket', name: 'Innervating Locket', nameVi: 'Dây Chuyền Tự Lực',
    category: 'artifact', tier: 'S', avgPlace: 3.89, top4Rate: 59.6, winRate: 17.0,
    statsText: '+150 HP, +15 Mana',
    description: 'Gain 2% of Max Mana when hit. Casting restores 20% Max Health over 3 seconds.',
    descriptionVi: 'Nhận 2% Năng lượng tối đa khi bị đánh trúng. Tung chiêu hồi 20% Máu tối đa trong 3 giây.',
    bestHolders: ['scar', 'mundo', 'illaoi', 'swain', 'garen'], synergyTags: ['Tank', 'Mana', 'Sustain']
  },
  {
    id: 'art_prowlers_claw', apiName: 'TFT_Item_Artifact_ProwlersClaw', name: "Prowler's Claw", nameVi: 'Móng Vuốt Ám Muội',
    category: 'artifact', tier: 'A', avgPlace: 4.12, top4Rate: 55.2, winRate: 14.6,
    statsText: '+40% AD, +40% Crit',
    description: 'After killing a target, shed negative effects and dash to the farthest enemy within 4 hexes.',
    descriptionVi: 'Hạ gục mục tiêu sẽ giải khống chế và lướt đến kẻ địch xa nhất, tăng chí mạng cho đòn tiếp theo.',
    bestHolders: ['ambessa', 'vi', 'ekko', 'sevika'], synergyTags: ['AD', 'Crit', 'Fighter']
  },
  {
    id: 'art_mittens', apiName: 'TFT_Item_Artifact_Mittens', name: 'Mittens', nameVi: 'Găng Tay Đấu Sĩ',
    category: 'artifact', tier: 'B', avgPlace: 4.24, top4Rate: 53.1, winRate: 13.0,
    statsText: '+60% AS, +20% Durability',
    description: 'Shrinks the holder, granting movement speed, Chill immunity, and massive Attack Speed.',
    descriptionVi: 'Thu nhỏ kích thước, miễn nhiễm làm chậm, tăng tốc chạy, 20% Chống chịu và 60% Tốc đánh.',
    bestHolders: ['ekko', 'ambessa', 'vi', 'twitch'], synergyTags: ['AS', 'Fighter']
  },

  // RADIANT ITEMS (Trang bị Ánh Sáng)
  {
    id: 'rad_rageblade', apiName: 'TFT5_Item_GuinsoosRagebladeRadiant', name: "Guinsoo's Reckoning", nameVi: 'Cuồng Đao Guinsoo (Ánh Sáng)',
    category: 'radiant', tier: 'S', avgPlace: 3.69, top4Rate: 63.5, winRate: 20.1,
    statsText: '+20% AS, +20 AP',
    description: 'Attacks grant +10% stacking Attack Speed for the rest of combat.',
    descriptionVi: 'Mỗi đòn đánh cộng dồn +10% Tốc độ Đánh (gấp đôi bản thường).',
    bestHolders: ['twitch', 'jinx', 'kogmaw', 'kalista'], synergyTags: ['AS', 'AD', 'AP']
  },
  {
    id: 'rad_shojin', apiName: 'TFT5_Item_SpearOfShojinRadiant', name: 'Spear of Hirana', nameVi: 'Ngọn Giáo Shojin (Ánh Sáng)',
    category: 'radiant', tier: 'S', avgPlace: 3.76, top4Rate: 62.1, winRate: 18.9,
    statsText: '+35% AD, +35 AP, +15 Mana',
    description: 'Attacks restore 10 bonus Mana.',
    descriptionVi: 'Đòn đánh hồi thêm 10 Năng lượng cùng chỉ số SMCK/SMPT vượt trội.',
    bestHolders: ['heimerdinger', 'zoe', 'malzahar', 'jinx', 'caitlyn'], synergyTags: ['Mana', 'AP', 'AD']
  },
  {
    id: 'rad_warmog', apiName: 'TFT5_Item_WarmogsArmorRadiant', name: "Warmog's Pride", nameVi: 'Giáp Máu Warmog (Ánh Sáng)',
    category: 'radiant', tier: 'S', avgPlace: 3.78, top4Rate: 61.8, winRate: 18.4,
    statsText: '+1000 HP, +20% Max HP',
    description: 'Regenerate 1.5% Max Health every second.',
    descriptionVi: 'Cộng 1000 Máu, +20% Máu tối đa và hồi 1.5% Máu mỗi giây.',
    bestHolders: ['mundo', 'illaoi', 'garen', 'elise', 'scar'], synergyTags: ['Tank']
  },
  {
    id: 'rad_bloodthirster', apiName: 'TFT5_Item_BloodthirsterRadiant', name: 'Blessed Bloodthirster', nameVi: 'Huyết Kiếm (Ánh Sáng)',
    category: 'radiant', tier: 'S', avgPlace: 3.80, top4Rate: 61.2, winRate: 18.1,
    statsText: '+40% AD, +40 AP, +40% Omnivamp',
    description: 'At 40% HP, gain a 40% Max Health Shield for 5 seconds.',
    descriptionVi: '40% Hút máu toàn phần; khi còn 40% Máu tạo lá chắn bằng 40% Máu tối đa.',
    bestHolders: ['ambessa', 'vi', 'sevika', 'mordekaiser', 'ekko'], synergyTags: ['AD', 'Sustain', 'Fighter']
  },
  {
    id: 'rad_infinity_edge', apiName: 'TFT5_Item_InfinityEdgeRadiant', name: 'Zenith Edge', nameVi: 'Vô Cực Kiếm (Ánh Sáng)',
    category: 'radiant', tier: 'S', avgPlace: 3.83, top4Rate: 60.6, winRate: 17.6,
    statsText: '+65% AD, +75% Crit',
    description: 'Abilities can critically strike with massive bonus Crit Damage.',
    descriptionVi: '+65% SMCK, +75% Tỉ lệ Chí mạng và cho phép kỹ năng chí mạng cực mạnh.',
    bestHolders: ['jinx', 'caitlyn', 'twitch', 'draven', 'ambessa'], synergyTags: ['AD', 'Crit']
  },
  {
    id: 'rad_gargoyle', apiName: 'TFT5_Item_GargoyleStoneplateRadiant', name: 'Dvarapala Stoneplate', nameVi: 'Thú Tượng Thạch Giáp (Ánh Sáng)',
    category: 'radiant', tier: 'A', avgPlace: 3.91, top4Rate: 59.1, winRate: 16.5,
    statsText: '+50 Armor, +50 MR, +250 HP',
    description: 'Gain +20 Armor & MR per targeting enemy and heal 1.5% Max HP/s.',
    descriptionVi: '+20 Giáp & Kháng phép với mỗi kẻ địch nhắm vào và hồi 1.5% Máu mỗi giây.',
    bestHolders: ['illaoi', 'mundo', 'garen', 'scar'], synergyTags: ['Tank']
  },
  {
    id: 'rad_jeweled', apiName: 'TFT5_Item_JeweledGauntletRadiant', name: 'Glamorous Gauntlet', nameVi: 'Găng Bảo Thạch (Ánh Sáng)',
    category: 'radiant', tier: 'A', avgPlace: 3.93, top4Rate: 58.7, winRate: 16.2,
    statsText: '+70 AP, +75% Crit',
    description: 'Abilities critically strike for huge burst magic damage.',
    descriptionVi: '+70 SMPT, +75% Tỉ lệ Chí mạng, tối ưu cho chủ lực phép.',
    bestHolders: ['zoe', 'leblanc', 'silco', 'ekko', 'rumble'], synergyTags: ['AP', 'Crit']
  },

  // EMBLEMS (Ấn Tộc/Hệ)
  { id: 'emb_rebel', apiName: 'TFT_Item_RebelEmblem', name: 'Rebel Emblem', nameVi: 'Ấn Nổi Loạn', category: 'emblem', tier: 'S', avgPlace: 3.79, top4Rate: 61.4, winRate: 18.8, description: 'Holder gains the Rebel trait.', descriptionVi: 'Tướng sở hữu nhận thêm tộc Nổi Loạn.', synergyTags: ['rebel'] },
  { id: 'emb_conqueror', apiName: 'TFT_Item_ConquerorEmblem', name: 'Conqueror Emblem', nameVi: 'Ấn Chinh Phục', category: 'emblem', tier: 'S', avgPlace: 3.84, top4Rate: 60.2, winRate: 18.2, description: 'Holder gains the Conqueror trait.', descriptionVi: 'Tướng sở hữu nhận thêm tộc Chinh Phục.', synergyTags: ['conqueror'] },
  { id: 'emb_sorcerer', apiName: 'TFT_Item_SorcererEmblem', name: 'Sorcerer Emblem', nameVi: 'Ấn Phù Thủy', category: 'emblem', tier: 'A', avgPlace: 3.96, top4Rate: 58.1, winRate: 16.0, description: 'Holder gains the Sorcerer trait.', descriptionVi: 'Tướng sở hữu nhận thêm hệ Phù Thủy.', synergyTags: ['sorcerer'] },
  { id: 'emb_sniper', apiName: 'TFT_Item_SniperEmblem', name: 'Sniper Emblem', nameVi: 'Ấn Bắn Tỉa', category: 'emblem', tier: 'S', avgPlace: 3.87, top4Rate: 59.9, winRate: 17.1, description: 'Holder gains the Sniper trait.', descriptionVi: 'Tướng sở hữu nhận thêm hệ Bắn Tỉa.', synergyTags: ['sniper'] },
  { id: 'emb_ambusher', apiName: 'TFT_Item_AmbusherEmblem', name: 'Ambusher Emblem', nameVi: 'Ấn Phục Kích', category: 'emblem', tier: 'A', avgPlace: 3.98, top4Rate: 57.6, winRate: 15.7, description: 'Holder gains the Ambusher trait.', descriptionVi: 'Tướng sở hữu nhận thêm hệ Phục Kích.', synergyTags: ['ambusher'] },
  { id: 'emb_dominator', apiName: 'TFT_Item_DominatorEmblem', name: 'Dominator Emblem', nameVi: 'Ấn Thống Trị', category: 'emblem', tier: 'A', avgPlace: 4.02, top4Rate: 56.9, winRate: 15.1, description: 'Holder gains the Dominator trait.', descriptionVi: 'Tướng sở hữu nhận thêm hệ Thống Trị.', synergyTags: ['dominator'] }
];

export const BUILTIN_CHAMPIONS: TftChampion[] = [
  // 5-cost
  {
    id: 'jinx', apiName: 'TFT_Jinx', name: 'Jinx', cost: 5, traits: ['rebel', 'ambusher'], role: 'AD Carry',
    abilityName: 'Super Mega Death Rocket!', abilityDesc: 'Cycles between Zap, Flame Chompers, and a massive AoE rocket across the board.',
    stats: { hp: 900, mana: 60, initialMana: 0, ad: 68, as: 0.85, armor: 30, mr: 30, range: 4 },
    bisItems: ['infinity_edge', 'spear_of_shojin', 'last_whisper'], altItems: ['guinsoos_rageblade', 'red_buff'],
    bestArtifacts: ['art_sniper_focus', 'art_fishbones', 'art_manazane']
  },
  {
    id: 'caitlyn', apiName: 'TFT_Caitlyn', name: 'Caitlyn', cost: 5, traits: ['academy', 'sniper'], role: 'AD Carry',
    abilityName: 'Air Raid', abilityDesc: 'Calls an airship bombing run across the battlefield shredding armor and sniping backline carries.',
    stats: { hp: 850, mana: 90, initialMana: 20, ad: 82, as: 0.8, armor: 30, mr: 30, range: 5 },
    bisItems: ['infinity_edge', 'spear_of_shojin', 'last_whisper'], altItems: ['red_buff', 'guinsoos_rageblade'],
    bestArtifacts: ['art_sniper_focus', 'art_manazane', 'art_fishbones']
  },
  {
    id: 'leblanc', apiName: 'TFT_Leblanc', name: 'LeBlanc', cost: 5, traits: ['sorcerer', 'strategist'], role: 'AP Carry',
    abilityName: 'Ethereal Chains', abilityDesc: 'Chains the nearest enemies together, sharing damage and empowering her next 3 attacks.',
    stats: { hp: 880, mana: 75, initialMana: 20, ad: 50, as: 0.8, armor: 30, mr: 30, range: 4 },
    bisItems: ['spear_of_shojin', 'morellonomicon', 'jeweled_gauntlet'], altItems: ['blue_buff', 'rabadons_deathcap'],
    bestArtifacts: ['art_manazane', 'art_blighting_jewel']
  },
  {
    id: 'rumble', apiName: 'TFT_Rumble', name: 'Rumble', cost: 5, traits: ['bastion', 'strategist'], role: 'Fighter',
    abilityName: 'The Equalizer', abilityDesc: 'Rains burning missiles in a line across the largest clump of enemies and grants a huge Shield.',
    stats: { hp: 1100, mana: 80, initialMana: 25, ad: 65, as: 0.75, armor: 60, mr: 60, range: 1 },
    bisItems: ['bloodthirster', 'jeweled_gauntlet', 'ionic_spark'], altItems: ['hand_of_justice', 'titans_resolve'],
    bestArtifacts: ['art_zhonyas', 'art_innervating_locket']
  },
  {
    id: 'mordekaiser', apiName: 'TFT_Mordekaiser', name: 'Mordekaiser', cost: 5, traits: ['conqueror', 'dominator'], role: 'Fighter',
    abilityName: 'Grasp the Iron', abilityDesc: 'Summons giant claws slamming the battlefield, then enters an empowered sweeping state.',
    stats: { hp: 1150, mana: 90, initialMana: 30, ad: 70, as: 0.7, armor: 60, mr: 60, range: 1 },
    bisItems: ['bloodthirster', 'titans_resolve', 'nashors_tooth'], altItems: ['hand_of_justice', 'jeweled_gauntlet'],
    bestArtifacts: ['art_rapidfire', 'art_zhonyas', 'art_wits_end']
  },
  {
    id: 'sevika', apiName: 'TFT_Sevika', name: 'Sevika', cost: 5, traits: ['slayer', 'bruiser'], role: 'Fighter',
    abilityName: 'High Roller', abilityDesc: 'Spins her slot-machine arm to unleash flamethrower, rocket punch, or jackpot gold burst.',
    stats: { hp: 1100, mana: 60, initialMana: 0, ad: 78, as: 0.8, armor: 55, mr: 55, range: 1 },
    bisItems: ['bloodthirster', 'steraks_gage', 'titans_resolve'], altItems: ['hand_of_justice', 'infinity_edge'],
    bestArtifacts: ['art_silvermere', 'art_rapidfire', 'art_prowlers_claw']
  },
  {
    id: 'malzahar', apiName: 'TFT_Malzahar', name: 'Malzahar', cost: 5, traits: ['scholar', 'sorcerer'], role: 'AP Carry',
    abilityName: 'Malefic Visions', abilityDesc: 'Infects targets with spreading void contagion that reduces MR and deals continuous magic damage.',
    stats: { hp: 850, mana: 65, initialMana: 15, ad: 45, as: 0.8, armor: 30, mr: 30, range: 4 },
    bisItems: ['blue_buff', 'morellonomicon', 'nashors_tooth'], altItems: ['spear_of_shojin', 'rabadons_deathcap'],
    bestArtifacts: ['art_blighting_jewel', 'art_manazane']
  },

  // 4-cost
  {
    id: 'twitch', apiName: 'TFT_Twitch', name: 'Twitch', cost: 4, traits: ['sniper', 'marksman'], role: 'AD Carry',
    abilityName: 'Spray and Pray', abilityDesc: 'Gains infinite range piercing bolts dealing heavy physical damage to all enemies in a line.',
    stats: { hp: 750, mana: 60, initialMana: 0, ad: 70, as: 0.8, armor: 25, mr: 25, range: 4 },
    bisItems: ['guinsoos_rageblade', 'infinity_edge', 'red_buff'], altItems: ['last_whisper', 'spear_of_shojin'],
    bestArtifacts: ['art_sniper_focus', 'art_fishbones', 'art_wits_end']
  },
  {
    id: 'zoe', apiName: 'TFT_Zoe', name: 'Zoe', cost: 4, traits: ['rebel', 'sorcerer'], role: 'AP Carry',
    abilityName: 'Paddle Star!', abilityDesc: 'Launches a bouncing star that ricochets between targets dealing massive AP damage.',
    stats: { hp: 750, mana: 70, initialMana: 20, ad: 45, as: 0.75, armor: 25, mr: 25, range: 4 },
    bisItems: ['spear_of_shojin', 'jeweled_gauntlet', 'nashors_tooth'], altItems: ['rabadons_deathcap', 'morellonomicon'],
    bestArtifacts: ['art_manazane', 'art_zhonyas', 'art_blighting_jewel']
  },
  {
    id: 'heimerdinger', apiName: 'TFT_Heimerdinger', name: 'Heimerdinger', cost: 4, traits: ['academy', 'scholar'], role: 'AP Carry',
    abilityName: 'Hextech Micro-Rockets', abilityDesc: 'Fires escalating waves of homing missiles, adding +1 rocket each cast.',
    stats: { hp: 760, mana: 40, initialMana: 0, ad: 45, as: 0.75, armor: 25, mr: 25, range: 4 },
    bisItems: ['blue_buff', 'nashors_tooth', 'jeweled_gauntlet'], altItems: ['spear_of_shojin', 'rabadons_deathcap'],
    bestArtifacts: ['art_manazane', 'art_blighting_jewel']
  },
  {
    id: 'ambessa', apiName: 'TFT_Ambessa', name: 'Ambessa', cost: 4, traits: ['conqueror', 'quickstriker'], role: 'Fighter',
    abilityName: 'Public Execution', abilityDesc: 'Swaps stances to dash through targets, sweeping chains and executing low-HP enemies.',
    stats: { hp: 980, mana: 80, initialMana: 20, ad: 68, as: 0.8, armor: 50, mr: 50, range: 1 },
    bisItems: ['bloodthirster', 'titans_resolve', 'steraks_gage'], altItems: ['infinity_edge', 'hand_of_justice'],
    bestArtifacts: ['art_rapidfire', 'art_prowlers_claw', 'art_silvermere']
  },
  {
    id: 'vi', apiName: 'TFT_Vi', name: 'Vi', cost: 4, traits: ['slayer', 'vanguard'], role: 'Fighter',
    abilityName: 'Cease and Desist', abilityDesc: 'Shields herself, slams her target into the ground stunning and dealing shockwave damage.',
    stats: { hp: 1000, mana: 80, initialMana: 20, ad: 66, as: 0.75, armor: 55, mr: 55, range: 1 },
    bisItems: ['bloodthirster', 'steraks_gage', 'titans_resolve'], altItems: ['hand_of_justice', 'warmogs_armor'],
    bestArtifacts: ['art_silvermere', 'art_prowlers_claw', 'art_mittens']
  },
  {
    id: 'silco', apiName: 'TFT_Silco', name: 'Silco', cost: 4, traits: ['dominator', 'strategist'], role: 'AP Carry',
    abilityName: 'Shimmer Unbound', abilityDesc: 'Tosses a vial releasing monstrosities that explode and shred enemy frontline.',
    stats: { hp: 760, mana: 70, initialMana: 15, ad: 45, as: 0.75, armor: 25, mr: 25, range: 4 },
    bisItems: ['spear_of_shojin', 'nashors_tooth', 'morellonomicon'], altItems: ['jeweled_gauntlet', 'rabadons_deathcap'],
    bestArtifacts: ['art_manazane', 'art_blighting_jewel']
  },
  {
    id: 'ekko', apiName: 'TFT_Ekko', name: 'Ekko', cost: 4, traits: ['ambusher', 'strategist'], role: 'Assassin',
    abilityName: 'Parallel Convergence', abilityDesc: 'Summons afterimages that strike nearby enemies, shred MR, and heal Ekko.',
    stats: { hp: 920, mana: 60, initialMana: 15, ad: 55, as: 0.8, armor: 45, mr: 45, range: 1 },
    bisItems: ['bloodthirster', 'jeweled_gauntlet', 'hand_of_justice'], altItems: ['ionic_spark', 'titans_resolve'],
    bestArtifacts: ['art_zhonyas', 'art_wits_end', 'art_mittens']
  },
  {
    id: 'corki', apiName: 'TFT_Corki', name: 'Corki', cost: 4, traits: ['marksman', 'academy'], role: 'AD Carry',
    abilityName: 'Gatling Barrage', abilityDesc: 'Strafes to safety while unleashing rapid armor-shredding missiles.',
    stats: { hp: 780, mana: 60, initialMana: 0, ad: 68, as: 0.8, armor: 25, mr: 25, range: 4 },
    bisItems: ['infinity_edge', 'last_whisper', 'red_buff'], altItems: ['spear_of_shojin', 'guinsoos_rageblade'],
    bestArtifacts: ['art_fishbones', 'art_sniper_focus']
  },
  {
    id: 'illaoi', apiName: 'TFT_Illaoi', name: 'Illaoi', cost: 4, traits: ['rebel', 'bastion'], role: 'Tank',
    abilityName: 'Test of Spirit', abilityDesc: 'Gains massive resistances and drains health from all nearby enemies over 3 seconds.',
    stats: { hp: 1120, mana: 90, initialMana: 30, ad: 55, as: 0.65, armor: 60, mr: 60, range: 1 },
    bisItems: ['warmogs_armor', 'gargoyle_stoneplate', 'dragons_claw'], altItems: ['bramble_vest', 'ionic_spark', 'sunfire_cape'],
    bestArtifacts: ['art_innervating_locket', 'art_talisman']
  },
  {
    id: 'mundo', apiName: 'TFT_DrMundo', name: 'Dr. Mundo', cost: 4, traits: ['dominator', 'bruiser'], role: 'Tank',
    abilityName: 'Maximum Dosage', abilityDesc: 'Becomes supercharged, pulsing magic damage around him and healing massive Max HP.',
    stats: { hp: 1150, mana: 85, initialMana: 25, ad: 58, as: 0.65, armor: 55, mr: 55, range: 1 },
    bisItems: ['warmogs_armor', 'dragons_claw', 'bramble_vest'], altItems: ['gargoyle_stoneplate', 'sunfire_cape'],
    bestArtifacts: ['art_talisman', 'art_innervating_locket']
  },
  {
    id: 'garen', apiName: 'TFT_Garen', name: 'Garen', cost: 4, traits: ['watcher', 'academy'], role: 'Tank',
    abilityName: 'Judgment', abilityDesc: 'Gains a Shield, shares Max Health with adjacent allies, and cleaves enemies.',
    stats: { hp: 1120, mana: 95, initialMana: 30, ad: 62, as: 0.65, armor: 60, mr: 60, range: 1 },
    bisItems: ['warmogs_armor', 'gargoyle_stoneplate', 'sunfire_cape'], altItems: ['dragons_claw', 'bramble_vest'],
    bestArtifacts: ['art_talisman', 'art_innervating_locket', 'art_silvermere']
  },
  {
    id: 'elise', apiName: 'TFT_Elise', name: 'Elise', cost: 4, traits: ['bruiser', 'strategist'], role: 'Tank',
    abilityName: 'Rappel / Cocoon', abilityDesc: 'Frontline leaps into the biggest clump stunning AoE; backline launches explosive spiders.',
    stats: { hp: 1050, mana: 90, initialMana: 35, ad: 55, as: 0.7, armor: 55, mr: 55, range: 1 },
    bisItems: ['warmogs_armor', 'ionic_spark', 'morellonomicon'], altItems: ['gargoyle_stoneplate', 'sunfire_cape'],
    bestArtifacts: ['art_zhonyas', 'art_innervating_locket']
  },

  // 3-cost
  {
    id: 'kogmaw', apiName: 'TFT_KogMaw', name: "Kog'Maw", cost: 3, traits: ['sniper', 'watcher'], role: 'AP Carry',
    abilityName: 'Bio-Arcane Barrage', abilityDesc: 'Passively deals bonus magic damage on hit; every cast permanently adds Attack Speed and Range.',
    stats: { hp: 650, mana: 40, initialMana: 0, ad: 45, as: 0.75, armor: 25, mr: 25, range: 4 },
    bisItems: ['guinsoos_rageblade', 'nashors_tooth', 'red_buff'], altItems: ['spear_of_shojin', 'jeweled_gauntlet'],
    bestArtifacts: ['art_sniper_focus', 'art_wits_end', 'art_fishbones']
  },
  {
    id: 'scar', apiName: 'TFT_Scar', name: 'Scar', cost: 3, traits: ['watcher', 'bastion'], role: 'Tank',
    abilityName: 'Crystal Bash', abilityDesc: 'Throws bombs stunning nearest enemies and healing himself massively.',
    stats: { hp: 920, mana: 85, initialMana: 30, ad: 50, as: 0.65, armor: 50, mr: 50, range: 1 },
    bisItems: ['gargoyle_stoneplate', 'warmogs_armor', 'dragons_claw'], altItems: ['bramble_vest', 'sunfire_cape'],
    bestArtifacts: ['art_innervating_locket', 'art_talisman']
  },
  {
    id: 'swain', apiName: 'TFT_Swain', name: 'Swain', cost: 3, traits: ['conqueror', 'sorcerer'], role: 'Tank',
    abilityName: 'Demonic Ascension', abilityDesc: 'Frontline drains HP in an aura; backline hurls crows dealing heavy AP damage.',
    stats: { hp: 900, mana: 80, initialMana: 25, ad: 50, as: 0.7, armor: 50, mr: 50, range: 1 },
    bisItems: ['warmogs_armor', 'ionic_spark', 'gargoyle_stoneplate'], altItems: ['sunfire_cape', 'dragons_claw'],
    bestArtifacts: ['art_zhonyas', 'art_innervating_locket']
  },
  {
    id: 'ezreal', apiName: 'TFT_Ezreal', name: 'Ezreal', cost: 3, traits: ['academy', 'rebel', 'marksman'], role: 'AD Carry',
    abilityName: 'Essence Flux', abilityDesc: 'Fires an explosive arcane bolt that blasts the target and adjacent enemies.',
    stats: { hp: 660, mana: 60, initialMana: 10, ad: 60, as: 0.75, armor: 25, mr: 25, range: 4 },
    bisItems: ['infinity_edge', 'spear_of_shojin', 'last_whisper'], altItems: ['red_buff', 'guinsoos_rageblade'],
    bestArtifacts: ['art_sniper_focus', 'art_manazane']
  },
  {
    id: 'gangplank', apiName: 'TFT_Gangplank', name: 'Gangplank', cost: 3, traits: ['slayer', 'conqueror'], role: 'Fighter',
    abilityName: 'Powder Keg', abilityDesc: 'Cleanses CC and detonates explosive barrels dealing physical AoE damage.',
    stats: { hp: 850, mana: 70, initialMana: 15, ad: 62, as: 0.75, armor: 45, mr: 45, range: 1 },
    bisItems: ['infinity_edge', 'bloodthirster', 'last_whisper'], altItems: ['titans_resolve', 'steraks_gage'],
    bestArtifacts: ['art_prowlers_claw', 'art_silvermere']
  },

  // 2-cost
  {
    id: 'zeri', apiName: 'TFT_Zeri', name: 'Zeri', cost: 2, traits: ['sniper', 'quickstriker'], role: 'AD Carry',
    abilityName: 'Lightning Crash', abilityDesc: 'Every 3rd attack fires chain lightning bouncing between enemies.',
    stats: { hp: 600, mana: 0, initialMana: 0, ad: 52, as: 0.75, armor: 20, mr: 20, range: 4 },
    bisItems: ['guinsoos_rageblade', 'infinity_edge', 'red_buff'], altItems: ['last_whisper'],
    bestArtifacts: ['art_sniper_focus', 'art_fishbones']
  },
  {
    id: 'akali', apiName: 'TFT_Akali', name: 'Akali', cost: 2, traits: ['rebel', 'quickstriker'], role: 'Assassin',
    abilityName: 'Shuriken Flip', abilityDesc: 'Flips away and dashes straight to the farthest enemy within 3 hexes.',
    stats: { hp: 720, mana: 55, initialMana: 10, ad: 52, as: 0.75, armor: 40, mr: 40, range: 1 },
    bisItems: ['hand_of_justice', 'jeweled_gauntlet', 'bloodthirster'], altItems: ['ionic_spark'],
    bestArtifacts: ['art_zhonyas', 'art_prowlers_claw']
  },
  {
    id: 'sett', apiName: 'TFT_Sett', name: 'Sett', cost: 2, traits: ['rebel', 'bruiser'], role: 'Tank',
    abilityName: 'Facebreaker', abilityDesc: 'Slams two enemies together stunning them and gaining a Shield.',
    stats: { hp: 820, mana: 85, initialMana: 30, ad: 55, as: 0.65, armor: 45, mr: 45, range: 1 },
    bisItems: ['warmogs_armor', 'sunfire_cape', 'gargoyle_stoneplate'], altItems: ['dragons_claw']
  },
  {
    id: 'camille', apiName: 'TFT_Camille', name: 'Camille', cost: 2, traits: ['ambusher', 'slayer'], role: 'Fighter',
    abilityName: 'Adaptive Sweep', abilityDesc: 'Strikes for true/physical damage and heals based on damage dealt.',
    stats: { hp: 780, mana: 55, initialMana: 10, ad: 56, as: 0.75, armor: 45, mr: 45, range: 1 },
    bisItems: ['bloodthirster', 'titans_resolve', 'hand_of_justice'], altItems: ['steraks_gage']
  },

  // 1-cost
  {
    id: 'draven', apiName: 'TFT_Draven', name: 'Draven', cost: 1, traits: ['conqueror', 'slayer'], role: 'AD Carry',
    abilityName: 'Spinning Axes', abilityDesc: 'Empowers attacks with spinning axes dealing high bonus AD.',
    stats: { hp: 550, mana: 50, initialMana: 0, ad: 52, as: 0.75, armor: 20, mr: 20, range: 4 },
    bisItems: ['guinsoos_rageblade', 'infinity_edge', 'last_whisper'], altItems: ['bloodthirster'],
    bestArtifacts: ['art_fishbones', 'art_rapidfire']
  },
  {
    id: 'darius', apiName: 'TFT_Darius', name: 'Darius', cost: 1, traits: ['conqueror', 'watcher'], role: 'Tank',
    abilityName: 'Decimate', abilityDesc: 'Spins his axe dealing physical damage and healing based on missing HP.',
    stats: { hp: 700, mana: 70, initialMana: 20, ad: 50, as: 0.65, armor: 40, mr: 40, range: 1 },
    bisItems: ['warmogs_armor', 'sunfire_cape', 'gargoyle_stoneplate'], altItems: ['bramble_vest']
  },
  {
    id: 'irelia', apiName: 'TFT_Irelia', name: 'Irelia', cost: 1, traits: ['rebel', 'bastion'], role: 'Tank',
    abilityName: 'Defiant Dance', abilityDesc: 'Enters defensive stance gaining shield and reflecting damage.',
    stats: { hp: 700, mana: 75, initialMana: 25, ad: 48, as: 0.65, armor: 40, mr: 40, range: 1 },
    bisItems: ['gargoyle_stoneplate', 'warmogs_armor', 'sunfire_cape'], altItems: ['dragons_claw']
  },
  {
    id: 'lux', apiName: 'TFT_Lux', name: 'Lux', cost: 1, traits: ['academy', 'sorcerer'], role: 'AP Carry',
    abilityName: 'Prismatic Barrier', abilityDesc: 'Shields lowest-HP ally and empowers her next attack with magic burst.',
    stats: { hp: 550, mana: 60, initialMana: 10, ad: 40, as: 0.7, armor: 20, mr: 20, range: 4 },
    bisItems: ['spear_of_shojin', 'jeweled_gauntlet', 'nashors_tooth'], altItems: ['rabadons_deathcap']
  }
];

export const BUILTIN_AUGMENTS: TftAugment[] = [
  {
    id: 'aug_portable_forge', name: 'Portable Forge', nameVi: 'Lò Rèn Di Động', rarity: 'gold', tier: 'S',
    avgPlace: 3.92, top4Rate: 58.9, winRate: 16.5,
    description: 'Open an Armory and choose 1 of 4 unique Artifacts.',
    descriptionVi: 'Mở kho vũ khí và chọn 1 trong 4 Tạo Tác độc nhất.',
    tags: ['Artifact', 'Combat', 'Flex']
  },
  {
    id: 'aug_living_forge', name: 'Living Forge', nameVi: 'Lò Rèn Thần Thoại', rarity: 'prismatic', tier: 'S',
    avgPlace: 3.75, top4Rate: 62.4, winRate: 19.2,
    description: 'Gain a random Artifact Anvil now and after every 10 player combats.',
    descriptionVi: 'Nhận ngay 1 Gói Tạo Tác và thêm 1 gói sau mỗi 10 vòng giao tranh với người chơi.',
    tags: ['Artifact', 'Scaling']
  },
  {
    id: 'aug_radiant_relics', name: 'Radiant Relics', nameVi: 'Kho Báu Ánh Sáng', rarity: 'prismatic', tier: 'S',
    avgPlace: 3.84, top4Rate: 60.8, winRate: 17.8,
    description: 'Choose 1 of 5 Radiant items and gain a Magnetic Remover.',
    descriptionVi: 'Chọn 1 trong 5 Trang bị Ánh Sáng và nhận thêm 1 Nam Châm Hoàng Kim.',
    tags: ['Radiant', 'Combat']
  },
  {
    id: 'aug_rebel_crest', name: 'Rebel Crest', nameVi: 'Huy Hiệu Nổi Loạn', rarity: 'gold', tier: 'S',
    avgPlace: 3.86, top4Rate: 60.1, winRate: 18.0,
    description: 'Gain a Rebel Emblem and an Akali.',
    descriptionVi: 'Nhận 1 Ấn Nổi Loạn và 1 tướng Akali.',
    tags: ['Emblem', 'rebel']
  },
  {
    id: 'aug_conqueror_crest', name: 'Conqueror Crest', nameVi: 'Huy Hiệu Chinh Phục', rarity: 'gold', tier: 'S',
    avgPlace: 3.90, top4Rate: 59.4, winRate: 17.4,
    description: 'Gain a Conqueror Emblem and a Swain.',
    descriptionVi: 'Nhận 1 Ấn Chinh Phục và 1 tướng Swain.',
    tags: ['Emblem', 'conqueror']
  },
  {
    id: 'aug_prismatic_ticket', name: 'Prismatic Ticket', nameVi: 'Vé Kim Cương', rarity: 'prismatic', tier: 'S',
    avgPlace: 3.81, top4Rate: 61.2, winRate: 18.6,
    description: 'Each time your Shop is rerolled, you have a 45% chance to gain a free reroll.',
    descriptionVi: 'Mỗi lần đổi cửa hàng có 45% cơ hội nhận thêm 1 lượt đổi miễn phí (cực mạnh cho bài reroll 3 sao).',
    tags: ['Reroll', 'Econ']
  },
  {
    id: 'aug_hedge_fund', name: 'Hedge Fund', nameVi: 'Quỹ Phòng Hộ', rarity: 'prismatic', tier: 'A',
    avgPlace: 4.08, top4Rate: 56.2, winRate: 15.9,
    description: 'Gain 22 gold. Your max interest is increased to 10.',
    descriptionVi: 'Nhận ngay 22 vàng. Lợi tức tối đa tăng lên 10 vàng mỗi vòng.',
    tags: ['Econ', 'Fast 9']
  },
  {
    id: 'aug_pandoras_bench', name: "Pandora's Bench", nameVi: 'Hàng Chờ Pandora', rarity: 'silver', tier: 'S',
    avgPlace: 4.02, top4Rate: 57.5, winRate: 16.4,
    description: 'Gain 2 gold. Start of every round, champions on your 3 rightmost bench slots transform into random champions of the same cost.',
    descriptionVi: 'Nhận 2 vàng. 3 ô ngoài cùng bên phải hàng chờ biến đổi thành tướng ngẫu nhiên cùng giá tiền mỗi vòng (rất dễ lên 3 sao).',
    tags: ['Reroll', '3-Star']
  },
  {
    id: 'aug_big_grab_bag', name: 'Big Grab Bag', nameVi: 'Túi Đồ Siêu Hùng', rarity: 'gold', tier: 'A',
    avgPlace: 4.10, top4Rate: 55.8, winRate: 14.3,
    description: 'Gain 3 random components, 2 gold, and 1 Reforger.',
    descriptionVi: 'Nhận 3 mảnh trang bị ngẫu nhiên, 2 vàng và 1 Búa Rèn.',
    tags: ['Items', 'Flex']
  },
  {
    id: 'aug_item_grab_bag', name: 'Item Grab Bag I', nameVi: 'Túi Đồ Nhỏ', rarity: 'silver', tier: 'A',
    avgPlace: 4.19, top4Rate: 54.0, winRate: 13.1,
    description: 'Gain 1 random completed item and 1 Reforger.',
    descriptionVi: 'Nhận 1 trang bị hoàn chỉnh ngẫu nhiên và 1 Búa Rèn.',
    tags: ['Items']
  },
  {
    id: 'aug_jeweled_lotus', name: 'Jeweled Lotus II', nameVi: 'Khảm Bảo Thạch II', rarity: 'gold', tier: 'S',
    avgPlace: 3.96, top4Rate: 58.3, winRate: 16.0,
    description: 'Your team gains +20% Crit Chance and their Abilities can critically strike.',
    descriptionVi: 'Toàn đội nhận +20% Tỉ lệ Chí mạng và kỹ năng có thể chí mạng.',
    tags: ['Combat', 'AP', 'AD']
  },
  {
    id: 'aug_golden_remover', name: 'Latent Forge', nameVi: 'Lò Rèn Tiềm Ẩn', rarity: 'silver', tier: 'A',
    avgPlace: 4.12, top4Rate: 55.2, winRate: 14.4,
    description: 'After 8 player combats, gain an Artifact Anvil.',
    descriptionVi: 'Sau 8 vòng đấu với người chơi, nhận 1 Gói Tạo Tác.',
    tags: ['Artifact', 'Scaling']
  }
];

export const BUILTIN_COMPS: TeamComp[] = [
  {
    id: 'comp_rebel_7',
    name: '7 Rebel Jinx & Zoe',
    nameVi: '7 Nổi Loạn — Jinx & Zoe',
    tier: 'S',
    playstyle: 'Fast 8',
    difficulty: 'Dễ',
    avgPlace: 3.88,
    top4Rate: 59.8,
    winRate: 17.6,
    pickRate: 11.4,
    units: [
      { championId: 'illaoi', row: 0, col: 3, stars: 2, items: ['warmogs_armor', 'gargoyle_stoneplate', 'dragons_claw'], isCarry: false },
      { championId: 'sett', row: 0, col: 2, stars: 2, items: ['sunfire_cape'] },
      { championId: 'irelia', row: 0, col: 4, stars: 2, items: [] },
      { championId: 'rumble', row: 0, col: 5, stars: 2, items: ['ionic_spark'] },
      { championId: 'akali', row: 1, col: 1, stars: 2, items: [] },
      { championId: 'ezreal', row: 3, col: 1, stars: 2, items: [] },
      { championId: 'zoe', row: 3, col: 5, stars: 2, items: ['spear_of_shojin', 'jeweled_gauntlet', 'nashors_tooth'], isCarry: true },
      { championId: 'jinx', row: 3, col: 6, stars: 2, items: ['infinity_edge', 'spear_of_shojin', 'last_whisper'], isCarry: true }
    ],
    coreArtifacts: ['art_manazane', 'art_sniper_focus', 'art_fishbones', 'art_innervating_locket'],
    coreEmblems: ['emb_rebel', 'emb_sorcerer'],
    coreComponents: ['bf_sword', 'tear', 'sparring_gloves', 'giants_belt'],
    coreAugments: ['aug_rebel_crest', 'aug_portable_forge', 'aug_jeweled_lotus'],
    gameplanVi: [
      'Đầu trận: Giữ máu với 3 Nổi Loạn (Irelia, Sett, Akali) + Ezreal cầm đồ cho Jinx/Zoe.',
      'Giữa trận (Stage 3–4): Lên cấp 8 ở 4-2, roll tìm Illaoi 2★, Zoe 2★ và kẹp 7 Nổi Loạn.',
      'Cuối trận: Lên cấp 9 kẹp Rumble + Jinx 2★. Có Ấn Nổi Loạn thì gắn cho Rumble hoặc LeBlanc.'
    ],
    gameplanEn: [
      'Early: Play 3 Rebel opener (Irelia, Sett, Akali) with Ezreal holding AD/AP items.',
      'Mid (Stage 3–4): Fast 8 on 4-2, roll for Illaoi 2★ + Zoe 2★ and stabilize on 7 Rebel.',
      'Late: Push Level 9 for Jinx 2★ + Rumble 2★. Put Rebel Emblem on Rumble or LeBlanc.'
    ]
  },
  {
    id: 'comp_twitch_sniper',
    name: 'Bruiser Sniper Twitch',
    nameVi: 'Đấu Sĩ Bắn Tỉa — Twitch Carry',
    tier: 'S',
    playstyle: 'Fast 8',
    difficulty: 'Dễ',
    avgPlace: 3.94,
    top4Rate: 58.6,
    winRate: 16.4,
    pickRate: 10.2,
    units: [
      { championId: 'mundo', row: 0, col: 3, stars: 2, items: ['warmogs_armor', 'dragons_claw', 'bramble_vest'] },
      { championId: 'elise', row: 0, col: 2, stars: 2, items: ['sunfire_cape', 'morellonomicon'] },
      { championId: 'sett', row: 0, col: 4, stars: 2, items: [] },
      { championId: 'sevika', row: 0, col: 5, stars: 2, items: ['bloodthirster', 'steraks_gage'] },
      { championId: 'vi', row: 0, col: 1, stars: 2, items: [] },
      { championId: 'kogmaw', row: 3, col: 1, stars: 2, items: [] },
      { championId: 'caitlyn', row: 3, col: 5, stars: 2, items: ['infinity_edge', 'last_whisper'] },
      { championId: 'twitch', row: 3, col: 6, stars: 2, items: ['guinsoos_rageblade', 'infinity_edge', 'red_buff'], isCarry: true }
    ],
    coreArtifacts: ['art_sniper_focus', 'art_fishbones', 'art_talisman', 'art_innervating_locket'],
    coreEmblems: ['emb_sniper'],
    coreComponents: ['recurve_bow', 'bf_sword', 'giants_belt', 'needlessly_large_rod'],
    coreAugments: ['aug_portable_forge', 'aug_radiant_relics', 'aug_hedge_fund'],
    gameplanVi: [
      'Đầu trận: Ghép Cuồng Đao Guinsoo sớm cho Zeri hoặc Draven giữ máu.',
      'Giữa trận: Kẹp 4 Đấu Sĩ + 2 Bắn Tỉa, giữ kinh tế lên cấp 8 ở 4-2.',
      'Cuối trận: Roll Twitch 2★ + Dr. Mundo 2★ làm trụ cột, lên 9 bổ sung Caitlyn & Sevika.'
    ],
    gameplanEn: [
      'Early: Slam Guinsoo Rageblade on Zeri or Draven behind a Bruiser frontline.',
      'Mid: Maintain 50g econ to reach Level 8 at 4-2.',
      'Late: Stabilize with Twitch 2★ + Dr. Mundo 2★, then go 9 for Caitlyn + Sevika.'
    ]
  },
  {
    id: 'comp_academy_heimer',
    name: 'Academy Scholar Heimerdinger',
    nameVi: 'Học Viện Học Giả — Heimerdinger',
    tier: 'S',
    playstyle: 'Fast 8',
    difficulty: 'Trung bình',
    avgPlace: 3.97,
    top4Rate: 58.1,
    winRate: 15.9,
    pickRate: 9.1,
    units: [
      { championId: 'garen', row: 0, col: 3, stars: 2, items: ['warmogs_armor', 'gargoyle_stoneplate', 'sunfire_cape'] },
      { championId: 'illaoi', row: 0, col: 2, stars: 2, items: ['ionic_spark'] },
      { championId: 'rumble', row: 0, col: 4, stars: 2, items: ['bloodthirster', 'jeweled_gauntlet'] },
      { championId: 'ezreal', row: 3, col: 0, stars: 2, items: [] },
      { championId: 'lux', row: 3, col: 2, stars: 2, items: [] },
      { championId: 'corki', row: 3, col: 4, stars: 2, items: ['infinity_edge', 'last_whisper'] },
      { championId: 'malzahar', row: 3, col: 5, stars: 2, items: ['morellonomicon'] },
      { championId: 'heimerdinger', row: 3, col: 6, stars: 2, items: ['blue_buff', 'nashors_tooth', 'jeweled_gauntlet'], isCarry: true }
    ],
    coreArtifacts: ['art_manazane', 'art_blighting_jewel', 'art_talisman', 'art_zhonyas'],
    coreEmblems: ['emb_sorcerer'],
    coreComponents: ['tear', 'needlessly_large_rod', 'recurve_bow', 'giants_belt'],
    coreAugments: ['aug_portable_forge', 'aug_living_forge', 'aug_big_grab_bag'],
    gameplanVi: [
      'Đầu trận: Chơi Học Viện (Lux, Ezreal) cầm Bùa Xanh / Shojin giữ chuỗi thắng.',
      'Giữa trận: Lên 8 tìm Garen 2★ + Heimerdinger 2★ + Corki phụ sát thương vật lý.',
      'Cuối trận: Lên 9 thêm Rumble & Malzahar. Có Thần Kiếm Muramana hoặc Đá Hắc Hóa cực kỳ bùng nổ.'
    ],
    gameplanEn: [
      'Early: Open Academy with Lux holding Blue Buff / AP items.',
      'Mid: Fast 8 for Garen 2★ + Heimerdinger 2★ + Corki dual carry.',
      'Late: Cap with Rumble & Malzahar on Level 9; Manazane & Blighting Jewel are S+ spikes.'
    ]
  },
  {
    id: 'comp_conqueror_morde',
    name: '6 Conqueror Ambessa & Mordekaiser',
    nameVi: 'Chinh Phục — Ambessa & Mordekaiser',
    tier: 'S',
    playstyle: 'Fast 8',
    difficulty: 'Trung bình',
    avgPlace: 3.91,
    top4Rate: 59.0,
    winRate: 17.9,
    pickRate: 8.8,
    units: [
      { championId: 'swain', row: 0, col: 2, stars: 2, items: ['warmogs_armor', 'ionic_spark'] },
      { championId: 'darius', row: 0, col: 1, stars: 2, items: [] },
      { championId: 'mordekaiser', row: 0, col: 4, stars: 2, items: ['bloodthirster', 'titans_resolve', 'nashors_tooth'], isCarry: true },
      { championId: 'ambessa', row: 0, col: 5, stars: 2, items: ['bloodthirster', 'steraks_gage', 'titans_resolve'], isCarry: true },
      { championId: 'gangplank', row: 0, col: 3, stars: 2, items: [] },
      { championId: 'garen', row: 0, col: 0, stars: 2, items: ['gargoyle_stoneplate'] },
      { championId: 'draven', row: 3, col: 1, stars: 2, items: [] },
      { championId: 'leblanc', row: 3, col: 6, stars: 2, items: ['spear_of_shojin', 'morellonomicon'] }
    ],
    coreArtifacts: ['art_rapidfire', 'art_zhonyas', 'art_prowlers_claw', 'art_silvermere'],
    coreEmblems: ['emb_conqueror'],
    coreComponents: ['bf_sword', 'chain_vest', 'negatron_cloak', 'recurve_bow'],
    coreAugments: ['aug_conqueror_crest', 'aug_living_forge', 'aug_radiant_relics'],
    gameplanVi: [
      'Đầu trận: Đánh chuỗi thắng với 2–4 Chinh Phục (Draven, Darius, Swain) để tích rương chiến lợi phẩm sớm.',
      'Giữa trận: Ghép Huyết Kiếm + Quyền Năng sớm cho Gangplank/Darius giữ đồ hộ Ambessa.',
      'Cuối trận: Kẹp 6 Chinh Phục cùng Mordekaiser (cực mạnh nếu có Đại Bác Liên Thanh hoặc Zhonya).'
    ],
    gameplanEn: [
      'Early: Win-streak with 4 Conqueror early to farm War Chest stacks.',
      'Mid: Slam Bloodthirster + Titan Resolve on Gangplank before moving to Ambessa.',
      'Late: Cap around Mordekaiser 2★ (Rapid Firecannon / Zhonya are insane) + 6 Conqueror.'
    ]
  },
  {
    id: 'comp_kogmaw_reroll',
    name: "Watcher Kog'Maw & Scar Reroll",
    nameVi: 'Giám Sát Reroll — Kog\'Maw & Scar 3★',
    tier: 'A',
    playstyle: 'Slow Roll 7',
    difficulty: 'Dễ',
    avgPlace: 4.08,
    top4Rate: 56.4,
    winRate: 14.8,
    pickRate: 8.4,
    units: [
      { championId: 'scar', row: 0, col: 3, stars: 3, items: ['gargoyle_stoneplate', 'warmogs_armor', 'dragons_claw'], isCarry: true },
      { championId: 'garen', row: 0, col: 2, stars: 2, items: ['sunfire_cape'] },
      { championId: 'darius', row: 0, col: 4, stars: 2, items: [] },
      { championId: 'illaoi', row: 0, col: 5, stars: 2, items: [] },
      { championId: 'zeri', row: 3, col: 2, stars: 2, items: [] },
      { championId: 'caitlyn', row: 3, col: 5, stars: 2, items: ['infinity_edge', 'last_whisper'] },
      { championId: 'kogmaw', row: 3, col: 6, stars: 3, items: ['guinsoos_rageblade', 'nashors_tooth', 'red_buff'], isCarry: true }
    ],
    coreArtifacts: ['art_sniper_focus', 'art_wits_end', 'art_innervating_locket', 'art_talisman'],
    coreEmblems: ['emb_sniper'],
    coreComponents: ['recurve_bow', 'needlessly_large_rod', 'giants_belt', 'chain_vest'],
    coreAugments: ['aug_prismatic_ticket', 'aug_pandoras_bench', 'aug_portable_forge'],
    gameplanVi: [
      'Đầu trận: Ưu tiên ghép Cuồng Đao + đồ tank (Thú Tượng, Giáp Máu). Giữ 50 vàng lên cấp 7.',
      'Giữa trận (Stage 3-5 đến 4-5): Slow roll trên 50 vàng ở cấp 7 để lên Kog\'Maw 3★ và Scar 3★ (nhớ bật Theo dõi thẻ 3★ trên Overlay!).',
      'Cuối trận: Lên 8 kẹp thêm Bắn Tỉa (Caitlyn) hoặc Giám Sát 6. Dây Chuyền Tự Lực trên Scar 3★ cực kỳ bất tử.'
    ],
    gameplanEn: [
      'Early: Prioritize Guinsoo + Gargoyle/Warmog. Econ to Level 7.',
      'Mid: Slow-roll above 50g at Level 7 for Kog\'Maw 3★ and Scar 3★ (track pool via Overlay!).',
      'Late: Push 8 for 4/6 Watcher + Caitlyn. Innervating Locket on Scar 3★ is unkillable.'
    ]
  },
  {
    id: 'comp_ambusher_ekko',
    name: 'Ambusher Ekko & Jinx',
    nameVi: 'Phục Kích — Ekko & Jinx Chí Mạng',
    tier: 'A',
    playstyle: 'Fast 8',
    difficulty: 'Khó',
    avgPlace: 4.11,
    top4Rate: 55.9,
    winRate: 15.2,
    pickRate: 6.5,
    units: [
      { championId: 'ekko', row: 0, col: 4, stars: 2, items: ['bloodthirster', 'jeweled_gauntlet', 'hand_of_justice'], isCarry: true },
      { championId: 'camille', row: 0, col: 2, stars: 2, items: ['titans_resolve'] },
      { championId: 'vi', row: 0, col: 3, stars: 2, items: ['steraks_gage', 'warmogs_armor'] },
      { championId: 'garen', row: 0, col: 1, stars: 2, items: ['gargoyle_stoneplate'] },
      { championId: 'rumble', row: 0, col: 5, stars: 2, items: ['ionic_spark'] },
      { championId: 'zoe', row: 3, col: 1, stars: 2, items: [] },
      { championId: 'jinx', row: 3, col: 6, stars: 2, items: ['infinity_edge', 'spear_of_shojin', 'last_whisper'], isCarry: true }
    ],
    coreArtifacts: ['art_zhonyas', 'art_mittens', 'art_prowlers_claw', 'art_fishbones'],
    coreEmblems: ['emb_ambusher'],
    coreComponents: ['sparring_gloves', 'needlessly_large_rod', 'bf_sword', 'tear'],
    coreAugments: ['aug_jeweled_lotus', 'aug_portable_forge', 'aug_radiant_relics'],
    gameplanVi: [
      'Đầu trận: Chơi Camille / Vi kẹp Phục Kích giữ máu, ưu tiên Găng Đấu Tập và Gậy Quá Khổ.',
      'Giữa trận: Lên 8 tìm Ekko 2★ + Vi 2★ + Garen để tuyến đầu cứng cáp.',
      'Cuối trận: Tìm Jinx kích tối đa mốc Phục Kích. Nghịch Lý Zhonya cho Ekko giúp lật kèo cực mạnh.'
    ],
    gameplanEn: [
      'Early: Play Camille + Vi opener; prioritize Gloves and Rods.',
      'Mid: Level 8 roll for Ekko 2★ + Vi 2★ + Garen frontline.',
      'Late: Add Jinx to maximize Ambusher crit burst; Zhonya on Ekko is massive.'
    ]
  },
  {
    id: 'comp_dominator_silco',
    name: '6 Dominator Silco & Dr. Mundo',
    nameVi: 'Thống Trị — Silco & Dr. Mundo',
    tier: 'A',
    playstyle: 'Fast 8',
    difficulty: 'Trung bình',
    avgPlace: 4.14,
    top4Rate: 55.2,
    winRate: 14.5,
    pickRate: 6.9,
    units: [
      { championId: 'mundo', row: 0, col: 3, stars: 2, items: ['warmogs_armor', 'dragons_claw', 'gargoyle_stoneplate'], isCarry: true },
      { championId: 'mordekaiser', row: 0, col: 4, stars: 2, items: ['bloodthirster', 'titans_resolve'] },
      { championId: 'elise', row: 0, col: 2, stars: 2, items: ['ionic_spark'] },
      { championId: 'swain', row: 0, col: 1, stars: 2, items: [] },
      { championId: 'leblanc', row: 3, col: 4, stars: 2, items: ['morellonomicon'] },
      { championId: 'malzahar', row: 3, col: 5, stars: 2, items: ['blue_buff'] },
      { championId: 'silco', row: 3, col: 6, stars: 2, items: ['spear_of_shojin', 'nashors_tooth', 'jeweled_gauntlet'], isCarry: true }
    ],
    coreArtifacts: ['art_blighting_jewel', 'art_manazane', 'art_talisman', 'art_rapidfire'],
    coreEmblems: ['emb_dominator'],
    coreComponents: ['tear', 'giants_belt', 'needlessly_large_rod', 'recurve_bow'],
    coreAugments: ['aug_portable_forge', 'aug_big_grab_bag', 'aug_hedge_fund'],
    gameplanVi: [
      'Đầu trận: Giữ máu với Đấu Sĩ + Phù Thủy cầm đồ AP cho Silco.',
      'Giữa trận: Lên 8 tìm Mundo 2★ + Silco 2★. Mundo cầm Bùa Thăng Hoa hoặc Giáp Máu gánh cực lâu.',
      'Cuối trận: Kẹp thêm Mordekaiser + LeBlanc + Malzahar để tối đa sát thương phép & Thống Trị.'
    ],
    gameplanEn: [
      'Early: Play Bruiser + Sorcerer opener holding Shojin/Nashor.',
      'Mid: Fast 8 for Mundo 2★ + Silco 2★.',
      'Late: Add Mordekaiser + Malzahar + LeBlanc for endless AP scaling.'
    ]
  },
  {
    id: 'comp_slayer_vi_sevika',
    name: 'Slayer Fighter Vi & Sevika',
    nameVi: 'Đồ Tể Đấu Sĩ — Vi & Sevika',
    tier: 'B',
    playstyle: 'Fast 8',
    difficulty: 'Trung bình',
    avgPlace: 4.24,
    top4Rate: 53.3,
    winRate: 13.4,
    pickRate: 5.2,
    units: [
      { championId: 'vi', row: 0, col: 2, stars: 2, items: ['bloodthirster', 'steraks_gage', 'titans_resolve'], isCarry: true },
      { championId: 'sevika', row: 0, col: 4, stars: 2, items: ['bloodthirster', 'hand_of_justice', 'infinity_edge'], isCarry: true },
      { championId: 'gangplank', row: 0, col: 3, stars: 2, items: ['last_whisper'] },
      { championId: 'camille', row: 0, col: 1, stars: 2, items: [] },
      { championId: 'elise', row: 0, col: 5, stars: 2, items: ['sunfire_cape', 'warmogs_armor'] },
      { championId: 'draven', row: 3, col: 1, stars: 2, items: [] },
      { championId: 'caitlyn', row: 3, col: 6, stars: 2, items: ['spear_of_shojin'] }
    ],
    coreArtifacts: ['art_silvermere', 'art_prowlers_claw', 'art_rapidfire', 'art_mittens'],
    coreEmblems: ['emb_conqueror'],
    coreComponents: ['bf_sword', 'giants_belt', 'negatron_cloak', 'chain_vest'],
    coreAugments: ['aug_portable_forge', 'aug_radiant_relics', 'aug_jeweled_lotus'],
    gameplanVi: [
      'Đầu trận: Chơi Camille + Draven + Darius ghép đồ đấu sĩ sớm (Huyết Kiếm, Sterak).',
      'Giữa trận: Lên 8 tìm Vi 2★ + Gangplank 2★, giữ máu tốt rồi đẩy lên cấp 9.',
      'Cuối trận: Tìm Sevika 2★ để kết liễu trận đấu; Chùy Bạch Ngân trên Vi/Sevika cực mạnh.'
    ],
    gameplanEn: [
      'Early: Play Camille + Draven opener with early fighter slams.',
      'Mid: Roll at 8 for Vi 2★ + Elise 2★.',
      'Late: Cap with Sevika 2★ + Caitlyn; Silvermere Dawn is BiS on Vi/Sevika.'
    ]
  }
];

export const BUILTIN_DATASET: LiveDataState = {
  source: 'builtin',
  setNumber: 13,
  setName: 'TFT Meta Dataset (Built-in + Live Sync Ready)',
  patch: 'Live Ready',
  lastUpdated: Date.now(),
  champions: BUILTIN_CHAMPIONS,
  traits: BUILTIN_TRAITS,
  items: BUILTIN_ITEMS,
  augments: BUILTIN_AUGMENTS,
  comps: BUILTIN_COMPS
};
