import type { LiveDataState, TeamComp, TftAugment, TftChampion, TftItem, TftTrait } from '../types/tft';

const DD = 'https://ddragon.leagueoflegends.com/cdn/16.24.1/img';
const cImg = (file: string) => `${DD}/tft-champion/${file}`;
const iImg = (file: string) => `${DD}/tft-item/${file}`;
const tImg = (file: string) => `${DD}/tft-trait/${file}`;

export const BUILTIN_TRAITS: TftTrait[] = [
  { id: 'juggernaut', name: 'Juggernaut', nameVi: 'Dũng Sĩ', icon: tImg('DA_Juggernaut19.png'), description: 'Nhận Chống Chịu tăng mạnh khi còn dưới 50% Máu.', breakpoints: [2, 4, 6] },
  { id: 'classical', name: 'Classical', nameVi: 'Cổ Điển', icon: tImg('DA_Virtuosos19.png'), description: 'Mê hoặc kẻ địch bằng giai điệu Cổ Điển, tăng Hút Máu và Khuếch Đại Sát Thương ở mốc cao.', breakpoints: [2, 4, 6] },
  { id: 'bodyguard', name: 'Bodyguard', nameVi: 'Vệ Sĩ', icon: tImg('DA_Bodyguard19.png'), description: 'Tăng Giáp lớn và khiêu khích kẻ địch xung quanh, tạo lá chắn đầu giao tranh.', breakpoints: [2, 4, 6] },
  { id: 'pentakill', name: 'Pentakill', nameVi: 'Pentakill', icon: tImg('DA_Pentakill19.png'), description: 'Gây thêm sát thương và giảm sát thương nhận vào; bùng nổ mạnh sau mỗi mạng hạ gục.', breakpoints: [3, 5, 7, 10] },
  { id: 'swiftstriker', name: 'Swiftstriker', nameVi: 'Tốc Kích', icon: tImg('DA_Swiftstriker19.png'), description: 'Cộng dồn Tốc độ Đánh cực nhanh theo thời gian giao tranh.', breakpoints: [2, 3, 4, 5] },
  { id: 'arcanist', name: 'Arcanist', nameVi: 'Pháp Sư', icon: tImg('DA_Arcanist19.png'), description: 'Tăng Sức mạnh Phép thuật cho toàn đội, Pháp Sư nhận gấp đôi.', breakpoints: [2, 4, 6] },
  { id: 'beachpop', name: 'Beach Pop', nameVi: 'Beach Pop', icon: tImg('DA_OceanSong19.png'), description: 'Tạo đợt sóng hồi phục và gia tăng sức mạnh giao tranh cho đội hình.', breakpoints: [2, 4, 6] },
  { id: 'hyperpop', name: 'Hyperpop', nameVi: 'Hyperpop', icon: tImg('DA_GlitterBomb19.png'), description: 'Khi tung chiêu, buff Năng lượng và Tốc độ Đánh cho đồng minh gần nhất.', breakpoints: [2, 3, 4] },
  { id: 'rock', name: 'Rock', nameVi: 'Rock', icon: tImg('DA_DemonVision19.png'), description: 'Tăng chỉ số theo tổng cấp sao của các tướng Rock trên sân.', breakpoints: [2, 3, 5] },
  { id: 'jazz', name: 'Jazz', nameVi: 'Jazz', icon: tImg('DA_Jazz19.png'), description: 'Cộng Máu tối đa và Khuếch đại Sát thương cho mỗi Tộc/Hệ không độc nhất đang kích hoạt.', breakpoints: [2, 3, 4] },
  { id: 'kda', name: 'K/DA', nameVi: 'K/DA', icon: tImg('DA_KDA19.png'), description: 'Tính theo tổng cấp sao tướng K/DA để mở khóa các bản nhạc tăng mạnh Máu, AD & AP.', breakpoints: [3, 5, 7, 10] },
  { id: 'truedamage', name: 'True Damage', nameVi: 'True Damage', icon: tImg('DA_TrueDamage19.png'), description: 'Chuyển đổi A-Side (chuỗi thắng) / B-Side (chuỗi thua) tích Bling & gây sát thương chuẩn.', breakpoints: [2, 4, 6] },
  { id: 'heartsteel', name: 'Heartsteel', nameVi: 'Heartsteel', icon: tImg('DA_Heartsteel19.png'), description: 'Chọn Bias để nhận thưởng cộng dồn cực lớn; bản 19.2 tăng mạnh mốc 7 Heartsteel (+140%).', breakpoints: [3, 5, 7] },
  { id: 'edm', name: 'EDM', nameVi: 'EDM', icon: tImg('DA_EDM19.png'), description: 'Sao chép nhịp điệu kỹ năng giữa các tướng EDM trên bàn cờ.', breakpoints: [2, 3, 4] },
  { id: 'rnb', name: 'R&B', nameVi: 'R&B', icon: tImg('DA_RnB19.png'), description: 'Tạo giai điệu hồi năng lượng và tăng sức mạnh phép thuật ổn định.', breakpoints: [2, 3, 4] },
  { id: 'frontman', name: 'Frontman', nameVi: 'Hát Chính', icon: tImg('DA_Frontman19.png'), description: 'Tướng tuyến đầu Hát Chính nhận lượng chống chịu và lá chắn vượt trội.', breakpoints: [2, 4, 6] },
  { id: 'slayer', name: 'Slayer', nameVi: 'Đồ Tể', icon: tImg('DA_Mosher19.png'), description: 'Nhận Tốc đánh và Hút máu toàn phần tăng theo phần trăm máu đã mất.', breakpoints: [2, 4, 6] },
  { id: 'encore', name: 'Encore', nameVi: 'Encore', icon: tImg('DA_Encore19.png'), description: 'Tái kích hoạt hiệu ứng kỹ năng ở giai đoạn cao trào giao tranh.', breakpoints: [2, 3, 4] },
  { id: 'prodigy', name: 'Prodigy', nameVi: 'Phi Thường', icon: tImg('DA_Prodigy19.png'), description: 'Hồi phục Năng lượng cực nhanh cho chủ lực phép.', breakpoints: [2, 4] },
  { id: 'indie', name: 'Indie', nameVi: 'Indie', icon: tImg('DA_Seraphine19_IndieTrait.png'), description: 'Tộc đặc biệt của Seraphine, tiến hóa theo giai đoạn trận đấu.', breakpoints: [1] },
  { id: 'synthwave', name: 'Synthwave', nameVi: 'Synthwave', icon: tImg('DA_Garen19_UniqueTrait.png'), description: 'Tộc độc nhất của Garen.', breakpoints: [1] },
  { id: 'producer', name: 'Producer', nameVi: 'Nhà Sản Xuất', icon: tImg('DA_Sona19_UniqueTrait.png'), description: 'Tộc 7 vàng độc nhất của Sona — linh hoạt ghép vào mọi ban nhạc.', breakpoints: [1] },
  { id: 'one_monster_band', name: 'One Monster Band', nameVi: 'Quái Vật Solo', icon: tImg('DA_BaronNashor19_UniqueTrait.png'), description: 'Tộc 7 vàng độc nhất của Baron Nashor (chiếm 2 ô đội hình).', breakpoints: [1] },
  { id: 'boyband', name: 'Boy Band', nameVi: 'Boy Band', icon: tImg('DA_Rakan19_UniqueTrait.png'), description: 'Tộc 7 vàng độc nhất của Rakan.', breakpoints: [1] }
];

export const BUILTIN_ITEMS: TftItem[] = [
  // Base Components (Riot Data Dragon 16.24.1)
  { id: 'bf_sword', apiName: 'DA_Component_BFSword', name: 'B.F. Sword', nameVi: 'Kiếm B.F.', category: 'component', icon: iImg('DA_Component_BFSword.png'), description: '+10% Attack Damage', descriptionVi: '+10% Sức mạnh Công kích', statsText: '+10% AD', synergyTags: ['AD'] },
  { id: 'recurve_bow', apiName: 'DA_Component_RecurveBow', name: 'Recurve Bow', nameVi: 'Cung Gỗ', category: 'component', icon: iImg('DA_Component_RecurveBow.png'), description: '+10% Attack Speed', descriptionVi: '+10% Tốc độ Đánh', statsText: '+10% AS', synergyTags: ['AS'] },
  { id: 'needlessly_large_rod', apiName: 'DA_Component_NeedlesslyLargeRod', name: 'Needlessly Large Rod', nameVi: 'Gậy Quá Khổ', category: 'component', icon: iImg('DA_Component_NeedlesslyLargeRod.png'), description: '+10 Ability Power', descriptionVi: '+10 Sức mạnh Phép thuật', statsText: '+10 AP', synergyTags: ['AP'] },
  { id: 'tear', apiName: 'DA_Component_TearOfTheGoddess', name: 'Tear of the Goddess', nameVi: 'Nước Mắt Nữ Thần', category: 'component', icon: iImg('DA_Component_TearOfTheGoddess.png'), description: '+15 Mana', descriptionVi: '+15 Năng lượng', statsText: '+15 Mana', synergyTags: ['Mana'] },
  { id: 'chain_vest', apiName: 'DA_Component_ChainVest', name: 'Chain Vest', nameVi: 'Giáp Lưới', category: 'component', icon: iImg('DA_Component_ChainVest.png'), description: '+20 Armor', descriptionVi: '+20 Giáp', statsText: '+20 Armor', synergyTags: ['Tank'] },
  { id: 'negatron_cloak', apiName: 'DA_Component_NegatronCloak', name: 'Negatron Cloak', nameVi: 'Áo Choàng Bạc', category: 'component', icon: iImg('DA_Component_NegatronCloak.png'), description: '+20 Magic Resist', descriptionVi: '+20 Kháng phép', statsText: '+20 MR', synergyTags: ['Tank'] },
  { id: 'giants_belt', apiName: 'DA_Component_GiantsBelt', name: "Giant's Belt", nameVi: 'Đai Khổng Lồ', category: 'component', icon: iImg('DA_Component_GiantsBelt.png'), description: '+150 Health', descriptionVi: '+150 Máu', statsText: '+150 HP', synergyTags: ['Tank'] },
  { id: 'sparring_gloves', apiName: 'DA_Component_SparringGloves', name: 'Sparring Gloves', nameVi: 'Găng Đấu Tập', category: 'component', icon: iImg('DA_Component_SparringGloves.png'), description: '+20% Crit Chance', descriptionVi: '+20% Tỉ lệ Chí mạng', statsText: '+20% Crit', synergyTags: ['Crit'] },

  // Craftable Completed Items (Set 19 Meta)
  {
    id: 'guinsoos_rageblade', apiName: 'DA_GuinsoosRageblade', name: "Guinsoo's Rageblade", nameVi: 'Cuồng Đao Guinsoo',
    category: 'craftable', tier: 'S', avgPlace: 4.05, top4Rate: 56.8, winRate: 15.1, icon: iImg('DA_GuinsoosRageblade.png'),
    composition: ['recurve_bow', 'needlessly_large_rod'], statsText: '+10% AS, +10 AP',
    description: 'Attacks grant stacking Attack Speed for the rest of combat.',
    descriptionVi: 'Đòn đánh cộng dồn Tốc độ Đánh vô hạn trong giao tranh — trang bị số 1 cho Ashe, Kayle, Mordekaiser.',
    bestHolders: ['ashe', 'kayle', 'mordekaiser', 'jinx', 'aphelios'], synergyTags: ['AS', 'AD', 'AP']
  },
  {
    id: 'infinity_edge', apiName: 'DA_InfinityEdge', name: 'Infinity Edge', nameVi: 'Vô Cực Kiếm',
    category: 'craftable', tier: 'S', avgPlace: 4.10, top4Rate: 55.6, winRate: 14.4, icon: iImg('DA_InfinityEdge.png'),
    composition: ['bf_sword', 'sparring_gloves'], statsText: '+35% AD, +35% Crit',
    description: 'Abilities can critically strike with bonus Crit Damage.',
    descriptionVi: 'Kỹ năng có thể chí mạng cùng lượng SMCK cao — chuẩn bài cho Ashe, Jhin, Vayne, Smeech.',
    bestHolders: ['ashe', 'jhin', 'vayne', 'smeech', 'jinx', 'aphelios'], synergyTags: ['AD', 'Crit']
  },
  {
    id: 'jeweled_gauntlet', apiName: 'DA_JeweledGauntlet', name: 'Jeweled Gauntlet', nameVi: 'Găng Bảo Thạch',
    category: 'craftable', tier: 'S', avgPlace: 4.12, top4Rate: 55.2, winRate: 14.1, icon: iImg('DA_JeweledGauntlet.png'),
    composition: ['needlessly_large_rod', 'sparring_gloves'], statsText: '+35 AP, +35% Crit',
    description: 'Abilities can critically strike.',
    descriptionVi: 'Cho phép kỹ năng phép chí mạng — BIS cho Kayle, Locke, Ahri, Ziggs, Mel.',
    bestHolders: ['kayle', 'locke', 'ahri', 'ziggs', 'mel', 'seraphine'], synergyTags: ['AP', 'Crit']
  },
  {
    id: 'strikers_flail', apiName: 'DA_StrikersFlail', name: "Striker's Flail", nameVi: 'Chùy Đoản Côn',
    category: 'craftable', tier: 'S', avgPlace: 4.14, top4Rate: 54.9, winRate: 14.0, icon: iImg('DA_StrikersFlail.png'),
    composition: ['giants_belt', 'sparring_gloves'], statsText: '+20% Crit, +150 HP, +10% AS',
    description: 'Critical strikes grant stacking Damage Amplification.',
    descriptionVi: 'Đòn chí mạng cộng dồn Khuếch đại Sát thương — cực hợp Kayle, Ashe, Jhin, Seraphine.',
    bestHolders: ['kayle', 'ashe', 'jhin', 'seraphine', 'ahri'], synergyTags: ['Crit', 'AD', 'AP']
  },
  {
    id: 'void_staff', apiName: 'DA_VoidStaff', name: 'Void Staff', nameVi: 'Trượng Hư Vô',
    category: 'craftable', tier: 'S', avgPlace: 4.15, top4Rate: 54.7, winRate: 13.9, icon: iImg('DA_VoidStaff.png'),
    composition: ['recurve_bow', 'tear'], statsText: '+30 AP, +15% AS, +15 Mana',
    description: 'Magic damage shreds 30% Magic Resist.',
    descriptionVi: 'Gây sát thương phép trừ 30% Kháng phép mục tiêu — bắt buộc trong bài Mel, Kayle, Ahri, Ziggs.',
    bestHolders: ['mel', 'kayle', 'ziggs', 'syndra', 'seraphine'], synergyTags: ['AP', 'Mana']
  },
  {
    id: 'spear_of_shojin', apiName: 'DA_SpearOfShojin', name: 'Spear of Shojin', nameVi: 'Ngọn Giáo Shojin',
    category: 'craftable', tier: 'S', avgPlace: 4.16, top4Rate: 54.5, winRate: 13.7, icon: iImg('DA_SpearOfShojin.png'),
    composition: ['bf_sword', 'tear'], statsText: '+15% AD, +15 AP, +15 Mana',
    description: 'Attacks restore bonus Mana.',
    descriptionVi: 'Đòn đánh hồi thêm Năng lượng — BIS cho Mel, Seraphine, Ziggs, Annie, Jhin.',
    bestHolders: ['mel', 'seraphine', 'ziggs', 'annie', 'jhin', 'ahri'], synergyTags: ['Mana', 'AP', 'AD']
  },
  {
    id: 'bloodthirster', apiName: 'DA_Bloodthirster', name: 'Bloodthirster', nameVi: 'Huyết Kiếm',
    category: 'craftable', tier: 'S', avgPlace: 4.11, top4Rate: 55.4, winRate: 14.6, icon: iImg('DA_Bloodthirster.png'),
    composition: ['bf_sword', 'negatron_cloak'], statsText: '+15% AD, +15 AP, +20% Omnivamp',
    description: 'At 40% HP, gain a 25% Max Health Shield.',
    descriptionVi: 'Hút máu toàn phần + lá chắn khi thấp máu — đồ cốt lõi của Mordekaiser, Jax, Smeech, Yone, Yasuo.',
    bestHolders: ['mordekaiser', 'jax', 'smeech', 'yone', 'yasuo', 'akali_td', 'vi'], synergyTags: ['AD', 'Sustain', 'Fighter']
  },
  {
    id: 'edge_of_night', apiName: 'DA_EdgeOfNight', name: 'Edge of Night', nameVi: 'Áo Choàng Bóng Tối',
    category: 'craftable', tier: 'S', avgPlace: 4.13, top4Rate: 55.0, winRate: 14.3, icon: iImg('DA_EdgeOfNight.png'),
    composition: ['bf_sword', 'chain_vest'], statsText: '+10% AD, +20 Armor',
    description: 'At 60% HP, briefly become untargetable, shed negative effects, and gain Attack Speed.',
    descriptionVi: 'Tàng hình cắt mục tiêu ở 60% máu — sống còn cho Mordekaiser, Locke, Smeech, Akali, Yone.',
    bestHolders: ['mordekaiser', 'locke', 'smeech', 'akali_kda', 'akali_td', 'yone'], synergyTags: ['Fighter', 'AD', 'AP']
  },
  {
    id: 'titans_resolve', apiName: 'DA_TitansResolve', name: "Titan's Resolve", nameVi: 'Quyền Năng Khổng Lồ',
    category: 'craftable', tier: 'S', avgPlace: 4.17, top4Rate: 54.4, winRate: 13.8, icon: iImg('DA_TitansResolve.png'),
    composition: ['recurve_bow', 'chain_vest'], statsText: '+10% AS, +20 Armor',
    description: 'Stack AD & AP up to 25 times; gain Armor & MR at max stacks.',
    descriptionVi: 'Cộng dồn AD/AP và chống chịu — rất mạnh cho Jax, Mordekaiser, Smeech, Vi, Yasuo.',
    bestHolders: ['jax', 'mordekaiser', 'smeech', 'vi', 'yasuo', 'yone'], synergyTags: ['Fighter', 'Tank', 'AD']
  },
  {
    id: 'krakens_fury', apiName: 'DA_KrakensFury', name: "Kraken's Fury", nameVi: 'Thịnh Nộ Thủy Quái',
    category: 'craftable', tier: 'A', avgPlace: 4.21, top4Rate: 53.7, winRate: 13.4, icon: iImg('DA_KrakensFury.png'),
    composition: ['recurve_bow', 'negatron_cloak'], statsText: '+15% AD, +10% AS, +20 MR',
    description: 'Attacks stack bonus Attack Damage throughout combat.',
    descriptionVi: 'Đòn đánh cộng dồn Sức mạnh Công kích liên tục — cực hợp Ashe, Vayne, Aphelios, Jinx.',
    bestHolders: ['ashe', 'vayne', 'aphelios', 'jinx'], synergyTags: ['AD', 'AS']
  },
  {
    id: 'last_whisper', apiName: 'DA_LastWhisper', name: 'Last Whisper', nameVi: 'Cung Xanh',
    category: 'craftable', tier: 'A', avgPlace: 4.23, top4Rate: 53.4, winRate: 13.0, icon: iImg('DA_LastWhisper.png'),
    composition: ['recurve_bow', 'sparring_gloves'], statsText: '+15% AD, +20% AS, +20% Crit',
    description: 'Physical damage applies 30% Sunder.',
    descriptionVi: 'Phá 30% Giáp kẻ địch — quan trọng cho Ashe, Jhin, Vayne, Jinx.',
    bestHolders: ['ashe', 'jhin', 'vayne', 'jinx'], synergyTags: ['AD', 'AS', 'Crit']
  },
  {
    id: 'red_buff', apiName: 'DA_RedBuff', name: 'Red Buff', nameVi: 'Bùa Đỏ',
    category: 'craftable', tier: 'S', avgPlace: 4.14, top4Rate: 54.8, winRate: 14.0, icon: iImg('DA_RedBuff.png'),
    composition: ['recurve_bow', 'recurve_bow'], statsText: '+40% AS, +6% Damage Amp',
    description: 'Attacks and Abilities Burn and Wound targets.',
    descriptionVi: 'Tốc đánh cao + Thiêu Đốt & Giảm Hồi Máu diện rộng — BIS cho Kayle, Ashe, Jinx, Ziggs.',
    bestHolders: ['kayle', 'ashe', 'jinx', 'ziggs'], synergyTags: ['AS', 'AD', 'AP']
  },
  {
    id: 'morellonomicon', apiName: 'DA_Morellonomicon', name: 'Morellonomicon', nameVi: 'Quỷ Thư Morello',
    category: 'craftable', tier: 'A', avgPlace: 4.20, top4Rate: 54.0, winRate: 13.5, icon: iImg('DA_Morellonomicon.png'),
    composition: ['needlessly_large_rod', 'giants_belt'], statsText: '+25 AP, +150 HP, +10% AS',
    description: 'Applies Burn and Wound for 10s.',
    descriptionVi: 'Giảm hồi máu & đốt máu theo phần trăm — chuẩn cho Mel, Seraphine, Vladimir, Malzahar.',
    bestHolders: ['mel', 'seraphine', 'vladimir', 'malzahar', 'ziggs'], synergyTags: ['AP']
  },
  {
    id: 'gargoyle_stoneplate', apiName: 'DA_GargoyleStoneplate', name: 'Gargoyle Stoneplate', nameVi: 'Thú Tượng Thạch Giáp',
    category: 'craftable', tier: 'S', avgPlace: 4.13, top4Rate: 55.1, winRate: 14.2, icon: iImg('DA_GargoyleStoneplate.png'),
    composition: ['chain_vest', 'negatron_cloak'], statsText: '+25 Armor, +25 MR, +100 HP',
    description: 'Gain Armor & MR for each enemy targeting the holder.',
    descriptionVi: 'Tăng Giáp & Kháng phép theo số kẻ địch nhắm vào — BIS tank cho Thresh, Yorick, Taric, Nasus, Leona.',
    bestHolders: ['thresh', 'yorick', 'taric', 'nasus', 'leona', 'zac'], synergyTags: ['Tank']
  },
  {
    id: 'warmogs_armor', apiName: 'DA_WarmogsArmor', name: "Warmog's Armor", nameVi: 'Giáp Máu Warmog',
    category: 'craftable', tier: 'S', avgPlace: 4.15, top4Rate: 54.7, winRate: 13.8, icon: iImg('DA_WarmogsArmor.png'),
    composition: ['giants_belt', 'giants_belt'], statsText: '+600 HP, +12% Max HP',
    description: 'Massive bonus Max Health.',
    descriptionVi: 'Tăng lượng máu khổng lồ cho tuyến đầu Thresh, Yorick, Zac, Taric, Nasus.',
    bestHolders: ['yorick', 'thresh', 'zac', 'taric', 'nasus', 'garen'], synergyTags: ['Tank']
  },
  {
    id: 'spirit_visage', apiName: 'DA_SpiritVisage', name: 'Spirit Visage', nameVi: 'Giáp Tâm Linh',
    category: 'craftable', tier: 'S', avgPlace: 4.16, top4Rate: 54.6, winRate: 13.7, icon: iImg('DA_SpiritVisage.png'),
    composition: ['tear', 'giants_belt'], statsText: '+250 HP, +15 Mana, +10% Durability',
    description: 'Regenerate missing Health every second and gain Durability.',
    descriptionVi: 'Hồi máu liên tục & tăng Chống Chịu — cực mạnh trên Thresh, Yorick, Taric, Zac.',
    bestHolders: ['thresh', 'yorick', 'taric', 'zac', 'nasus'], synergyTags: ['Tank', 'Sustain']
  },
  {
    id: 'protectors_vow', apiName: 'DA_ProtectorsVow', name: "Protector's Vow", nameVi: 'Lời Thề Hộ Vệ',
    category: 'craftable', tier: 'A', avgPlace: 4.22, top4Rate: 53.6, winRate: 13.1, icon: iImg('DA_ProtectorsVow.png'),
    composition: ['chain_vest', 'tear'], statsText: '+25 Armor, +30 Mana',
    description: 'At 40% HP, gain a Shield plus bonus Armor & MR.',
    descriptionVi: 'Ra chiêu đầu siêu nhanh + tạo lá chắn dày — rất mạnh cho Yorick, Thresh, Kennen, Taric.',
    bestHolders: ['yorick', 'thresh', 'kennen', 'taric', 'galio'], synergyTags: ['Tank', 'Mana']
  },
  {
    id: 'steraks_gage', apiName: 'DA_SteraksGage', name: "Sterak's Gage", nameVi: 'Móng Vuốt Sterak',
    category: 'craftable', tier: 'A', avgPlace: 4.21, top4Rate: 53.8, winRate: 13.3, icon: iImg('DA_SteraksGage.png'),
    composition: ['bf_sword', 'giants_belt'], statsText: '+15% AD, +200 HP',
    description: 'At 60% HP, gain Max HP and bonus AD.',
    descriptionVi: 'Tăng mạnh Máu & SMCK khi giao tranh — BIS đấu sĩ cho Smeech, Vi, Yasuo, Yone.',
    bestHolders: ['smeech', 'vi', 'yasuo', 'yone', 'mordekaiser'], synergyTags: ['Fighter', 'AD']
  },
  {
    id: 'rabadons_deathcap', apiName: 'DA_RabadonsDeathcap', name: "Rabadon's Deathcap", nameVi: 'Mũ Phù Thủy Rabadon',
    category: 'craftable', tier: 'A', avgPlace: 4.22, top4Rate: 53.5, winRate: 13.2, icon: iImg('DA_RabadonsDeathcap.png'),
    composition: ['needlessly_large_rod', 'needlessly_large_rod'], statsText: '+50 AP, +15% Damage Amp',
    description: 'Massive Ability Power and Damage Amp.',
    descriptionVi: 'Sát thương phép tối đa cho Locke, Ahri, Vladimir, Mel, Ziggs.',
    bestHolders: ['locke', 'ahri', 'vladimir', 'mel', 'ziggs'], synergyTags: ['AP']
  },
  {
    id: 'sunfire_cape', apiName: 'DA_SunfireCape', name: 'Sunfire Cape', nameVi: 'Áo Choàng Lửa',
    category: 'craftable', tier: 'A', avgPlace: 4.25, top4Rate: 53.1, winRate: 12.6, icon: iImg('DA_SunfireCape.png'),
    composition: ['chain_vest', 'giants_belt'], statsText: '+20 Armor, +250 HP',
    description: 'Burn & Wound nearby enemies every 2 seconds.',
    descriptionVi: 'Đốt máu & giảm hồi máu tuyến đầu cho Nasus, Taric, Zac, Garen, Leona.',
    bestHolders: ['nasus', 'taric', 'zac', 'garen', 'leona'], synergyTags: ['Tank']
  },
  {
    id: 'ionic_spark', apiName: 'DA_IonicSpark', name: 'Ionic Spark', nameVi: 'Nỏ Sét',
    category: 'craftable', tier: 'A', avgPlace: 4.21, top4Rate: 53.9, winRate: 13.2, icon: iImg('DA_IonicSpark.png'),
    composition: ['needlessly_large_rod', 'negatron_cloak'], statsText: '+15 AP, +25 MR, +150 HP',
    description: '30% Magic Shred within 2 hexes and zaps casters.',
    descriptionVi: 'Trừ 30% Kháng phép xung quanh — cực hợp cho bài Jax Vệ Sĩ, K/DA Ahri, Kayle Tốc Kích.',
    bestHolders: ['nasus', 'kennen', 'leona', 'yorick', 'garen'], synergyTags: ['Tank', 'AP']
  },
  {
    id: 'hand_of_justice', apiName: 'DA_HandOfJustice', name: 'Hand of Justice', nameVi: 'Bàn Tay Công Lý',
    category: 'craftable', tier: 'A', avgPlace: 4.24, top4Rate: 53.2, winRate: 12.9, icon: iImg('DA_HandOfJustice.png'),
    composition: ['tear', 'sparring_gloves'], statsText: '+15 Mana, +20% Crit',
    description: 'Gain AD/AP and Omnivamp.',
    descriptionVi: 'Linh hoạt hồi phục + chí mạng cho Jax, Akali, Locke, Mordekaiser.',
    bestHolders: ['jax', 'akali_kda', 'akali_td', 'locke', 'mordekaiser'], synergyTags: ['Crit', 'Sustain', 'Fighter']
  },

  // SET 19 ARTIFACTS (Tạo Tác — Official Riot Data Dragon 16.24.1 Icons & Names)
  {
    id: 'art_manazane', apiName: 'DA_Artifact_Manazane', name: 'Manazane', nameVi: 'Thánh Kiếm Manazane',
    category: 'artifact', tier: 'S', avgPlace: 3.72, top4Rate: 63.2, winRate: 19.8, icon: iImg('DA_Artifact_Manazane.png'),
    statsText: '+15% AD, +15% AS, +15 Mana',
    description: 'After first cast, restore 120 Mana over 5 seconds.',
    descriptionVi: 'Sau lần tung chiêu đầu tiên, hồi 120 Năng lượng trong 5 giây — S+ trên Mel, Ahri, Ziggs, Malzahar, Sona.',
    bestHolders: ['mel', 'ahri', 'ziggs', 'malzahar', 'sona', 'jhin'], synergyTags: ['Mana', 'AP', 'AD']
  },
  {
    id: 'art_flickerblade', apiName: 'DA_Artifact_NavoriFlickerblade', name: 'Flickerblade', nameVi: 'Đao Chớp',
    category: 'artifact', tier: 'S', avgPlace: 3.76, top4Rate: 62.4, winRate: 19.1, icon: iImg('DA_Artifact_NavoriFlickerblade.png'),
    statsText: '+15% AS, +10 AD, +10 AP',
    description: 'Attacks grant stacking Attack Speed; every 5 attacks gain permanent AD & AP.',
    descriptionVi: 'Đánh càng nhanh càng cộng dồn AD & AP — siêu đột biến trên Ashe, Kayle, Jinx, Aphelios.',
    bestHolders: ['ashe', 'kayle', 'jinx', 'aphelios', 'vayne'], synergyTags: ['AS', 'AD', 'AP']
  },
  {
    id: 'art_fishbones', apiName: 'DA_Artifact_Fishbones', name: 'Fishbones', nameVi: 'Pháo Xương Cá',
    category: 'artifact', tier: 'S', avgPlace: 3.81, top4Rate: 61.2, winRate: 18.2, icon: iImg('DA_Artifact_Fishbones.png'),
    statsText: '+20% AD, +30% AS',
    description: 'Doubles Attack Range and targets random enemies.',
    descriptionVi: 'Nhân đôi tầm đánh và bắn ngẫu nhiên — dọn tuyến sau cực khủng trên Ashe, Jhin, Vayne, Jinx.',
    bestHolders: ['ashe', 'jhin', 'vayne', 'jinx', 'aphelios'], synergyTags: ['AD', 'AS']
  },
  {
    id: 'art_rapidfire', apiName: 'DA_Artifact_RapidFireCannon', name: 'Rapid Firecannon', nameVi: 'Đại Bác Liên Thanh',
    category: 'artifact', tier: 'S', avgPlace: 3.83, top4Rate: 60.8, winRate: 18.0, icon: iImg('DA_Artifact_RapidFireCannon.png'),
    statsText: '+66% AS, +1 Range',
    description: '+1 Attack Range, increased by 1 on takedown.',
    descriptionVi: '+1 tầm đánh, tăng thêm sau mỗi mạng — BiS tuyệt đối cho Mordekaiser, Jax, Yone, Smeech.',
    bestHolders: ['mordekaiser', 'jax', 'yone', 'smeech', 'yasuo'], synergyTags: ['AS', 'Fighter', 'AD']
  },
  {
    id: 'art_zhonyas', apiName: 'DA_Artifact_ZhonyasParadox', name: "Zhonya's Paradox", nameVi: 'Lưỡng Cực Zhonya',
    category: 'artifact', tier: 'S', avgPlace: 3.86, top4Rate: 60.1, winRate: 17.4, icon: iImg('DA_Artifact_ZhonyasParadox.png'),
    statsText: '+45 AP, +30 Armor, +30 MR',
    description: 'At 40% HP, become invulnerable for 3 seconds.',
    descriptionVi: 'Bất tử 3 giây ở 40% Máu — cực mạnh trên Mordekaiser, Locke, Vladimir, Akali, Jax.',
    bestHolders: ['mordekaiser', 'locke', 'vladimir', 'akali_kda', 'jax'], synergyTags: ['AP', 'Fighter', 'Tank']
  },
  {
    id: 'art_dawncore', apiName: 'DA_Artifact_Dawncore', name: 'Dawncore', nameVi: 'Lõi Bình Minh',
    category: 'artifact', tier: 'S', avgPlace: 3.88, top4Rate: 59.7, winRate: 17.0, icon: iImg('DA_Artifact_Dawncore.png'),
    statsText: '+20% AD, +20 AP',
    description: 'Reduce Max Mana by 10; subsequent casts reduce Max Mana further.',
    descriptionVi: 'Giảm Năng lượng tối đa sau mỗi lần tung chiêu — siêu hợp Seraphine, Mel, Ziggs, Ahri.',
    bestHolders: ['seraphine', 'mel', 'ziggs', 'ahri', 'annie'], synergyTags: ['Mana', 'AP']
  },
  {
    id: 'art_talisman', apiName: 'DA_Item_Artifact_TalismanOfAscension', name: 'Talisman of Ascension', nameVi: 'Bùa Thăng Hoa',
    category: 'artifact', tier: 'S', avgPlace: 3.90, top4Rate: 59.2, winRate: 16.9, icon: iImg('DA_Item_Artifact_TalismanOfAscension.png'),
    statsText: '+400 HP, +20% AD, +20 AP',
    description: 'After 22s, gain +100% Max Health and +120% Damage.',
    descriptionVi: 'Sau 22 giây tăng gấp đôi Máu và +120% Sát thương — cực hợp Thresh, Yorick, Taric, Baron Nashor.',
    bestHolders: ['thresh', 'yorick', 'taric', 'baron_nashor', 'nasus'], synergyTags: ['Tank', 'Fighter']
  },
  {
    id: 'art_lightshield', apiName: 'DA_Artifact_LightshieldCrest', name: 'Lightshield Crest', nameVi: 'Huy Hiệu Thánh Khiên',
    category: 'artifact', tier: 'S', avgPlace: 3.91, top4Rate: 59.0, winRate: 16.5, icon: iImg('DA_Artifact_LightshieldCrest.png'),
    statsText: '+55 Armor, +55 MR',
    description: 'Every 3s shield the lowest-HP ally based on combined Armor & MR.',
    descriptionVi: 'Mỗi 3 giây tạo lá chắn cực dày theo tổng Giáp & Kháng phép — S+ trên Thresh, Leona, Nasus, Taric.',
    bestHolders: ['thresh', 'leona', 'nasus', 'taric', 'yorick'], synergyTags: ['Tank']
  },
  {
    id: 'art_blighting_jewel', apiName: 'DA_Artifact_BlightingJewel', name: 'Blighting Jewel', nameVi: 'Đá Hắc Hóa',
    category: 'artifact', tier: 'A', avgPlace: 3.98, top4Rate: 57.6, winRate: 15.9, icon: iImg('DA_Artifact_BlightingJewel.png'),
    statsText: '+40 AP',
    description: 'Magic damage shreds MR and grants Mana at 0 MR.',
    descriptionVi: 'Trừ Kháng phép cực nhanh và hồi Năng lượng — mạnh trên Mel, Malzahar, Ziggs, Syndra.',
    bestHolders: ['mel', 'malzahar', 'ziggs', 'syndra', 'seraphine'], synergyTags: ['AP', 'Mana']
  },
  {
    id: 'art_wits_end', apiName: 'DA_Artifact_WitsEnd', name: "Wit's End", nameVi: 'Đao Tím',
    category: 'artifact', tier: 'A', avgPlace: 4.01, top4Rate: 57.1, winRate: 15.4, icon: iImg('DA_Artifact_WitsEnd.png'),
    statsText: '+30% AS, +30 MR',
    description: 'Attacks deal bonus magic damage and heal for 35% of magic damage dealt.',
    descriptionVi: 'Đòn đánh gây thêm sát thương phép & hồi máu — cực hợp Kayle, Jax, Mordekaiser.',
    bestHolders: ['kayle', 'jax', 'mordekaiser', 'ashe'], synergyTags: ['AS', 'AP', 'Sustain']
  },
  {
    id: 'art_titanic_hydra', apiName: 'DA_Artifact_TitanicHydra', name: 'Titanic Hydra', nameVi: 'Rìu Đại Mãng Xà',
    category: 'artifact', tier: 'A', avgPlace: 4.04, top4Rate: 56.5, winRate: 15.0, icon: iImg('DA_Artifact_TitanicHydra.png'),
    statsText: '+300 HP, +15% AD, +15% AS',
    description: 'Attacks cleave enemies based on holder Max Health.',
    descriptionVi: 'Đánh lan theo Máu tối đa — mạnh cho Smeech, Vi, Mordekaiser, Baron Nashor.',
    bestHolders: ['smeech', 'vi', 'mordekaiser', 'baron_nashor'], synergyTags: ['Fighter', 'Tank', 'AD']
  },
  {
    id: 'art_silvermere', apiName: 'DA_Artifact_SilvermereDawn', name: 'Silvermere Dawn', nameVi: 'Chùy Bạch Ngân',
    category: 'artifact', tier: 'A', avgPlace: 4.06, top4Rate: 56.1, winRate: 14.8, icon: iImg('DA_Artifact_SilvermereDawn.png'),
    statsText: '+120% AD, +50 Armor, +50 MR',
    description: 'Stun immune; attacks stun enemies. AS locked at 0.5.',
    descriptionVi: 'Miễn khống chế & đánh choáng — rất mạnh trên Smeech, Vi, Yasuo, Garen.',
    bestHolders: ['smeech', 'vi', 'yasuo', 'garen'], synergyTags: ['Fighter', 'AD', 'Tank']
  },

  // SET 19 RADIANT ITEMS
  {
    id: 'rad_rageblade', apiName: 'DA_GuinsoosRagebladeRadiant', name: "Guinsoo's Reckoning", nameVi: 'Cuồng Đao Guinsoo Ánh Sáng',
    category: 'radiant', tier: 'S', avgPlace: 3.66, top4Rate: 64.1, winRate: 20.6, icon: iImg('DA_GuinsoosRagebladeRadiant.png'),
    statsText: '+20% AS, +20 AP', description: '+10% stacking AS per attack.', descriptionVi: 'Cộng dồn +10% Tốc đánh mỗi đòn — S+ trên Ashe, Kayle, Mordekaiser, Jinx.',
    bestHolders: ['ashe', 'kayle', 'mordekaiser', 'jinx', 'aphelios'], synergyTags: ['AS', 'AD', 'AP']
  },
  {
    id: 'rad_shojin', apiName: 'DA_SpearOfShojinRadiant', name: 'Spear of Hirana', nameVi: 'Ngọn Giáo Shojin Ánh Sáng',
    category: 'radiant', tier: 'S', avgPlace: 3.74, top4Rate: 62.5, winRate: 19.2, icon: iImg('DA_SpearOfShojinRadiant.png'),
    statsText: '+35% AD, +35 AP, +15 Mana', description: 'Attacks restore 10 bonus Mana.', descriptionVi: 'Đòn đánh hồi 10 Năng lượng — chuẩn cho Mel, Seraphine, Ahri, Ziggs.',
    bestHolders: ['mel', 'seraphine', 'ahri', 'ziggs', 'jhin'], synergyTags: ['Mana', 'AP', 'AD']
  },
  {
    id: 'rad_bloodthirster', apiName: 'DA_BloodthirsterRadiant', name: 'Blessed Bloodthirster', nameVi: 'Huyết Kiếm Ánh Sáng',
    category: 'radiant', tier: 'S', avgPlace: 3.76, top4Rate: 62.0, winRate: 18.8, icon: iImg('DA_BloodthirsterRadiant.png'),
    statsText: '+40% AD, +40 AP, +40% Omnivamp', description: '40% Max HP Shield at 40% HP.', descriptionVi: '40% Hút máu toàn phần + lá chắn khổng lồ cho Mordekaiser, Jax, Smeech, Yone.',
    bestHolders: ['mordekaiser', 'jax', 'smeech', 'yone', 'yasuo'], synergyTags: ['AD', 'Sustain', 'Fighter']
  },
  {
    id: 'rad_infinity_edge', apiName: 'DA_InfinityEdgeRadiant', name: 'Zenith Edge', nameVi: 'Vô Cực Kiếm Ánh Sáng',
    category: 'radiant', tier: 'S', avgPlace: 3.79, top4Rate: 61.4, winRate: 18.3, icon: iImg('DA_InfinityEdgeRadiant.png'),
    statsText: '+65% AD, +75% Crit', description: 'Massive AD and Crit Damage.', descriptionVi: 'Sát thương vật lý chí mạng tối đa cho Ashe, Jhin, Vayne, Smeech.',
    bestHolders: ['ashe', 'jhin', 'vayne', 'smeech', 'aphelios'], synergyTags: ['AD', 'Crit']
  },
  {
    id: 'rad_gargoyle', apiName: 'DA_GargoyleStoneplate_Radiant', name: 'Dvarapala Stoneplate', nameVi: 'Thú Tượng Thạch Giáp Ánh Sáng',
    category: 'radiant', tier: 'S', avgPlace: 3.81, top4Rate: 60.9, winRate: 17.8, icon: iImg('DA_GargoyleStoneplate_Radiant.png'),
    statsText: '+50 Armor, +50 MR, +250 HP', description: '+20 Armor/MR per enemy & 1.5% HP regen/s.', descriptionVi: 'Bất tử tuyến đầu cho Thresh, Yorick, Taric, Nasus, Leona.',
    bestHolders: ['thresh', 'yorick', 'taric', 'nasus', 'leona'], synergyTags: ['Tank']
  },
  {
    id: 'rad_jeweled', apiName: 'DA_JeweledGauntletRadiant', name: 'Glamorous Gauntlet', nameVi: 'Găng Bảo Thạch Ánh Sáng',
    category: 'radiant', tier: 'S', avgPlace: 3.84, top4Rate: 60.2, winRate: 17.4, icon: iImg('DA_JeweledGauntletRadiant.png'),
    statsText: '+70 AP, +75% Crit', description: 'Huge AP & spell crit burst.', descriptionVi: 'Bùng nổ sát thương phép chí mạng cho Kayle, Locke, Ahri, Ziggs.',
    bestHolders: ['kayle', 'locke', 'ahri', 'ziggs', 'mel'], synergyTags: ['AP', 'Crit']
  },

  // SET 19 EMBLEMS
  { id: 'emb_juggernaut', apiName: 'DA_Juggernaut19_Emblem', name: 'Juggernaut Emblem', nameVi: 'Ấn Dũng Sĩ', category: 'emblem', tier: 'S', avgPlace: 3.82, top4Rate: 60.8, winRate: 18.2, icon: iImg('DA_Juggernaut19_Emblem.png'), description: 'Grants Juggernaut trait.', descriptionVi: 'Tướng sở hữu nhận thêm hệ Dũng Sĩ.', synergyTags: ['juggernaut'] },
  { id: 'emb_bodyguard', apiName: 'DA_Bodyguard19_Emblem', name: 'Bodyguard Emblem', nameVi: 'Ấn Vệ Sĩ', category: 'emblem', tier: 'S', avgPlace: 3.84, top4Rate: 60.5, winRate: 18.0, icon: iImg('DA_Bodyguard19_Emblem.png'), description: 'Grants Bodyguard trait.', descriptionVi: 'Tướng sở hữu nhận thêm hệ Vệ Sĩ.', synergyTags: ['bodyguard'] },
  { id: 'emb_pentakill', apiName: 'DA_Pentakill19_Emblem', name: 'Pentakill Emblem', nameVi: 'Ấn Pentakill', category: 'emblem', tier: 'S', avgPlace: 3.80, top4Rate: 61.3, winRate: 18.9, icon: iImg('DA_Pentakill19_Emblem.png'), description: 'Grants Pentakill trait.', descriptionVi: 'Tướng sở hữu nhận thêm tộc Pentakill.', synergyTags: ['pentakill'] },
  { id: 'emb_classical', apiName: 'DA_Virtuosos19_Emblem', name: 'Classical Emblem', nameVi: 'Ấn Cổ Điển', category: 'emblem', tier: 'S', avgPlace: 3.85, top4Rate: 60.2, winRate: 17.8, icon: iImg('DA_Virtuosos19_Emblem.png'), description: 'Grants Classical trait.', descriptionVi: 'Tướng sở hữu nhận thêm tộc Cổ Điển.', synergyTags: ['classical'] },
  { id: 'emb_swiftstriker', apiName: 'DA_Swiftstriker19_Emblem', name: 'Swiftstriker Emblem', nameVi: 'Ấn Tốc Kích', category: 'emblem', tier: 'S', avgPlace: 3.86, top4Rate: 59.9, winRate: 17.5, icon: iImg('DA_Swiftstriker19_Emblem.png'), description: 'Grants Swiftstriker trait.', descriptionVi: 'Tướng sở hữu nhận thêm hệ Tốc Kích.', synergyTags: ['swiftstriker'] },
  { id: 'emb_jazz', apiName: 'DA_Jazz19_Emblem', name: 'Jazz Emblem', nameVi: 'Ấn Jazz', category: 'emblem', tier: 'S', avgPlace: 3.78, top4Rate: 61.8, winRate: 19.0, icon: iImg('DA_Jazz19_Emblem.png'), description: 'Grants Jazz trait.', descriptionVi: 'Tướng sở hữu nhận thêm tộc Jazz.', synergyTags: ['jazz'] },
  { id: 'emb_rock', apiName: 'DA_DemonVision19_Emblem', name: 'Rock Emblem', nameVi: 'Ấn Rock', category: 'emblem', tier: 'A', avgPlace: 3.92, top4Rate: 58.6, winRate: 16.4, icon: iImg('DA_DemonVision19_Emblem.png'), description: 'Grants Rock trait.', descriptionVi: 'Tướng sở hữu nhận thêm tộc Rock.', synergyTags: ['rock'] },
  { id: 'emb_heartsteel', apiName: 'DA_Heartsteel19_Emblem', name: 'Heartsteel Emblem', nameVi: 'Ấn Heartsteel', category: 'emblem', tier: 'S', avgPlace: 3.83, top4Rate: 60.6, winRate: 18.4, icon: iImg('DA_Heartsteel19_Emblem.png'), description: 'Grants Heartsteel trait.', descriptionVi: 'Tướng sở hữu nhận thêm tộc Heartsteel (mốc 7 bản 19.2 rất mạnh).', synergyTags: ['heartsteel'] },
  { id: 'emb_arcanist', apiName: 'DA_Arcanist19_Emblem', name: 'Arcanist Emblem', nameVi: 'Ấn Pháp Sư', category: 'emblem', tier: 'A', avgPlace: 3.96, top4Rate: 57.9, winRate: 15.8, icon: iImg('DA_Arcanist19_Emblem.png'), description: 'Grants Arcanist trait.', descriptionVi: 'Tướng sở hữu nhận thêm hệ Pháp Sư.', synergyTags: ['arcanist'] }
];

export const BUILTIN_CHAMPIONS: TftChampion[] = [
  // 7-Cost Headliners (Set 19: Prismatic Tour)
  {
    id: 'smeech', apiName: 'DA_Smeech19', name: 'Smeech', cost: 7, traits: ['jazz', 'slayer'], role: 'Fighter',
    icon: cImg('DA_Smeech19.png'),
    abilityName: 'Solo Cắt Xé', abilityDesc: 'Tướng 7 vàng (mở khóa khi kích nhiều Tộc/Hệ): nhảy bổ vào mục tiêu ít đồ nhất và chém liên hoàn cực mạnh.',
    stats: { hp: 1350, mana: 60, initialMana: 20, ad: 88, as: 0.9, armor: 65, mr: 65, range: 1 },
    bisItems: ['bloodthirster', 'steraks_gage', 'edge_of_night'], altItems: ['titans_resolve', 'infinity_edge'],
    bestArtifacts: ['art_rapidfire', 'art_titanic_hydra', 'art_silvermere']
  },
  {
    id: 'baron_nashor', apiName: 'DA_BaronNashor19', name: 'Baron Nashor', cost: 7, traits: ['one_monster_band', 'prodigy'], role: 'Fighter',
    icon: cImg('DA_BaronNashor19.png'),
    abilityName: 'Quái Vật Solo', abilityDesc: 'Tướng 7 vàng chiếm 2 ô đội hình (mở khóa qua Nhạc Sĩ Malzahar), quét sạch bàn cờ bằng cơn mưa axit & hất tung diện rộng.',
    stats: { hp: 2200, mana: 100, initialMana: 40, ad: 110, as: 0.85, armor: 80, mr: 80, range: 2 },
    bisItems: ['bloodthirster', 'titans_resolve', 'warmogs_armor'], altItems: ['steraks_gage', 'gargoyle_stoneplate'],
    bestArtifacts: ['art_talisman', 'art_titanic_hydra']
  },
  {
    id: 'sona', apiName: 'DA_Sona19', name: 'Sona', cost: 7, traits: ['producer', 'arcanist'], role: 'Support',
    icon: cImg('DA_Sona19.png'),
    abilityName: 'Bản Phối Tối Thượng', abilityDesc: 'Nhà Sản Xuất 7 vàng — hòa âm vào ban nhạc chủ đạo, hồi máu/tăng tốc đánh và gây sát thương phép toàn sân.',
    stats: { hp: 1150, mana: 110, initialMana: 40, ad: 55, as: 0.9, armor: 45, mr: 45, range: 4 },
    bisItems: ['guinsoos_rageblade', 'spear_of_shojin', 'void_staff'], altItems: ['morellonomicon', 'rabadons_deathcap'],
    bestArtifacts: ['art_manazane', 'art_dawncore']
  },
  {
    id: 'rakan', apiName: 'DA_Rakan19', name: 'Rakan', cost: 7, traits: ['boyband', 'heartsteel'], role: 'Tank',
    icon: cImg('DA_Rakan19.png'),
    abilityName: 'Sân Khấu Độc Quyền', abilityDesc: 'Tướng 7 vàng Boy Band — lướt làm choáng diện rộng, tạo lá chắn khổng lồ cho toàn đội.',
    stats: { hp: 1450, mana: 90, initialMana: 35, ad: 70, as: 0.8, armor: 70, mr: 70, range: 1 },
    bisItems: ['gargoyle_stoneplate', 'warmogs_armor', 'spirit_visage'], altItems: ['protectors_vow', 'ionic_spark'],
    bestArtifacts: ['art_lightshield', 'art_talisman']
  },

  // 5-Cost
  {
    id: 'mordekaiser', apiName: 'DA_Mordekaiser19', name: 'Mordekaiser', cost: 5, traits: ['pentakill', 'juggernaut'], role: 'Fighter',
    icon: cImg('DA_Mordekaiser19.png'),
    abilityName: 'Mosh Pit Hủy Diệt', abilityDesc: 'Chủ lực Pentakill 5 vàng: đập chùy diện rộng nhận lá chắn khổng lồ và đánh lan siêu mạnh.',
    stats: { hp: 1150, mana: 75, initialMana: 25, ad: 76, as: 0.8, armor: 60, mr: 60, range: 1 },
    bisItems: ['bloodthirster', 'edge_of_night', 'guinsoos_rageblade'], altItems: ['titans_resolve', 'hand_of_justice'],
    bestArtifacts: ['art_rapidfire', 'art_zhonyas', 'art_wits_end']
  },
  {
    id: 'vladimir', apiName: 'DA_Vladimir19', name: 'Vladimir', cost: 5, traits: ['classical', 'arcanist'], role: 'AP Carry',
    icon: cImg('DA_Vladimir19.png'),
    abilityName: 'Huyết Giao Hưởng', abilityDesc: 'Hút máu diện rộng từ nhiều kẻ địch và tăng Máu tối đa + SMPT liên tục.',
    stats: { hp: 1050, mana: 80, initialMana: 30, ad: 55, as: 0.75, armor: 50, mr: 50, range: 2 },
    bisItems: ['morellonomicon', 'jeweled_gauntlet', 'rabadons_deathcap'], altItems: ['bloodthirster', 'void_staff'],
    bestArtifacts: ['art_zhonyas', 'art_manazane', 'art_blighting_jewel']
  },
  {
    id: 'vi', apiName: 'DA_Vi19', name: 'Vi', cost: 5, traits: ['edm', 'bodyguard'], role: 'Fighter',
    icon: cImg('DA_Vi19.png'),
    abilityName: 'Drop Bass Chấn Động', abilityDesc: 'Đấm sóng xung kích phá giáp và làm choáng tuyến đầu địch.',
    stats: { hp: 1120, mana: 75, initialMana: 25, ad: 78, as: 0.8, armor: 60, mr: 60, range: 1 },
    bisItems: ['bloodthirster', 'steraks_gage', 'titans_resolve'], altItems: ['edge_of_night', 'warmogs_armor'],
    bestArtifacts: ['art_silvermere', 'art_titanic_hydra']
  },
  {
    id: 'nidalee', apiName: 'DA_Nidalee19', name: 'Nidalee', cost: 5, traits: ['pentakill', 'swiftstriker'], role: 'Fighter',
    icon: cImg('DA_Nidalee19.png'),
    abilityName: 'Vũ Điệu Mariachi', abilityDesc: 'Biến hình tấn công chớp nhoáng với tốc đánh cực cao và né đòn.',
    stats: { hp: 1000, mana: 60, initialMana: 20, ad: 75, as: 0.9, armor: 50, mr: 50, range: 1 },
    bisItems: ['bloodthirster', 'titans_resolve', 'hand_of_justice'], altItems: ['edge_of_night', 'guinsoos_rageblade'],
    bestArtifacts: ['art_rapidfire', 'art_flickerblade']
  },
  {
    id: 'rell', apiName: 'DA_Rell19', name: 'Rell', cost: 5, traits: ['pentakill', 'bodyguard'], role: 'Tank',
    icon: cImg('DA_Rell19.png'),
    abilityName: 'Phối Nhịp Thiết Giáp', abilityDesc: 'Kéo gom kẻ địch xung quanh, làm choáng và tăng Giáp/Kháng phép cho đồng minh.',
    stats: { hp: 1200, mana: 95, initialMana: 40, ad: 60, as: 0.65, armor: 70, mr: 70, range: 1 },
    bisItems: ['warmogs_armor', 'gargoyle_stoneplate', 'protectors_vow'], altItems: ['ionic_spark', 'sunfire_cape'],
    bestArtifacts: ['art_lightshield', 'art_talisman']
  },
  {
    id: 'akali_kda', apiName: 'DA_AkaliKDA19', name: 'Akali (K/DA)', cost: 5, traits: ['kda', 'slayer'], role: 'Assassin',
    icon: cImg('DA_AkaliKDA19.png'),
    abilityName: 'Sân Khấu Bóng Đêm', abilityDesc: 'Lướt xuyên mục tiêu xa nhất, gây sát thương dứt điểm và hồi máu.',
    stats: { hp: 980, mana: 60, initialMana: 15, ad: 74, as: 0.85, armor: 45, mr: 45, range: 1 },
    bisItems: ['edge_of_night', 'hand_of_justice', 'jeweled_gauntlet'], altItems: ['bloodthirster', 'infinity_edge'],
    bestArtifacts: ['art_zhonyas', 'art_rapidfire']
  },
  {
    id: 'akali_td', apiName: 'DA_Akali_TrueDamage19', name: 'Akali (True Damage)', cost: 5, traits: ['truedamage', 'slayer'], role: 'Assassin',
    icon: cImg('DA_Akali_TrueDamage19.png'),
    abilityName: 'Freestyle Chớp Nhoáng', abilityDesc: 'Phóng phi tiêu gây sát thương chuẩn diện rộng rồi áp sát kết liễu.',
    stats: { hp: 980, mana: 55, initialMana: 15, ad: 76, as: 0.88, armor: 45, mr: 45, range: 1 },
    bisItems: ['bloodthirster', 'edge_of_night', 'infinity_edge'], altItems: ['hand_of_justice', 'titans_resolve'],
    bestArtifacts: ['art_rapidfire', 'art_zhonyas']
  },
  {
    id: 'aphelios', apiName: 'DA_Aphelios19', name: 'Aphelios', cost: 5, traits: ['heartsteel', 'swiftstriker'], role: 'AD Carry',
    icon: cImg('DA_Aphelios19.png'),
    abilityName: 'Nguyệt Thực 5 Vũ Khí', abilityDesc: 'Xả đạn ánh trăng gây sát thương vật lý diện rộng theo tốc độ đánh.',
    stats: { hp: 900, mana: 70, initialMana: 15, ad: 78, as: 0.88, armor: 35, mr: 35, range: 4 },
    bisItems: ['guinsoos_rageblade', 'infinity_edge', 'krakens_fury'], altItems: ['last_whisper', 'red_buff'],
    bestArtifacts: ['art_flickerblade', 'art_fishbones']
  },
  {
    id: 'miss_fortune', apiName: 'DA_MissFortune19', name: 'Miss Fortune', cost: 5, traits: ['jazz', 'swiftstriker'], role: 'AD Carry',
    icon: cImg('DA_MissFortune19.png'),
    abilityName: 'Mưa Đạn 8-Bit', abilityDesc: 'Bắn loạt đạn chéo diện rộng gây sát thương vật lý cực lớn.',
    stats: { hp: 880, mana: 75, initialMana: 20, ad: 76, as: 0.85, armor: 35, mr: 35, range: 4 },
    bisItems: ['infinity_edge', 'spear_of_shojin', 'last_whisper'], altItems: ['strikers_flail', 'red_buff'],
    bestArtifacts: ['art_fishbones', 'art_manazane']
  },

  // 4-Cost
  {
    id: 'thresh', apiName: 'DA_Thresh19', name: 'Thresh', cost: 4, traits: ['classical', 'frontman'], role: 'Tank',
    icon: cImg('DA_Thresh19.png'),
    abilityName: 'Đóng Hộp Cổ Điển', abilityDesc: 'Chống chịu chủ lực bài Cổ Điển — trói và hút máu diện rộng toàn tuyến đầu địch.',
    stats: { hp: 1120, mana: 90, initialMana: 35, ad: 55, as: 0.65, armor: 65, mr: 65, range: 1 },
    bisItems: ['gargoyle_stoneplate', 'spirit_visage', 'warmogs_armor'], altItems: ['protectors_vow', 'sunfire_cape'],
    bestArtifacts: ['art_lightshield', 'art_talisman']
  },
  {
    id: 'jhin', apiName: 'DA_Jhin19', name: 'Jhin', cost: 4, traits: ['classical', 'encore'], role: 'AD Carry',
    icon: cImg('DA_Jhin19.png'),
    abilityName: 'Khúc Nhạc Tử Thần', abilityDesc: 'Đặt dàn nhạc cổ điển bắn xuyên mục tiêu gây sát thương vật lý cực khủng.',
    stats: { hp: 780, mana: 50, initialMana: 10, ad: 75, as: 0.8, armor: 25, mr: 25, range: 4 },
    bisItems: ['infinity_edge', 'last_whisper', 'strikers_flail'], altItems: ['spear_of_shojin', 'krakens_fury'],
    bestArtifacts: ['art_fishbones', 'art_manazane']
  },
  {
    id: 'mel', apiName: 'DA_Mel19', name: 'Mel', cost: 4, traits: ['rnb', 'arcanist'], role: 'AP Carry',
    icon: cImg('DA_Mel19.png'),
    abilityName: 'Ánh Kim Cộng Hưởng', abilityDesc: 'Phóng chuỗi năng lượng vàng gây sát thương phép diện rộng & giảm kháng phép cực mạnh — linh hoạt trong hầu hết đội hình Fast 8/9.',
    stats: { hp: 780, mana: 65, initialMana: 20, ad: 45, as: 0.78, armor: 28, mr: 28, range: 4 },
    bisItems: ['spear_of_shojin', 'morellonomicon', 'void_staff'], altItems: ['jeweled_gauntlet', 'rabadons_deathcap'],
    bestArtifacts: ['art_manazane', 'art_dawncore', 'art_blighting_jewel']
  },
  {
    id: 'kayle', apiName: 'DA_Kayle19', name: 'Kayle', cost: 4, traits: ['pentakill', 'swiftstriker'], role: 'AP Carry',
    icon: cImg('DA_Kayle19.png'),
    abilityName: 'Thăng Hoa Tốc Kích', abilityDesc: 'Sóng lửa phép đánh lan liên tục theo Tốc độ Đánh — chủ lực S-Tier bản 19.2.',
    stats: { hp: 780, mana: 50, initialMana: 0, ad: 52, as: 0.85, armor: 28, mr: 28, range: 4 },
    bisItems: ['guinsoos_rageblade', 'jeweled_gauntlet', 'strikers_flail'], altItems: ['red_buff', 'void_staff'],
    bestArtifacts: ['art_flickerblade', 'art_wits_end']
  },
  {
    id: 'locke', apiName: 'DA_Locke19', name: 'Locke', cost: 4, traits: ['rock', 'swiftstriker'], role: 'Fighter',
    icon: cImg('DA_Locke19.png'),
    abilityName: 'Giai Điệu Rock Nặng', abilityDesc: 'Đấu sĩ phép tầm gần gây sát thương nổ cực cao trong bài Kayle Tốc Kích & Rock.',
    stats: { hp: 960, mana: 65, initialMana: 20, ad: 62, as: 0.82, armor: 50, mr: 50, range: 1 },
    bisItems: ['edge_of_night', 'jeweled_gauntlet', 'rabadons_deathcap'], altItems: ['hand_of_justice', 'bloodthirster'],
    bestArtifacts: ['art_zhonyas', 'art_rapidfire']
  },
  {
    id: 'yorick', apiName: 'DA_Yorick19', name: 'Yorick', cost: 4, traits: ['juggernaut', 'pentakill'], role: 'Tank',
    icon: cImg('DA_Yorick19.png'),
    abilityName: 'Đoàn Ma Sân Khấu', abilityDesc: 'Tank đa dụng số 1 bản 19.2 — triệu hồi ma sương gây nhiễu & hồi máu bền bỉ.',
    stats: { hp: 1120, mana: 85, initialMana: 30, ad: 58, as: 0.65, armor: 60, mr: 60, range: 1 },
    bisItems: ['gargoyle_stoneplate', 'warmogs_armor', 'spirit_visage'], altItems: ['protectors_vow', 'sunfire_cape'],
    bestArtifacts: ['art_talisman', 'art_lightshield']
  },
  {
    id: 'zac', apiName: 'DA_Zac19', name: 'Zac', cost: 4, traits: ['beachpop', 'juggernaut'], role: 'Tank',
    icon: cImg('DA_Zac19.png'),
    abilityName: 'Nảy Bóng Bãi Biển', abilityDesc: 'Nhảy nảy 3 lần làm choáng diện rộng và hồi lại lượng máu lớn.',
    stats: { hp: 1100, mana: 90, initialMana: 30, ad: 55, as: 0.65, armor: 58, mr: 58, range: 1 },
    bisItems: ['warmogs_armor', 'spirit_visage', 'sunfire_cape'], altItems: ['gargoyle_stoneplate', 'ionic_spark'],
    bestArtifacts: ['art_talisman', 'art_lightshield']
  },
  {
    id: 'garen', apiName: 'DA_Garen19', name: 'Garen', cost: 4, traits: ['synthwave', 'juggernaut'], role: 'Tank',
    icon: cImg('DA_Garen19.png'),
    abilityName: 'Lưỡi Kiếm Synthwave', abilityDesc: 'Tạo lá chắn dày, giải khống chế và chém xuyên tuyến đầu.',
    stats: { hp: 1100, mana: 85, initialMana: 30, ad: 64, as: 0.7, armor: 60, mr: 60, range: 1 },
    bisItems: ['warmogs_armor', 'gargoyle_stoneplate', 'sunfire_cape'], altItems: ['spirit_visage', 'ionic_spark'],
    bestArtifacts: ['art_talisman', 'art_silvermere']
  },
  {
    id: 'leona', apiName: 'DA_Leona19', name: 'Leona', cost: 4, traits: ['kda', 'bodyguard'], role: 'Tank',
    icon: cImg('DA_Leona19.png'),
    abilityName: 'Ánh Đèn Sân Khấu', abilityDesc: 'Tăng Giáp/Kháng phép cực lớn và làm choáng vùng trung tâm.',
    stats: { hp: 1080, mana: 80, initialMana: 30, ad: 55, as: 0.65, armor: 65, mr: 65, range: 1 },
    bisItems: ['gargoyle_stoneplate', 'warmogs_armor', 'ionic_spark'], altItems: ['sunfire_cape', 'protectors_vow'],
    bestArtifacts: ['art_lightshield', 'art_talisman']
  },
  {
    id: 'ahri', apiName: 'DA_19_Ahri', name: 'Ahri', cost: 4, traits: ['kda', 'arcanist'], role: 'AP Carry',
    icon: cImg('DA_19_Ahri.png'),
    abilityName: 'Hôn Gió POP/STARS', abilityDesc: 'Tung quả cầu phép đơn mục tiêu sát thương cực lớn — dứt điểm tank rất nhanh.',
    stats: { hp: 760, mana: 45, initialMana: 10, ad: 45, as: 0.78, armor: 25, mr: 25, range: 4 },
    bisItems: ['spear_of_shojin', 'jeweled_gauntlet', 'rabadons_deathcap'], altItems: ['void_staff', 'strikers_flail'],
    bestArtifacts: ['art_manazane', 'art_dawncore']
  },
  {
    id: 'yasuo', apiName: 'DA_Yasuo19', name: 'Yasuo', cost: 4, traits: ['truedamage', 'slayer'], role: 'Fighter',
    icon: cImg('DA_Yasuo19.png'),
    abilityName: 'Bão Kiếm Bling', abilityDesc: 'Lướt chém gây sát thương vật lý & chuẩn cộng dồn theo lượng Bling True Damage.',
    stats: { hp: 960, mana: 60, initialMana: 15, ad: 70, as: 0.82, armor: 48, mr: 48, range: 1 },
    bisItems: ['bloodthirster', 'titans_resolve', 'steraks_gage'], altItems: ['edge_of_night', 'infinity_edge'],
    bestArtifacts: ['art_rapidfire', 'art_silvermere']
  },
  {
    id: 'yone', apiName: 'DA_Yone19', name: 'Yone', cost: 4, traits: ['heartsteel', 'slayer'], role: 'Fighter',
    icon: cImg('DA_Yone19.png'),
    abilityName: 'Xuất Hồn Heartsteel', abilityDesc: 'Chém đôi gây sát thương vật lý diện rộng, tăng tốc đánh & hút máu.',
    stats: { hp: 950, mana: 65, initialMana: 15, ad: 68, as: 0.85, armor: 45, mr: 45, range: 1 },
    bisItems: ['bloodthirster', 'titans_resolve', 'edge_of_night'], altItems: ['steraks_gage', 'hand_of_justice'],
    bestArtifacts: ['art_rapidfire', 'art_flickerblade']
  },
  {
    id: 'alune', apiName: 'DA_Alune19', name: 'Alune', cost: 4, traits: ['heartsteel', 'arcanist'], role: 'AP Carry',
    icon: cImg('DA_Alune19.png'),
    abilityName: 'Ngân Hà Cộng Hưởng', abilityDesc: 'Gọi tia ánh sáng ngang hàng giảm kháng phép và tăng tốc đánh đồng minh.',
    stats: { hp: 760, mana: 70, initialMana: 20, ad: 45, as: 0.75, armor: 25, mr: 25, range: 4 },
    bisItems: ['spear_of_shojin', 'morellonomicon', 'void_staff'], altItems: ['jeweled_gauntlet'],
    bestArtifacts: ['art_manazane', 'art_blighting_jewel']
  },
  {
    id: 'jinx', apiName: 'DA_Jinx19', name: 'Jinx', cost: 4, traits: ['jazz', 'swiftstriker'], role: 'AD Carry',
    icon: cImg('DA_Jinx19.png'),
    abilityName: 'Súng Máy Nhịp Jazz', abilityDesc: 'Chuyển đổi giữa súng máy tốc đánh cực cao và tên lửa lan diện rộng.',
    stats: { hp: 760, mana: 55, initialMana: 0, ad: 70, as: 0.85, armor: 25, mr: 25, range: 4 },
    bisItems: ['guinsoos_rageblade', 'infinity_edge', 'last_whisper'], altItems: ['red_buff', 'krakens_fury'],
    bestArtifacts: ['art_flickerblade', 'art_fishbones']
  },
  {
    id: 'vayne', apiName: 'DA_Vayne19', name: 'Vayne', cost: 4, traits: ['rock', 'swiftstriker'], role: 'AD Carry',
    icon: cImg('DA_Vayne19.png'),
    abilityName: 'Mũi Tên Bạc Rock', abilityDesc: 'Mỗi đòn thứ 3 gây sát thương chuẩn cực lớn xuyên thủng mọi dàn tank.',
    stats: { hp: 750, mana: 45, initialMana: 0, ad: 68, as: 0.85, armor: 25, mr: 25, range: 4 },
    bisItems: ['guinsoos_rageblade', 'infinity_edge', 'krakens_fury'], altItems: ['last_whisper', 'red_buff'],
    bestArtifacts: ['art_flickerblade', 'art_fishbones']
  },

  // 3-Cost
  {
    id: 'galio', apiName: 'DA_Galio19', name: 'Galio', cost: 3, traits: ['classical', 'bodyguard'], role: 'Tank',
    icon: cImg('DA_Galio19.png'),
    abilityName: 'Khiên Cổ Điển', abilityDesc: 'Giảm sát thương nhận vào và khiêu khích kẻ địch xung quanh.',
    stats: { hp: 920, mana: 85, initialMana: 30, ad: 52, as: 0.65, armor: 55, mr: 55, range: 1 },
    bisItems: ['protectors_vow', 'gargoyle_stoneplate', 'warmogs_armor'], altItems: ['sunfire_cape']
  },
  {
    id: 'ksante', apiName: 'DA_KSante19', name: "K'Sante", cost: 3, traits: ['heartsteel', 'bodyguard'], role: 'Tank',
    icon: cImg('DA_KSante19.png'),
    abilityName: 'Chống Đỡ Tuyệt Đối', abilityDesc: 'Vào thế phòng thủ giảm phần lớn sát thương rồi hất văng mục tiêu.',
    stats: { hp: 900, mana: 75, initialMana: 25, ad: 55, as: 0.65, armor: 52, mr: 52, range: 1 },
    bisItems: ['gargoyle_stoneplate', 'warmogs_armor', 'spirit_visage'], altItems: ['sunfire_cape']
  },
  {
    id: 'bard', apiName: 'DA_Bard19', name: 'Bard', cost: 3, traits: ['jazz', 'prodigy'], role: 'Support',
    icon: cImg('DA_Bard19.png'),
    abilityName: 'Tù Và Lữ Khách', abilityDesc: 'Vừa gây sát thương phép vừa hồi máu đồng minh thấp máu nhất.',
    stats: { hp: 700, mana: 65, initialMana: 15, ad: 45, as: 0.75, armor: 25, mr: 25, range: 4 },
    bisItems: ['spear_of_shojin', 'morellonomicon', 'void_staff'], altItems: ['guinsoos_rageblade']
  },
  {
    id: 'swain', apiName: 'DA_Swain19', name: 'Swain', cost: 3, traits: ['rock', 'juggernaut'], role: 'Tank',
    icon: cImg('DA_Swain19.png'),
    abilityName: 'Hóa Quỷ Sân Khấu', abilityDesc: 'Tăng máu tối đa và hút sinh lực kẻ địch xung quanh.',
    stats: { hp: 900, mana: 80, initialMana: 30, ad: 50, as: 0.65, armor: 50, mr: 50, range: 1 },
    bisItems: ['warmogs_armor', 'ionic_spark', 'spirit_visage'], altItems: ['sunfire_cape']
  },
  {
    id: 'syndra', apiName: 'DA_Syndra19', name: 'Syndra', cost: 3, traits: ['beachpop', 'arcanist'], role: 'AP Carry',
    icon: cImg('DA_Syndra19.png'),
    abilityName: 'Bóng Nước Năng Lượng', abilityDesc: 'Ném cầu năng lượng tăng dần số lượng qua từng lần tung chiêu.',
    stats: { hp: 680, mana: 60, initialMana: 15, ad: 42, as: 0.75, armor: 25, mr: 25, range: 4 },
    bisItems: ['spear_of_shojin', 'void_staff', 'jeweled_gauntlet'], altItems: ['morellonomicon']
  },
  {
    id: 'viego', apiName: 'DA_Viego19', name: 'Viego', cost: 3, traits: ['pentakill', 'slayer'], role: 'Fighter',
    icon: cImg('DA_Viego19.png'),
    abilityName: 'Đoạn Mệnh Pentakill', abilityDesc: 'Nhảy đập xuống vùng đông địch, tăng sát thương mục tiêu nhận vào.',
    stats: { hp: 880, mana: 70, initialMana: 20, ad: 64, as: 0.78, armor: 45, mr: 45, range: 1 },
    bisItems: ['bloodthirster', 'titans_resolve', 'steraks_gage'], altItems: ['edge_of_night']
  },
  {
    id: 'malzahar', apiName: 'DA_Malzahar19', name: 'Malzahar', cost: 3, traits: ['prodigy', 'arcanist'], role: 'AP Carry',
    icon: cImg('DA_Malzahar19.png'),
    abilityName: 'Nhạc Sĩ Hư Không', abilityDesc: 'Tích lũy Nhạc Cụ để triệu hồi / mở khóa Baron Nashor 7 vàng.',
    stats: { hp: 700, mana: 60, initialMana: 15, ad: 45, as: 0.75, armor: 25, mr: 25, range: 4 },
    bisItems: ['spear_of_shojin', 'morellonomicon', 'void_staff'], altItems: ['rabadons_deathcap'],
    bestArtifacts: ['art_manazane', 'art_blighting_jewel']
  },
  {
    id: 'kaisa', apiName: 'DA_Kaisa19', name: "Kai'Sa", cost: 3, traits: ['kda', 'swiftstriker'], role: 'AD Carry',
    icon: cImg('DA_Kaisa19.png'),
    abilityName: 'Cơn Mưa Icathia', abilityDesc: 'Lướt né đòn và bắn loạt tên lửa gây sát thương vật lý.',
    stats: { hp: 680, mana: 65, initialMana: 10, ad: 60, as: 0.8, armor: 25, mr: 25, range: 4 },
    bisItems: ['infinity_edge', 'last_whisper', 'spear_of_shojin'], altItems: ['guinsoos_rageblade']
  },
  {
    id: 'evelynn', apiName: 'DA_Evelynn19', name: 'Evelynn', cost: 3, traits: ['kda', 'slayer'], role: 'Assassin',
    icon: cImg('DA_Evelynn19.png'),
    abilityName: 'Hắc Ám Quyến Rũ', abilityDesc: 'Gây sát thương phép tầm gần và tăng mạnh tốc độ đánh.',
    stats: { hp: 820, mana: 60, initialMana: 15, ad: 52, as: 0.8, armor: 42, mr: 42, range: 1 },
    bisItems: ['bloodthirster', 'jeweled_gauntlet', 'hand_of_justice'], altItems: ['ionic_spark']
  },
  {
    id: 'ekko', apiName: 'DA_Ekko19', name: 'Ekko', cost: 3, traits: ['truedamage', 'frontman'], role: 'Tank',
    icon: cImg('DA_Ekko19.png'),
    abilityName: 'Đảo Ngược Nhịp Điệu', abilityDesc: 'Tạo lá chắn dày và làm choáng kẻ địch xung quanh.',
    stats: { hp: 900, mana: 80, initialMana: 30, ad: 52, as: 0.7, armor: 52, mr: 52, range: 1 },
    bisItems: ['warmogs_armor', 'gargoyle_stoneplate', 'ionic_spark'], altItems: ['sunfire_cape']
  },
  {
    id: 'senna', apiName: 'DA_Senna19', name: 'Senna', cost: 3, traits: ['truedamage', 'swiftstriker'], role: 'AD Carry',
    icon: cImg('DA_Senna19.png'),
    abilityName: 'Ánh Sáng Xuyên Thấu', abilityDesc: 'Bắn tia sáng tầm xa gây sát thương diện rộng.',
    stats: { hp: 660, mana: 65, initialMana: 15, ad: 58, as: 0.78, armor: 25, mr: 25, range: 4 },
    bisItems: ['spear_of_shojin', 'infinity_edge', 'last_whisper'], altItems: ['red_buff']
  },

  // 2-Cost (Core Reroll Carries of Patch 19.1c / 19.2!)
  {
    id: 'ashe', apiName: 'DA_Ashe19', name: 'Ashe', cost: 2, traits: ['beachpop', 'swiftstriker', 'juggernaut'], role: 'AD Carry',
    icon: cImg('DA_Ashe19.png'),
    abilityName: 'Chú Tâm Tiễn Beach Pop', abilityDesc: 'Chủ lực bài **Ashe Dũng Sĩ** (Top 1 MetaTFT bản 19.1c/19.2): bắn loạt mũi tên liên hoàn cực mạnh khi lên 3★ ở cấp 6.',
    stats: { hp: 620, mana: 50, initialMana: 0, ad: 58, as: 0.82, armor: 22, mr: 22, range: 4 },
    bisItems: ['guinsoos_rageblade', 'infinity_edge', 'last_whisper'], altItems: ['krakens_fury', 'strikers_flail'],
    bestArtifacts: ['art_flickerblade', 'art_fishbones']
  },
  {
    id: 'annie', apiName: 'DA_Annie19', name: 'Annie', cost: 2, traits: ['beachpop', 'arcanist'], role: 'AP Carry',
    icon: cImg('DA_Annie19.png'),
    abilityName: 'Hỏa Cầu Đôi', abilityDesc: 'Tung chiêu liên tục trong bài Ashe Dũng Sĩ, gây sát thương phép ổn định khi lên 3★.',
    stats: { hp: 610, mana: 45, initialMana: 10, ad: 40, as: 0.72, armor: 22, mr: 22, range: 4 },
    bisItems: ['spear_of_shojin', 'jeweled_gauntlet', 'void_staff'], altItems: ['morellonomicon'],
    bestArtifacts: ['art_dawncore', 'art_manazane']
  },
  {
    id: 'lulu', apiName: 'DA_Lulu19', name: 'Lulu', cost: 2, traits: ['hyperpop', 'arcanist'], role: 'Support',
    icon: cImg('DA_Lulu19.png'),
    abilityName: 'Ngọn Giáo Lấp Lánh', abilityDesc: 'Bắn xuyên 2 mục tiêu, làm choáng và bơm Năng lượng + Tốc đánh Hyperpop cho Ashe/Ziggs.',
    stats: { hp: 600, mana: 55, initialMana: 15, ad: 40, as: 0.72, armor: 22, mr: 22, range: 4 },
    bisItems: ['spear_of_shojin', 'void_staff', 'morellonomicon'], altItems: ['jeweled_gauntlet']
  },
  {
    id: 'jax', apiName: 'DA_Jax19', name: 'Jax', cost: 2, traits: ['edm', 'bodyguard', 'swiftstriker'], role: 'Fighter',
    icon: cImg('DA_Jax19.png'),
    abilityName: 'Phản Công EDM', abilityDesc: 'Chủ lực bài **Jax Vệ Sĩ** (Top 3 MetaTFT bản 19.1c/19.2): nhảy bổ gây sát thương hỗn hợp và cộng dồn AD/AP khi lên 3★ ở cấp 6.',
    stats: { hp: 820, mana: 60, initialMana: 20, ad: 58, as: 0.8, armor: 48, mr: 48, range: 1 },
    bisItems: ['bloodthirster', 'titans_resolve', 'hand_of_justice'], altItems: ['jeweled_gauntlet', 'guinsoos_rageblade'],
    bestArtifacts: ['art_rapidfire', 'art_zhonyas', 'art_wits_end']
  },
  {
    id: 'seraphine', apiName: 'DA_Seraphine19_Indie', name: 'Seraphine', cost: 2, traits: ['indie', 'arcanist'], role: 'AP Carry',
    icon: cImg('DA_Seraphine19_Indie.png'),
    abilityName: 'Âm Sóng Indie', abilityDesc: 'Phụ sát thương phép & hồi máu tuyến đầu cực mạnh trong bài Jax Vệ Sĩ 3★.',
    stats: { hp: 610, mana: 65, initialMana: 15, ad: 42, as: 0.72, armor: 22, mr: 22, range: 4 },
    bisItems: ['spear_of_shojin', 'morellonomicon', 'void_staff'], altItems: ['jeweled_gauntlet', 'strikers_flail'],
    bestArtifacts: ['art_dawncore', 'art_blighting_jewel']
  },
  {
    id: 'nasus', apiName: 'DA_Nasus19', name: 'Nasus', cost: 2, traits: ['classical', 'bodyguard'], role: 'Tank',
    icon: cImg('DA_Nasus19.png'),
    abilityName: 'Cơn Thịnh Nộ Cổ Điển', abilityDesc: 'Chống chịu 2 vàng chủ lực ở cả bài Jax Vệ Sĩ (3★) và Thresh Cổ Điển.',
    stats: { hp: 840, mana: 80, initialMana: 25, ad: 52, as: 0.65, armor: 48, mr: 48, range: 1 },
    bisItems: ['gargoyle_stoneplate', 'warmogs_armor', 'sunfire_cape'], altItems: ['ionic_spark', 'spirit_visage']
  },
  {
    id: 'lucian', apiName: 'DA_Lucian19', name: 'Lucian', cost: 2, traits: ['jazz', 'swiftstriker'], role: 'AD Carry',
    icon: cImg('DA_Lucian19.png'),
    abilityName: 'Thanh Trừng Nhịp Jazz', abilityDesc: 'Bắn liên hoàn giảm giáp mục tiêu — mảnh kích Jazz quan trọng cho Thresh Cổ Điển & Jazz Jinx.',
    stats: { hp: 600, mana: 60, initialMana: 10, ad: 54, as: 0.78, armor: 22, mr: 22, range: 4 },
    bisItems: ['last_whisper', 'red_buff', 'spear_of_shojin'], altItems: ['infinity_edge']
  },
  {
    id: 'karthus', apiName: 'DA_Karthus19', name: 'Karthus', cost: 2, traits: ['pentakill', 'arcanist'], role: 'AP Carry',
    icon: cImg('DA_Karthus19.png'),
    abilityName: 'Khúc Cầu Hồn', abilityDesc: 'Gây sát thương phép lên các mục tiêu thấp máu nhất — kích Pentakill mở khóa Mordekaiser.',
    stats: { hp: 600, mana: 75, initialMana: 20, ad: 40, as: 0.72, armor: 22, mr: 22, range: 4 },
    bisItems: ['spear_of_shojin', 'jeweled_gauntlet', 'rabadons_deathcap'], altItems: ['void_staff']
  },
  {
    id: 'gragas', apiName: 'DA_Gragas19', name: 'Gragas', cost: 2, traits: ['kda', 'juggernaut'], role: 'Tank',
    icon: cImg('DA_Gragas19.png'),
    abilityName: 'Say Quá Hóa Cuồng', abilityDesc: 'Uống rượu hồi máu và hất nổ kẻ địch xung quanh.',
    stats: { hp: 840, mana: 80, initialMana: 25, ad: 50, as: 0.65, armor: 45, mr: 45, range: 1 },
    bisItems: ['warmogs_armor', 'sunfire_cape', 'gargoyle_stoneplate'], altItems: ['ionic_spark']
  },
  {
    id: 'ezreal', apiName: 'DA_Ezreal19', name: 'Ezreal', cost: 2, traits: ['heartsteel', 'swiftstriker'], role: 'AD Carry',
    icon: cImg('DA_Ezreal19.png'),
    abilityName: 'Cung Ánh Sáng', abilityDesc: 'Cầm đồ hộ Aphelios đầu/giữa trận cực tốt trong đội hình Heartsteel.',
    stats: { hp: 600, mana: 55, initialMana: 10, ad: 54, as: 0.78, armor: 22, mr: 22, range: 4 },
    bisItems: ['infinity_edge', 'last_whisper', 'red_buff'], altItems: ['guinsoos_rageblade']
  },
  {
    id: 'qiyana', apiName: 'DA_Qiyana19', name: 'Qiyana', cost: 2, traits: ['truedamage', 'slayer'], role: 'Fighter',
    icon: cImg('DA_Qiyana19.png'),
    abilityName: 'Đẩy Lùi Sân Khấu', abilityDesc: 'Đẩy lùi mục tiêu và nhân bản trang bị tạm thời cho đồng minh.',
    stats: { hp: 780, mana: 65, initialMana: 15, ad: 56, as: 0.78, armor: 42, mr: 42, range: 1 },
    bisItems: ['bloodthirster', 'titans_resolve', 'hand_of_justice'], altItems: ['edge_of_night']
  },
  {
    id: 'camille', apiName: 'DA_Camille19', name: 'Camille', cost: 2, traits: ['rock', 'slayer'], role: 'Fighter',
    icon: cImg('DA_Camille19.png'),
    abilityName: 'Đá Quét Rock', abilityDesc: 'Đấu sĩ giữ máu đầu trận và kích Rock cho bài Vayne/Locke.',
    stats: { hp: 790, mana: 60, initialMana: 15, ad: 56, as: 0.78, armor: 44, mr: 44, range: 1 },
    bisItems: ['bloodthirster', 'titans_resolve', 'steraks_gage'], altItems: ['edge_of_night']
  },

  // 1-Cost
  {
    id: 'taric', apiName: 'DA_Taric19', name: 'Taric', cost: 1, traits: ['beachpop', 'juggernaut'], role: 'Tank',
    icon: cImg('DA_Taric19.png'),
    abilityName: 'Khiên Pha Lê', abilityDesc: 'Tạo lá chắn dày bảo kê tuyến đầu trong bài Ashe Dũng Sĩ.',
    stats: { hp: 720, mana: 75, initialMana: 25, ad: 45, as: 0.62, armor: 42, mr: 42, range: 1 },
    bisItems: ['gargoyle_stoneplate', 'warmogs_armor', 'spirit_visage'], altItems: ['sunfire_cape']
  },
  {
    id: 'ziggs', apiName: 'DA_Ziggs19', name: 'Ziggs', cost: 1, traits: ['hyperpop', 'arcanist', 'swiftstriker'], role: 'AP Carry',
    icon: cImg('DA_Ziggs19.png'),
    abilityName: 'Bom Lấp Lánh Hyperpop', abilityDesc: 'Ném bom tách mảnh trừ kháng phép — kích Hyperpop cực mạnh cho Ashe Dũng Sĩ và bài Reroll Ziggs.',
    stats: { hp: 540, mana: 55, initialMana: 10, ad: 40, as: 0.72, armor: 20, mr: 20, range: 4 },
    bisItems: ['spear_of_shojin', 'jeweled_gauntlet', 'void_staff'], altItems: ['morellonomicon', 'red_buff'],
    bestArtifacts: ['art_manazane', 'art_dawncore']
  },
  {
    id: 'kennen', apiName: 'DA_Kennen19', name: 'Kennen', cost: 1, traits: ['truedamage', 'bodyguard'], role: 'Tank',
    icon: cImg('DA_Kennen19.png'),
    abilityName: 'Bão Sấm Sét', abilityDesc: 'Gây choáng tuyến đầu diện rộng — dễ lên 3★ trong bài Jax Vệ Sĩ.',
    stats: { hp: 700, mana: 75, initialMana: 25, ad: 45, as: 0.65, armor: 40, mr: 40, range: 1 },
    bisItems: ['protectors_vow', 'ionic_spark', 'warmogs_armor'], altItems: ['sunfire_cape']
  },
  {
    id: 'lillia', apiName: 'DA_Lillia19', name: 'Lillia', cost: 1, traits: ['kda', 'bodyguard'], role: 'Tank',
    icon: cImg('DA_Lillia19.png'),
    abilityName: 'Khúc Ru K/DA', abilityDesc: 'Gây sát thương phép xung quanh và hồi máu — kích Vệ Sĩ & K/DA.',
    stats: { hp: 700, mana: 75, initialMana: 20, ad: 44, as: 0.65, armor: 40, mr: 40, range: 1 },
    bisItems: ['warmogs_armor', 'sunfire_cape', 'gargoyle_stoneplate'], altItems: ['ionic_spark']
  },
  {
    id: 'neeko', apiName: 'DA_Neeko19', name: 'Neeko', cost: 1, traits: ['kda', 'frontman'], role: 'Tank',
    icon: cImg('DA_Neeko19.png'),
    abilityName: 'Nở Hoa Sân Khấu', abilityDesc: 'Tạo lá chắn và gây sát thương phép diện rộng quanh bản thân.',
    stats: { hp: 710, mana: 75, initialMana: 25, ad: 44, as: 0.65, armor: 40, mr: 40, range: 1 },
    bisItems: ['warmogs_armor', 'ionic_spark', 'gargoyle_stoneplate'], altItems: ['sunfire_cape']
  },
  {
    id: 'olaf', apiName: 'DA_Olaf19', name: 'Olaf', cost: 1, traits: ['pentakill', 'juggernaut'], role: 'Fighter',
    icon: cImg('DA_Olaf19.png'),
    abilityName: 'Điên Cuồng Pentakill', abilityDesc: 'Tăng tốc đánh & hồi máu theo phần trăm máu đã mất — mảnh kích Pentakill + Dũng Sĩ.',
    stats: { hp: 720, mana: 0, initialMana: 0, ad: 52, as: 0.72, armor: 40, mr: 40, range: 1 },
    bisItems: ['bloodthirster', 'titans_resolve', 'steraks_gage'], altItems: ['warmogs_armor']
  },
  {
    id: 'gnar', apiName: 'DA_Gnar19', name: 'Gnar', cost: 1, traits: ['pentakill', 'rock'], role: 'Fighter',
    icon: cImg('DA_Gnar19.png'),
    abilityName: 'Gnar Khổng Lồ', abilityDesc: 'Nhảy vào giữa đội hình biến khổng lồ — kích đồng thời Pentakill & Rock.',
    stats: { hp: 710, mana: 70, initialMana: 20, ad: 50, as: 0.7, armor: 40, mr: 40, range: 1 },
    bisItems: ['bloodthirster', 'titans_resolve', 'steraks_gage'], altItems: ['warmogs_armor']
  },
  {
    id: 'kobuko', apiName: 'DA_Kobuko19', name: 'Kobuko', cost: 1, traits: ['hyperpop', 'juggernaut'], role: 'Tank',
    icon: cImg('DA_Kobuko19.png'),
    abilityName: 'Vũ Điệu Lợi Tức', abilityDesc: 'Chống chịu rẻ tiền tăng máu theo vàng dự trữ — giữ máu cực tốt cho bài Hyperpop.',
    stats: { hp: 730, mana: 75, initialMana: 25, ad: 45, as: 0.65, armor: 42, mr: 42, range: 1 },
    bisItems: ['warmogs_armor', 'gargoyle_stoneplate', 'sunfire_cape'], altItems: ['spirit_visage']
  },
  {
    id: 'sett', apiName: 'DA_Sett19', name: 'Sett', cost: 1, traits: ['heartsteel', 'juggernaut'], role: 'Tank',
    icon: cImg('DA_Sett19.png'),
    abilityName: 'Cú Đấm Heartsteel', abilityDesc: 'Tạo lá chắn và đấm hình nón — mảnh đầu trận chuẩn cho Heartsteel.',
    stats: { hp: 730, mana: 80, initialMana: 25, ad: 48, as: 0.65, armor: 42, mr: 42, range: 1 },
    bisItems: ['warmogs_armor', 'sunfire_cape', 'gargoyle_stoneplate'], altItems: ['spirit_visage']
  },
  {
    id: 'kayn', apiName: 'DA_Kayn19', name: 'Kayn', cost: 1, traits: ['heartsteel', 'slayer'], role: 'Fighter',
    icon: cImg('DA_Kayn19.png'),
    abilityName: 'Trảm Heartsteel', abilityDesc: 'Xoay lưỡi hái gây sát thương vật lý xung quanh.',
    stats: { hp: 680, mana: 60, initialMana: 15, ad: 52, as: 0.75, armor: 38, mr: 38, range: 1 },
    bisItems: ['bloodthirster', 'hand_of_justice', 'edge_of_night'], altItems: ['titans_resolve']
  },
  {
    id: 'varus', apiName: 'DA_Varus19', name: 'Varus', cost: 1, traits: ['rock', 'swiftstriker'], role: 'AD Carry',
    icon: cImg('DA_Varus19.png'),
    abilityName: 'Mũi Tên Xuyên Phá', abilityDesc: 'Giữ đồ AD đầu trận và kích Rock + Tốc Kích cho bài Vayne/Locke.',
    stats: { hp: 550, mana: 60, initialMana: 10, ad: 52, as: 0.75, armor: 20, mr: 20, range: 4 },
    bisItems: ['guinsoos_rageblade', 'infinity_edge', 'last_whisper'], altItems: ['red_buff']
  }
];

export const BUILTIN_AUGMENTS: TftAugment[] = [
  {
    id: 'aug_portable_forge', name: 'Portable Forge', nameVi: 'Lò Rèn Di Động', rarity: 'gold', tier: 'S',
    avgPlace: 3.88, top4Rate: 59.6, winRate: 17.2,
    description: 'Open an Armory and choose 1 of 4 unique Artifacts.',
    descriptionVi: 'Mở kho vũ khí chọn 1 trong 4 Tạo Tác (cực mạnh để lấy Đao Chớp, Đại Bác Liên Thanh, Thánh Kiếm Manazane).',
    tags: ['Artifact', 'Combat', 'Flex']
  },
  {
    id: 'aug_living_forge', name: 'Living Forge', nameVi: 'Lò Rèn Thần Thoại', rarity: 'prismatic', tier: 'S',
    avgPlace: 3.74, top4Rate: 62.6, winRate: 19.5,
    description: 'Gain a random Artifact Anvil now and every 10 player combats.',
    descriptionVi: 'Nhận ngay 1 Gói Tạo Tác và thêm 1 gói mỗi 10 vòng đấu người chơi.',
    tags: ['Artifact', 'Scaling']
  },
  {
    id: 'aug_prismatic_ticket', name: 'Prismatic Ticket', nameVi: 'Vé Kim Cương', rarity: 'prismatic', tier: 'S',
    avgPlace: 3.78, top4Rate: 61.9, winRate: 19.0,
    description: '45% chance for a free Shop reroll on every roll.',
    descriptionVi: '45% nhận lượt đổi miễn phí — S+ cho bài Ashe Dũng Sĩ 3★ và Jax Vệ Sĩ 3★!',
    tags: ['Reroll', 'Econ', '3-Star']
  },
  {
    id: 'aug_radiant_relics', name: 'Radiant Relics', nameVi: 'Kho Báu Ánh Sáng', rarity: 'prismatic', tier: 'S',
    avgPlace: 3.82, top4Rate: 61.1, winRate: 18.1,
    description: 'Choose 1 of 5 Radiant items and gain a Magnetic Remover.',
    descriptionVi: 'Chọn 1 trong 5 Trang bị Ánh Sáng kèm Nam Châm Hoàng Kim.',
    tags: ['Radiant', 'Combat']
  },
  {
    id: 'aug_pentakill_crest', name: 'Pentakill Crest', nameVi: 'Huy Hiệu Pentakill', rarity: 'gold', tier: 'S',
    avgPlace: 3.84, top4Rate: 60.5, winRate: 18.4,
    description: 'Gain a Pentakill Emblem and a Karthus.',
    descriptionVi: 'Nhận 1 Ấn Pentakill và 1 Karthus — mở sớm mốc 7 Pentakill Mordekaiser.',
    tags: ['Emblem', 'pentakill']
  },
  {
    id: 'aug_bodyguard_crest', name: 'Bodyguard Crest', nameVi: 'Huy Hiệu Vệ Sĩ', rarity: 'gold', tier: 'S',
    avgPlace: 3.86, top4Rate: 60.2, winRate: 17.9,
    description: 'Gain a Bodyguard Emblem and a Nasus.',
    descriptionVi: 'Nhận 1 Ấn Vệ Sĩ và 1 Nasus — bùng nổ mốc 6 Vệ Sĩ bài Jax.',
    tags: ['Emblem', 'bodyguard']
  },
  {
    id: 'aug_classical_crest', name: 'Classical Crest', nameVi: 'Huy Hiệu Cổ Điển', rarity: 'gold', tier: 'S',
    avgPlace: 3.88, top4Rate: 59.8, winRate: 17.5,
    description: 'Gain a Classical Emblem and a Galio.',
    descriptionVi: 'Nhận 1 Ấn Cổ Điển và 1 Galio — kích sớm mốc 6 Cổ Điển bản 19.2.',
    tags: ['Emblem', 'classical']
  },
  {
    id: 'aug_jazz_crest', name: 'Jazz Crest', nameVi: 'Huy Hiệu Jazz', rarity: 'gold', tier: 'S',
    avgPlace: 3.81, top4Rate: 61.3, winRate: 18.7,
    description: 'Gain a Jazz Emblem and a Bard.',
    descriptionVi: 'Nhận 1 Ấn Jazz và 1 Bard — cực mạnh cho các bài kẹp nhiều Tộc/Hệ Fast 8/9.',
    tags: ['Emblem', 'jazz', 'Flex']
  },
  {
    id: 'aug_pandoras_bench', name: "Pandora's Bench", nameVi: 'Hàng Chờ Pandora', rarity: 'silver', tier: 'S',
    avgPlace: 3.95, top4Rate: 58.6, winRate: 16.9,
    description: '3 rightmost bench slots transform into random same-cost units each round.',
    descriptionVi: '3 ô cuối hàng chờ biến đổi tướng cùng giá tiền mỗi vòng — siêu dễ dát vàng Ashe/Jax 3★.',
    tags: ['Reroll', '3-Star']
  },
  {
    id: 'aug_hedge_fund', name: 'Hedge Fund', nameVi: 'Quỹ Phòng Hộ', rarity: 'prismatic', tier: 'A',
    avgPlace: 4.04, top4Rate: 56.9, winRate: 16.5,
    description: 'Gain 22 gold and max interest becomes 10.',
    descriptionVi: 'Nhận 22 vàng, lợi tức tối đa 10 — đẩy Fast 9 Mordekaiser / Baron Nashor cực mượt.',
    tags: ['Econ', 'Fast 9']
  },
  {
    id: 'aug_jeweled_lotus', name: 'Jeweled Lotus II', nameVi: 'Khảm Bảo Thạch II', rarity: 'gold', tier: 'S',
    avgPlace: 3.92, top4Rate: 59.0, winRate: 16.6,
    description: 'Team gains +20% Crit Chance and abilities can crit.',
    descriptionVi: 'Toàn đội nhận +20% Chí mạng và kỹ năng có thể chí mạng.',
    tags: ['Combat', 'AP', 'AD']
  },
  {
    id: 'aug_heartsteel_crest', name: 'Heartsteel Crest', nameVi: 'Huy Hiệu Heartsteel', rarity: 'gold', tier: 'S',
    avgPlace: 3.87, top4Rate: 60.0, winRate: 18.3,
    description: 'Gain a Heartsteel Emblem and an Ezreal.',
    descriptionVi: 'Nhận 1 Ấn Heartsteel và 1 Ezreal — kích mốc 7 Heartsteel (+140% bản 19.2).',
    tags: ['Emblem', 'heartsteel']
  }
];

// Exact Patch 19.1c / 19.2 MetaTFT Top Compositions!
export const BUILTIN_COMPS: TeamComp[] = [
  {
    id: 'comp_19_ashe_juggernaut',
    name: 'Juggernaut Ashe Reroll',
    nameVi: 'Ashe Dũng Sĩ (Reroll Cấp 6)',
    tier: 'S',
    playstyle: 'Slow Roll 6',
    difficulty: 'Dễ',
    avgPlace: 4.00,
    top4Rate: 60.4,
    winRate: 17.8,
    pickRate: 0.29,
    units: [
      { championId: 'taric', row: 0, col: 2, stars: 2, items: ['gargoyle_stoneplate', 'spirit_visage', 'warmogs_armor'] },
      { championId: 'yorick', row: 0, col: 3, stars: 2, items: ['sunfire_cape', 'protectors_vow'] },
      { championId: 'zac', row: 0, col: 4, stars: 2, items: [] },
      { championId: 'annie', row: 3, col: 1, stars: 3, items: ['spear_of_shojin', 'jeweled_gauntlet'], isCarry: true },
      { championId: 'lulu', row: 3, col: 4, stars: 3, items: ['void_staff'] },
      { championId: 'syndra', row: 3, col: 2, stars: 2, items: [] },
      { championId: 'ziggs', row: 3, col: 5, stars: 2, items: ['morellonomicon'] },
      { championId: 'ashe', row: 3, col: 6, stars: 3, items: ['guinsoos_rageblade', 'infinity_edge', 'last_whisper'], isCarry: true }
    ],
    coreArtifacts: ['art_flickerblade', 'art_fishbones', 'art_dawncore', 'art_talisman'],
    coreEmblems: ['emb_juggernaut', 'emb_swiftstriker'],
    coreComponents: ['recurve_bow', 'bf_sword', 'giants_belt', 'sparring_gloves'],
    coreAugments: ['aug_prismatic_ticket', 'aug_pandoras_bench', 'aug_portable_forge'],
    gameplanVi: [
      'Đầu trận (Stage 2): Giữ mọi bản sao Ashe, Annie, Lulu, Taric, Ziggs. Ưu tiên ghép Cuồng Đao + đồ tank sớm.',
      'Giữa trận (Cấp 6 — Stage 3-2 đến 4-2): Slow-roll trên 50 vàng ở cấp 6 để dát vàng Ashe 3★, Annie 3★ và Lulu 3★ (bật Theo dõi thẻ 3★ trên Overlay!).',
      'Cuối trận (Cấp 7–8): Đẩy cấp kẹp thêm Yorick + Zac kích mốc 4 Dũng Sĩ + Beach Pop + Hyperpop bơm tốc đánh cho Ashe.'
    ],
    gameplanEn: [
      'Early: Collect Ashe, Annie, Lulu, Taric, Ziggs. Slam Guinsoo and tank items early.',
      'Mid (Level 6): Slow-roll above 50g at Level 6 for Ashe 3★, Annie 3★, and Lulu 3★.',
      'Late (Level 7–8): Push levels to add Yorick + Zac for 4 Juggernaut + Beach Pop + Hyperpop.'
    ]
  },
  {
    id: 'comp_19_thresh_classical',
    name: 'Classical Thresh & Jhin',
    nameVi: 'Thresh Cổ Điển',
    tier: 'S',
    playstyle: 'Fast 8',
    difficulty: 'Dễ',
    avgPlace: 4.09,
    top4Rate: 58.9,
    winRate: 16.5,
    pickRate: 0.67,
    units: [
      { championId: 'thresh', row: 0, col: 3, stars: 2, items: ['gargoyle_stoneplate', 'spirit_visage', 'warmogs_armor'], isCarry: true },
      { championId: 'galio', row: 0, col: 2, stars: 2, items: ['protectors_vow'] },
      { championId: 'ksante', row: 0, col: 4, stars: 2, items: [] },
      { championId: 'nasus', row: 0, col: 1, stars: 2, items: ['sunfire_cape'] },
      { championId: 'smeech', row: 0, col: 5, stars: 2, items: ['bloodthirster', 'edge_of_night', 'steraks_gage'] },
      { championId: 'vladimir', row: 1, col: 3, stars: 2, items: ['morellonomicon', 'jeweled_gauntlet'] },
      { championId: 'lucian', row: 3, col: 1, stars: 2, items: [] },
      { championId: 'mel', row: 3, col: 5, stars: 2, items: ['spear_of_shojin', 'void_staff'], isCarry: true },
      { championId: 'jhin', row: 3, col: 6, stars: 2, items: ['infinity_edge', 'last_whisper', 'strikers_flail'], isCarry: true }
    ],
    coreArtifacts: ['art_lightshield', 'art_talisman', 'art_manazane', 'art_fishbones'],
    coreEmblems: ['emb_classical', 'emb_jazz'],
    coreComponents: ['chain_vest', 'negatron_cloak', 'bf_sword', 'tear'],
    coreAugments: ['aug_classical_crest', 'aug_jazz_crest', 'aug_portable_forge'],
    gameplanVi: [
      'Đầu trận: Chơi khung Cổ Điển (Nasus, Galio) + Lucian cầm đồ AD giữ máu, tích lũy thời gian Mê Hoặc để mở khóa Thresh sớm.',
      'Giữa trận (4-2): Lên cấp 8 roll tìm Thresh 2★, Jhin 2★ và Mel 2★ làm bộ khung công thủ toàn diện.',
      'Cuối trận (Cấp 9): Bổ sung Vladimir 2★ và Smeech (7 vàng) để tối đa sát thương cuối trận (bản 19.2 buff sát thương mốc 6 Cổ Điển).'
    ],
    gameplanEn: [
      'Early: Play Classical frontline (Nasus, Galio) with Lucian holding AD items to unlock Thresh.',
      'Mid (4-2): Fast 8 to stabilize on Thresh 2★, Jhin 2★, and Mel 2★.',
      'Late (Level 9): Cap with Vladimir 2★ and 7-cost Smeech.'
    ]
  },
  {
    id: 'comp_19_jax_bodyguard',
    name: 'Bodyguard Jax Reroll',
    nameVi: 'Jax Vệ Sĩ (Reroll Cấp 6)',
    tier: 'S',
    playstyle: 'Slow Roll 6',
    difficulty: 'Trung bình',
    avgPlace: 4.10,
    top4Rate: 58.4,
    winRate: 16.2,
    pickRate: 0.58,
    units: [
      { championId: 'jax', row: 0, col: 3, stars: 3, items: ['bloodthirster', 'titans_resolve', 'hand_of_justice'], isCarry: true },
      { championId: 'nasus', row: 0, col: 2, stars: 3, items: ['gargoyle_stoneplate', 'warmogs_armor', 'ionic_spark'], isCarry: false },
      { championId: 'kennen', row: 0, col: 4, stars: 3, items: ['protectors_vow', 'sunfire_cape'] },
      { championId: 'leona', row: 0, col: 1, stars: 2, items: [] },
      { championId: 'ksante', row: 0, col: 5, stars: 2, items: [] },
      { championId: 'lillia', row: 0, col: 0, stars: 2, items: [] },
      { championId: 'vi', row: 1, col: 4, stars: 2, items: ['steraks_gage', 'edge_of_night'] },
      { championId: 'seraphine', row: 3, col: 6, stars: 3, items: ['spear_of_shojin', 'morellonomicon', 'void_staff'], isCarry: true }
    ],
    coreArtifacts: ['art_rapidfire', 'art_zhonyas', 'art_wits_end', 'art_lightshield'],
    coreEmblems: ['emb_bodyguard'],
    coreComponents: ['bf_sword', 'chain_vest', 'negatron_cloak', 'tear'],
    coreAugments: ['aug_bodyguard_crest', 'aug_prismatic_ticket', 'aug_pandoras_bench'],
    gameplanVi: [
      'Đầu trận: Bắt mọi bản sao Jax, Seraphine, Nasus, Kennen, Lillia. Ưu tiên ghép Huyết Kiếm + Quyền Năng cho Jax và Nỏ Sét giảm kháng phép.',
      'Giữa trận (Cấp 6): Slow-roll ở cấp 6 tìm Jax 3★, Seraphine 3★, Nasus 3★ (và Kennen 3★ nếu ra nhiều).',
      'Cuối trận (Cấp 7–8): Kích trọn mốc 6 Vệ Sĩ + EDM với Vi 5 vàng để tuyến đầu siêu trâu và dọn giao tranh cực nhanh.'
    ],
    gameplanEn: [
      'Early: Collect Jax, Seraphine, Nasus, Kennen, Lillia. Slam Bloodthirster + Titan on Jax and Ionic Spark.',
      'Mid (Level 6): Slow-roll at Level 6 for Jax 3★, Seraphine 3★, Nasus 3★, and Kennen 3★.',
      'Late (Level 7–8): Cap with 6 Bodyguard + 5-cost Vi for EDM synergy.'
    ]
  },
  {
    id: 'comp_19_mordekaiser_pentakill',
    name: 'Pentakill Mordekaiser',
    nameVi: 'Mordekaiser Pentakill',
    tier: 'S',
    playstyle: 'Fast 9',
    difficulty: 'Dễ',
    avgPlace: 4.12,
    top4Rate: 58.1,
    winRate: 18.4,
    pickRate: 0.05,
    units: [
      { championId: 'mordekaiser', row: 0, col: 3, stars: 2, items: ['bloodthirster', 'edge_of_night', 'guinsoos_rageblade'], isCarry: true },
      { championId: 'yorick', row: 0, col: 2, stars: 2, items: ['gargoyle_stoneplate', 'warmogs_armor', 'spirit_visage'] },
      { championId: 'garen', row: 0, col: 4, stars: 2, items: ['sunfire_cape'] },
      { championId: 'rell', row: 0, col: 1, stars: 2, items: ['protectors_vow'] },
      { championId: 'nidalee', row: 0, col: 5, stars: 2, items: ['titans_resolve', 'hand_of_justice'] },
      { championId: 'viego', row: 1, col: 4, stars: 2, items: [] },
      { championId: 'olaf', row: 1, col: 2, stars: 2, items: [] },
      { championId: 'karthus', row: 3, col: 1, stars: 2, items: [] },
      { championId: 'mel', row: 3, col: 6, stars: 2, items: ['spear_of_shojin', 'morellonomicon', 'void_staff'], isCarry: true }
    ],
    coreArtifacts: ['art_rapidfire', 'art_zhonyas', 'art_wits_end', 'art_titanic_hydra'],
    coreEmblems: ['emb_pentakill', 'emb_juggernaut'],
    coreComponents: ['bf_sword', 'recurve_bow', 'chain_vest', 'negatron_cloak'],
    coreAugments: ['aug_pentakill_crest', 'aug_hedge_fund', 'aug_living_forge'],
    gameplanVi: [
      'Đầu trận: Chơi khung Pentakill (Olaf, Gnar, Karthus, Viego) nâng cấp sao sớm để mở khóa Mordekaiser nhanh nhất có thể.',
      'Giữa trận: Giữ máu & đẩy cấp nhanh 8–9 với lõi kinh tế, cho Viego hoặc Kayle cầm đồ hộ Mordekaiser.',
      'Cuối trận (Cấp 9): Dồn đồ BIS cho Mordekaiser 2★ (Đại Bác Liên Thanh / Zhonya cực kỳ bá đạo) + Yorick, Garen, Rell, Nidalee và Mel.'
    ],
    gameplanEn: [
      'Early: Upgrade early Pentakill star levels (Olaf, Gnar, Karthus, Viego) to unlock Mordekaiser.',
      'Mid: Maintain high econ to reach Level 8/9; use Viego as item holder.',
      'Late (Level 9): Cap with Mordekaiser 2★ + Yorick, Garen, Rell, Nidalee, Mel.'
    ]
  },
  {
    id: 'comp_19_kayle_swiftstriker',
    name: 'Swiftstriker Kayle',
    nameVi: 'Kayle Tốc Kích',
    tier: 'S',
    playstyle: 'Fast 8',
    difficulty: 'Trung bình',
    avgPlace: 4.15,
    top4Rate: 57.6,
    winRate: 16.0,
    pickRate: 0.41,
    units: [
      { championId: 'yorick', row: 0, col: 3, stars: 2, items: ['gargoyle_stoneplate', 'warmogs_armor', 'spirit_visage'] },
      { championId: 'galio', row: 0, col: 2, stars: 2, items: ['protectors_vow'] },
      { championId: 'swain', row: 0, col: 4, stars: 2, items: ['ionic_spark'] },
      { championId: 'olaf', row: 0, col: 1, stars: 2, items: [] },
      { championId: 'locke', row: 0, col: 5, stars: 2, items: ['edge_of_night', 'jeweled_gauntlet', 'rabadons_deathcap'], isCarry: true },
      { championId: 'smeech', row: 1, col: 5, stars: 2, items: ['bloodthirster', 'steraks_gage'] },
      { championId: 'bard', row: 3, col: 1, stars: 2, items: [] },
      { championId: 'mel', row: 3, col: 5, stars: 2, items: ['morellonomicon', 'spear_of_shojin', 'void_staff'] },
      { championId: 'kayle', row: 3, col: 6, stars: 2, items: ['guinsoos_rageblade', 'jeweled_gauntlet', 'strikers_flail'], isCarry: true }
    ],
    coreArtifacts: ['art_flickerblade', 'art_wits_end', 'art_zhonyas', 'art_manazane'],
    coreEmblems: ['emb_swiftstriker', 'emb_jazz', 'emb_pentakill'],
    coreComponents: ['recurve_bow', 'needlessly_large_rod', 'sparring_gloves', 'giants_belt'],
    coreAugments: ['aug_jazz_crest', 'aug_jeweled_lotus', 'aug_portable_forge'],
    gameplanVi: [
      'Đầu trận: Ghép Cuồng Đao / Bùa Đỏ + Găng Bảo Thạch sớm cho Ziggs hoặc Ashe giữ máu theo nhịp tempo.',
      'Giữa trận (4-2): Lên cấp 8 roll khung Kayle 2★ + Locke 2★ + Yorick 2★ + Mel kích cùng lúc Tốc Kích, Pentakill, Rock, Jazz, Dũng Sĩ.',
      'Cuối trận (Cấp 9): Thêm Smeech 7 vàng (khi kích đủ số Tộc/Hệ) để khóa top 1.'
    ],
    gameplanEn: [
      'Early: Play AP/AS tempo opener holding Guinsoo + Jeweled Gauntlet.',
      'Mid (4-2): Roll at Level 8 for Kayle 2★, Locke 2★, Yorick 2★, and Mel.',
      'Late (Level 9): Fit 7-cost Smeech and Jazz/Rock synergies for massive scaling.'
    ]
  },
  {
    id: 'comp_19_kda_ahri',
    name: 'K/DA Ahri & Akali',
    nameVi: 'K/DA Ahri & Akali',
    tier: 'S',
    playstyle: 'Fast 8',
    difficulty: 'Dễ',
    avgPlace: 4.18,
    top4Rate: 56.8,
    winRate: 15.6,
    pickRate: 0.35,
    units: [
      { championId: 'leona', row: 0, col: 3, stars: 2, items: ['gargoyle_stoneplate', 'warmogs_armor', 'ionic_spark'] },
      { championId: 'gragas', row: 0, col: 2, stars: 2, items: ['sunfire_cape'] },
      { championId: 'neeko', row: 0, col: 4, stars: 2, items: [] },
      { championId: 'lillia', row: 0, col: 1, stars: 2, items: [] },
      { championId: 'evelynn', row: 0, col: 5, stars: 2, items: [] },
      { championId: 'akali_kda', row: 1, col: 5, stars: 2, items: ['edge_of_night', 'hand_of_justice', 'jeweled_gauntlet'], isCarry: true },
      { championId: 'kaisa', row: 3, col: 1, stars: 2, items: ['infinity_edge', 'last_whisper'] },
      { championId: 'ahri', row: 3, col: 6, stars: 2, items: ['spear_of_shojin', 'jeweled_gauntlet', 'rabadons_deathcap'], isCarry: true }
    ],
    coreArtifacts: ['art_manazane', 'art_dawncore', 'art_zhonyas', 'art_lightshield'],
    coreEmblems: ['emb_arcanist', 'emb_bodyguard'],
    coreComponents: ['tear', 'needlessly_large_rod', 'sparring_gloves', 'chain_vest'],
    coreAugments: ['aug_jeweled_lotus', 'aug_portable_forge', 'aug_radiant_relics'],
    gameplanVi: [
      'Đầu trận: K/DA tính theo tổng cấp sao nên hãy nâng 2★ sớm cho Lillia, Neeko, Gragas để mở mốc bài hát K/DA sớm.',
      'Giữa trận (4-2): Lên cấp 8 roll Ahri 2★ + Leona 2★ và kẹp 7 K/DA.',
      'Cuối trận: Tìm Akali (K/DA) 5 vàng bổ sung sát thương ám sát tuyến sau địch.'
    ],
    gameplanEn: [
      'Early: Upgrade K/DA star levels early (Lillia, Neeko, Gragas) to unlock K/DA tracks.',
      'Mid (4-2): Fast 8 for Ahri 2★ + Leona 2★.',
      'Late: Add 5-cost K/DA Akali for backline access.'
    ]
  },
  {
    id: 'comp_19_truedamage_192',
    name: 'True Damage Akali & Yasuo (19.2 Buff)',
    nameVi: 'True Damage Yasuo & Akali (Buff 19.2)',
    tier: 'S',
    playstyle: 'Fast 8',
    difficulty: 'Trung bình',
    avgPlace: 4.20,
    top4Rate: 56.3,
    winRate: 16.4,
    pickRate: 0.31,
    units: [
      { championId: 'ekko', row: 0, col: 3, stars: 2, items: ['warmogs_armor', 'gargoyle_stoneplate', 'sunfire_cape'] },
      { championId: 'kennen', row: 0, col: 2, stars: 2, items: ['protectors_vow'] },
      { championId: 'zac', row: 0, col: 4, stars: 2, items: [] },
      { championId: 'qiyana', row: 0, col: 1, stars: 2, items: [] },
      { championId: 'yasuo', row: 0, col: 5, stars: 2, items: ['bloodthirster', 'titans_resolve', 'steraks_gage'], isCarry: true },
      { championId: 'akali_td', row: 1, col: 5, stars: 2, items: ['bloodthirster', 'edge_of_night', 'infinity_edge'], isCarry: true },
      { championId: 'senna', row: 3, col: 1, stars: 2, items: ['last_whisper'] },
      { championId: 'mel', row: 3, col: 6, stars: 2, items: ['spear_of_shojin', 'morellonomicon'] }
    ],
    coreArtifacts: ['art_rapidfire', 'art_zhonyas', 'art_silvermere', 'art_titanic_hydra'],
    coreEmblems: ['emb_swiftstriker', 'emb_juggernaut'],
    coreComponents: ['bf_sword', 'chain_vest', 'negatron_cloak', 'giants_belt'],
    coreAugments: ['aug_portable_forge', 'aug_radiant_relics', 'aug_jeweled_lotus'],
    gameplanVi: [
      'Bản 19.2 buff mạnh B-Side True Damage (ít phạt hơn khi chuỗi thua & không mất thưởng khi chuyển sang thắng).',
      'Giữa trận: Tích Bling ổn định rồi lên cấp 8 roll Yasuo 2★ + Ekko 2★ + Senna.',
      'Cuối trận: Tìm Akali (True Damage) 2★ cầm đồ dứt điểm để dọn sạch bàn cờ bằng sát thương chuẩn.'
    ],
    gameplanEn: [
      'Patch 19.2 buffed True Damage B-Side heavily — safer loss-streaking into big Bling spikes.',
      'Mid: Fast 8 for Yasuo 2★ + Ekko 2★.',
      'Late: Cap with 5-cost True Damage Akali 2★ + Mel.'
    ]
  },
  {
    id: 'comp_19_heartsteel_aphelios',
    name: '7 Heartsteel Aphelios & Yone (19.2 Buff)',
    nameVi: '7 Heartsteel Aphelios & Yone (Buff 19.2)',
    tier: 'A',
    playstyle: 'Fast 8',
    difficulty: 'Trung bình',
    avgPlace: 4.24,
    top4Rate: 55.4,
    winRate: 16.9,
    pickRate: 0.28,
    units: [
      { championId: 'ksante', row: 0, col: 3, stars: 2, items: ['gargoyle_stoneplate', 'warmogs_armor', 'spirit_visage'] },
      { championId: 'sett', row: 0, col: 2, stars: 2, items: ['sunfire_cape'] },
      { championId: 'rakan', row: 0, col: 4, stars: 2, items: ['protectors_vow', 'ionic_spark'] },
      { championId: 'kayn', row: 0, col: 1, stars: 2, items: [] },
      { championId: 'yone', row: 0, col: 5, stars: 2, items: ['bloodthirster', 'titans_resolve', 'edge_of_night'], isCarry: true },
      { championId: 'ezreal', row: 3, col: 1, stars: 2, items: [] },
      { championId: 'alune', row: 3, col: 5, stars: 2, items: ['spear_of_shojin', 'morellonomicon'] },
      { championId: 'aphelios', row: 3, col: 6, stars: 2, items: ['guinsoos_rageblade', 'infinity_edge', 'krakens_fury'], isCarry: true }
    ],
    coreArtifacts: ['art_flickerblade', 'art_fishbones', 'art_rapidfire', 'art_lightshield'],
    coreEmblems: ['emb_heartsteel', 'emb_swiftstriker'],
    coreComponents: ['recurve_bow', 'bf_sword', 'negatron_cloak', 'giants_belt'],
    coreAugments: ['aug_heartsteel_crest', 'aug_hedge_fund', 'aug_portable_forge'],
    gameplanVi: [
      'Bản 19.2 tăng mạnh mốc 7 Heartsteel lên +140% hiệu ứng Bias — rất dễ lật kèo nếu có Ấn Heartsteel!',
      'Đầu trận: Kích 3/5 Heartsteel sớm với Sett, Kayn, Ezreal, K\'Sante để tích phần thưởng.',
      'Cuối trận: Đẩy cấp 8–9 tìm Yone 2★, Aphelios 2★ và Rakan 7 vàng.'
    ],
    gameplanEn: [
      'Patch 19.2 buffed 7 Heartsteel to +140% Bias effect.',
      'Early: Activate 3/5 Heartsteel early for snowballing rewards.',
      'Late: Push 8–9 for Yone 2★, Aphelios 2★, and 7-cost Rakan.'
    ]
  },
  {
    id: 'comp_19_hyperpop_ziggs',
    name: 'Hyperpop Arcanist Ziggs',
    nameVi: 'Hyperpop Ziggs Pháp Sư',
    tier: 'A',
    playstyle: 'Hyper Roll 5',
    difficulty: 'Dễ',
    avgPlace: 4.26,
    top4Rate: 54.8,
    winRate: 14.5,
    pickRate: 0.24,
    units: [
      { championId: 'kobuko', row: 0, col: 3, stars: 3, items: ['warmogs_armor', 'gargoyle_stoneplate', 'spirit_visage'] },
      { championId: 'zac', row: 0, col: 2, stars: 2, items: ['sunfire_cape'] },
      { championId: 'yorick', row: 0, col: 4, stars: 2, items: [] },
      { championId: 'vladimir', row: 1, col: 3, stars: 2, items: ['morellonomicon'] },
      { championId: 'annie', row: 3, col: 1, stars: 2, items: [] },
      { championId: 'syndra', row: 3, col: 2, stars: 2, items: [] },
      { championId: 'lulu', row: 3, col: 5, stars: 3, items: ['void_staff'] },
      { championId: 'ziggs', row: 3, col: 6, stars: 3, items: ['spear_of_shojin', 'jeweled_gauntlet', 'red_buff'], isCarry: true }
    ],
    coreArtifacts: ['art_manazane', 'art_dawncore', 'art_blighting_jewel'],
    coreEmblems: ['emb_arcanist', 'emb_juggernaut'],
    coreComponents: ['tear', 'needlessly_large_rod', 'sparring_gloves', 'giants_belt'],
    coreAugments: ['aug_prismatic_ticket', 'aug_pandoras_bench', 'aug_jeweled_lotus'],
    gameplanVi: [
      'Đầu trận: Không lên cấp ở Stage 2, roll ở cấp 5 để lên Ziggs 3★ + Kobuko 3★.',
      'Giữa trận: Kẹp Lulu cạnh Ziggs để xoay vòng buff Hyperpop Năng lượng & Tốc đánh liên tục.',
      'Cuối trận: Đẩy cấp 8 bổ sung Mel / Vladimir / Zac hoàn thiện mốc Pháp Sư & Dũng Sĩ.'
    ],
    gameplanEn: [
      'Early: Slow-roll at Level 5 for Ziggs 3★ and Kobuko 3★.',
      'Mid: Position Lulu next to Ziggs for nonstop Hyperpop Mana + AS.',
      'Late: Add Vladimir, Mel, and Zac for Arcanist + Juggernaut.'
    ]
  },
  {
    id: 'comp_19_jazz_jinx',
    name: 'Jazz Jinx & Smeech',
    nameVi: 'Jazz Jinx & Smeech',
    tier: 'A',
    playstyle: 'Fast 8',
    difficulty: 'Trung bình',
    avgPlace: 4.29,
    top4Rate: 54.2,
    winRate: 14.9,
    pickRate: 0.22,
    units: [
      { championId: 'thresh', row: 0, col: 3, stars: 2, items: ['gargoyle_stoneplate', 'warmogs_armor', 'spirit_visage'] },
      { championId: 'galio', row: 0, col: 2, stars: 2, items: ['protectors_vow'] },
      { championId: 'swain', row: 0, col: 4, stars: 2, items: ['sunfire_cape'] },
      { championId: 'smeech', row: 0, col: 5, stars: 2, items: ['bloodthirster', 'edge_of_night', 'steraks_gage'], isCarry: true },
      { championId: 'lucian', row: 3, col: 1, stars: 2, items: [] },
      { championId: 'bard', row: 3, col: 2, stars: 2, items: ['morellonomicon'] },
      { championId: 'miss_fortune', row: 3, col: 5, stars: 2, items: ['spear_of_shojin', 'last_whisper'] },
      { championId: 'jinx', row: 3, col: 6, stars: 2, items: ['guinsoos_rageblade', 'infinity_edge', 'red_buff'], isCarry: true }
    ],
    coreArtifacts: ['art_flickerblade', 'art_fishbones', 'art_rapidfire', 'art_titanic_hydra'],
    coreEmblems: ['emb_jazz', 'emb_swiftstriker'],
    coreComponents: ['recurve_bow', 'bf_sword', 'sparring_gloves', 'giants_belt'],
    coreAugments: ['aug_jazz_crest', 'aug_portable_forge', 'aug_radiant_relics'],
    gameplanVi: [
      'Đầu trận: Kích nhiều Tộc/Hệ nhỏ (Jazz + Tốc Kích + Vệ Sĩ/Dũng Sĩ) để tận dụng tối đa nội tại Jazz.',
      'Giữa trận: Lên 8 tìm Jinx 2★ + Thresh 2★ giữ bàn ổn định.',
      'Cuối trận: Kẹp Miss Fortune 5 vàng & Smeech 7 vàng.'
    ],
    gameplanEn: [
      'Early: Splash multiple traits to maximize Jazz teamwide HP & Damage Amp.',
      'Mid: Stabilize on Level 8 with Jinx 2★ + Thresh 2★.',
      'Late: Add 5-cost Miss Fortune and 7-cost Smeech.'
    ]
  },
  {
    id: 'comp_19_rock_vayne',
    name: 'Rock Vayne & Locke',
    nameVi: 'Rock Vayne & Locke',
    tier: 'A',
    playstyle: 'Fast 8',
    difficulty: 'Trung bình',
    avgPlace: 4.31,
    top4Rate: 53.9,
    winRate: 14.2,
    pickRate: 0.19,
    units: [
      { championId: 'yorick', row: 0, col: 3, stars: 2, items: ['gargoyle_stoneplate', 'warmogs_armor'] },
      { championId: 'swain', row: 0, col: 2, stars: 2, items: ['sunfire_cape', 'ionic_spark'] },
      { championId: 'gnar', row: 0, col: 1, stars: 2, items: [] },
      { championId: 'camille', row: 0, col: 4, stars: 2, items: [] },
      { championId: 'locke', row: 0, col: 5, stars: 2, items: ['edge_of_night', 'jeweled_gauntlet', 'rabadons_deathcap'], isCarry: true },
      { championId: 'mordekaiser', row: 1, col: 3, stars: 2, items: ['bloodthirster', 'titans_resolve'] },
      { championId: 'varus', row: 3, col: 1, stars: 2, items: [] },
      { championId: 'vayne', row: 3, col: 6, stars: 2, items: ['guinsoos_rageblade', 'infinity_edge', 'krakens_fury'], isCarry: true }
    ],
    coreArtifacts: ['art_flickerblade', 'art_fishbones', 'art_zhonyas', 'art_rapidfire'],
    coreEmblems: ['emb_rock', 'emb_swiftstriker'],
    coreComponents: ['recurve_bow', 'bf_sword', 'needlessly_large_rod', 'chain_vest'],
    coreAugments: ['aug_portable_forge', 'aug_jeweled_lotus', 'aug_living_forge'],
    gameplanVi: [
      'Đầu trận: Chơi Varus + Gnar + Camille nâng 2★ để tích tổng cấp sao Rock.',
      'Giữa trận: Lên 8 tìm Vayne 2★ (xuyên tank bằng sát thương chuẩn) + Locke 2★.',
      'Cuối trận: Kẹp Mordekaiser 5 vàng + Yorick để kích thêm Pentakill.'
    ],
    gameplanEn: [
      'Early: Upgrade Varus, Gnar, Camille star levels for Rock scaling.',
      'Mid: Roll at 8 for Vayne 2★ + Locke 2★.',
      'Late: Add Mordekaiser + Yorick for Pentakill.'
    ]
  },
  {
    id: 'comp_19_baron_exodia',
    name: 'Prodigy Baron Nashor & Sona (Exodia)',
    nameVi: 'Baron Nashor & Sona 7 Vàng (Exodia)',
    tier: 'S',
    playstyle: 'Fast 9',
    difficulty: 'Khó',
    avgPlace: 3.85,
    top4Rate: 63.5,
    winRate: 24.0,
    pickRate: 0.08,
    units: [
      { championId: 'baron_nashor', row: 0, col: 3, stars: 2, items: ['bloodthirster', 'titans_resolve', 'warmogs_armor'], isCarry: true },
      { championId: 'thresh', row: 0, col: 1, stars: 2, items: ['gargoyle_stoneplate', 'spirit_visage'] },
      { championId: 'yorick', row: 0, col: 5, stars: 2, items: ['protectors_vow'] },
      { championId: 'vladimir', row: 1, col: 2, stars: 2, items: [] },
      { championId: 'malzahar', row: 3, col: 1, stars: 2, items: ['morellonomicon'] },
      { championId: 'mel', row: 3, col: 5, stars: 2, items: ['void_staff', 'jeweled_gauntlet'] },
      { championId: 'sona', row: 3, col: 6, stars: 2, items: ['guinsoos_rageblade', 'spear_of_shojin', 'rabadons_deathcap'], isCarry: true }
    ],
    coreArtifacts: ['art_talisman', 'art_titanic_hydra', 'art_manazane', 'art_dawncore'],
    coreEmblems: ['emb_arcanist', 'emb_jazz'],
    coreComponents: ['bf_sword', 'tear', 'giants_belt', 'recurve_bow'],
    coreAugments: ['aug_hedge_fund', 'aug_living_forge', 'aug_radiant_relics'],
    gameplanVi: [
      'Điều kiện chơi: Có lõi kinh tế mạnh (Quỹ Phòng Hộ) + ra sớm Malzahar Nhạc Sĩ để gom Nhạc Cụ mở khóa Baron Nashor (7 vàng).',
      'Giữa trận: Giữ máu ở cấp 8 bằng khung Mel + Thresh + Yorick, tích vàng đẩy lên cấp 9–10.',
      'Cuối trận: Thả Baron Nashor (chiếm 2 ô) + Sona 7 vàng để áp đảo toàn bộ lobby.'
    ],
    gameplanEn: [
      'Condition: Strong econ augment + early Malzahar to collect Mystical Instruments for 7-cost Baron Nashor.',
      'Mid: Stabilize on Level 8 with Mel + Thresh + Yorick, then push 9–10.',
      'Late: Field 2-slot Baron Nashor + 7-cost Sona to dominate late-game.'
    ]
  }
];

export const BUILTIN_DATASET: LiveDataState = {
  source: 'builtin',
  setNumber: 19,
  setName: 'Mùa 19 — Prismatic Tour (MetaTFT 19.1c / 19.2)',
  patch: '19.2',
  lastUpdated: Date.now(),
  champions: BUILTIN_CHAMPIONS,
  traits: BUILTIN_TRAITS,
  items: BUILTIN_ITEMS,
  augments: BUILTIN_AUGMENTS,
  comps: BUILTIN_COMPS
};
