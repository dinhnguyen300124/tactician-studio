import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Pin, RotateCcw, Save, Star, Trash2 } from 'lucide-react';
import { ChampionAvatar, ItemMiniIcon } from '../components/ChampionAvatar';
import { HexBoard } from '../components/HexBoard';
import { t } from '../i18n/translations';
import type { BoardUnit, Language, TeamComp, TftChampion, TftItem, TftTrait } from '../types/tft';

interface BuilderPageProps {
  champions: TftChampion[];
  items: TftItem[];
  traits: TftTrait[];
  initialComp?: TeamComp | null;
  lang: Language;
  onSaveComp: (comp: TeamComp) => void;
  onPinComp: (comp: TeamComp) => void;
}

export const BuilderPage: React.FC<BuilderPageProps> = ({
  champions,
  items,
  traits,
  initialComp,
  lang,
  onSaveComp,
  onPinComp
}) => {
  const [compName, setCompName] = useState(
    initialComp ? (lang === 'vi' ? initialComp.nameVi : initialComp.name) : ''
  );
  const [playstyle, setPlaystyle] = useState<TeamComp['playstyle']>(initialComp?.playstyle || 'Fast 8');
  const [units, setUnits] = useState<BoardUnit[]>(initialComp?.units || []);
  const [brushChampId, setBrushChampId] = useState<string | null>(champions[0]?.id ?? null);
  const [selectedHex, setSelectedHex] = useState<{ row: number; col: number } | null>(null);
  const [costFilter, setCostFilter] = useState<number>(0);
  const [itemTab, setItemTab] = useState<'craftable' | 'artifact' | 'radiant' | 'emblem'>('craftable');
  const [savedToast, setSavedToast] = useState(false);
  const [copiedToast, setCopiedToast] = useState(false);

  useEffect(() => {
    if (initialComp) {
      setCompName(lang === 'vi' ? initialComp.nameVi : initialComp.name);
      setPlaystyle(initialComp.playstyle);
      setUnits(initialComp.units.map((u) => ({ ...u, items: [...u.items] })));
    }
  }, [initialComp, lang]);

  const champMap = useMemo(() => new Map(champions.map((c) => [c.id, c])), [champions]);
  const traitMap = useMemo(() => new Map(traits.map((tr) => [tr.id, tr])), [traits]);
  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  const selectedUnit = useMemo(() => {
    if (!selectedHex) return null;
    return units.find((u) => u.row === selectedHex.row && u.col === selectedHex.col) || null;
  }, [units, selectedHex]);

  const activeTraits = useMemo(() => {
    const counts = new Map<string, number>();
    const seen = new Set<string>();
    for (const u of units) {
      if (seen.has(u.championId)) continue;
      seen.add(u.championId);
      const ch = champMap.get(u.championId);
      if (!ch) continue;
      for (const tid of ch.traits) {
        counts.set(tid, (counts.get(tid) || 0) + 1);
      }
      // Also count equipped emblems
      for (const itemId of u.items) {
        const it = itemMap.get(itemId);
        if (it?.category === 'emblem' && it.synergyTags?.[0]) {
          const tId = it.synergyTags[0];
          counts.set(tId, (counts.get(tId) || 0) + 1);
        }
      }
    }
    return [...counts.entries()]
      .map(([id, count]) => {
        const tr = traitMap.get(id);
        const bps = tr?.breakpoints || [2, 4, 6];
        const tierIdx = bps.reduce((acc, bp, idx) => (count >= bp ? idx + 1 : acc), 0);
        return { id, count, trait: tr, breakpoints: bps, tierIdx };
      })
      .sort((a, b) => b.tierIdx - a.tierIdx || b.count - a.count);
  }, [units, champMap, traitMap, itemMap]);

  const handleHexClick = (row: number, col: number, existing?: BoardUnit) => {
    if (existing) {
      setSelectedHex({ row, col });
      return;
    }
    if (!brushChampId) return;
    if (units.length >= 10) return;
    const newUnit: BoardUnit = {
      championId: brushChampId,
      row,
      col,
      stars: 2,
      items: []
    };
    setUnits((prev) => [...prev, newUnit]);
    setSelectedHex({ row, col });
  };

  const handleHexRightClick = (row: number, col: number) => {
    setUnits((prev) => prev.filter((u) => !(u.row === row && u.col === col)));
    if (selectedHex?.row === row && selectedHex?.col === col) {
      setSelectedHex(null);
    }
  };

  const updateSelectedUnit = (updater: (u: BoardUnit) => BoardUnit) => {
    if (!selectedHex) return;
    setUnits((prev) =>
      prev.map((u) =>
        u.row === selectedHex.row && u.col === selectedHex.col ? updater(u) : u
      )
    );
  };

  const buildCompObject = (): TeamComp => {
    const fallbackName = lang === 'vi' ? `Đội hình tùy chỉnh (${units.length} tướng)` : `Custom Comp (${units.length} units)`;
    const title = compName.trim() || fallbackName;
    return {
      id: initialComp?.isCustom ? initialComp.id : `custom_${Date.now()}`,
      name: title,
      nameVi: title,
      tier: 'A',
      playstyle,
      difficulty: 'Trung bình',
      avgPlace: 4.0,
      top4Rate: 55,
      winRate: 15,
      pickRate: 1,
      units,
      coreArtifacts: units.flatMap((u) => u.items).filter((id) => itemMap.get(id)?.category === 'artifact'),
      coreEmblems: units.flatMap((u) => u.items).filter((id) => itemMap.get(id)?.category === 'emblem'),
      coreComponents: ['bf_sword', 'recurve_bow', 'giants_belt'],
      coreAugments: [],
      gameplanVi: ['Đội hình tự tạo trong Trình tạo Tactician Studio.'],
      gameplanEn: ['Custom composition created in Tactician Studio Builder.'],
      isCustom: true,
      createdAt: Date.now()
    };
  };

  const handleSave = () => {
    if (units.length === 0) return;
    onSaveComp(buildCompObject());
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  const handlePin = () => {
    if (units.length === 0) return;
    onPinComp(buildCompObject());
  };

  const handleCopyCode = async () => {
    try {
      const payload = btoa(unescape(encodeURIComponent(JSON.stringify(buildCompObject()))));
      await navigator.clipboard.writeText(payload);
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const rosterFiltered = useMemo(
    () => champions.filter((c) => costFilter === 0 || c.cost === costFilter),
    [champions, costFilter]
  );

  const itemsFiltered = useMemo(
    () => items.filter((i) => i.category === itemTab),
    [items, itemTab]
  );

  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <div className="bg-panel border border-borderSubtle rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-1 min-w-[260px]">
          <input
            value={compName}
            onChange={(e) => setCompName(e.target.value)}
            placeholder={lang === 'vi' ? 'Đặt tên đội hình của bạn...' : 'Name your composition...'}
            className="flex-1 bg-canvas border border-borderSubtle rounded-lg px-3 py-1.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
          />
          <select
            value={playstyle}
            onChange={(e) => setPlaystyle(e.target.value as TeamComp['playstyle'])}
            className="bg-canvas border border-borderSubtle rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
          >
            {(['Fast 8', 'Fast 9', 'Slow Roll 6', 'Slow Roll 7', 'Hyper Roll 5', 'Flex'] as const).map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setUnits([]);
              setSelectedHex(null);
            }}
            className="px-3 py-1.5 rounded-lg bg-card hover:bg-cardHover border border-borderSubtle text-xs text-slate-300 flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t(lang, 'clearBoard')}
          </button>
          <button
            onClick={handleCopyCode}
            disabled={units.length === 0}
            className="px-3 py-1.5 rounded-lg bg-card hover:bg-cardHover border border-borderSubtle text-xs text-slate-200 flex items-center gap-1.5 disabled:opacity-40"
          >
            {copiedToast ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {t(lang, 'exportJson')}
          </button>
          <button
            onClick={handlePin}
            disabled={units.length === 0}
            className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/40 text-xs font-bold flex items-center gap-1.5 disabled:opacity-40 transition-all"
          >
            <Pin className="w-3.5 h-3.5" />
            {t(lang, 'pinToOverlay')}
          </button>
          <button
            onClick={handleSave}
            disabled={units.length === 0}
            className="px-3.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-40 transition-all"
          >
            {savedToast ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            {savedToast ? (lang === 'vi' ? 'Đã lưu!' : 'Saved!') : t(lang, 'saveComp')}
          </button>
        </div>
      </div>

      {/* Main Board + Active Traits + Selected Unit Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Active Traits Sidebar */}
        <div className="lg:col-span-3 bg-panel border border-borderSubtle rounded-xl p-3.5 space-y-2 max-h-[380px] overflow-y-auto">
          <div className="flex items-center justify-between text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
            <span>{t(lang, 'activeTraits')}</span>
            <span className="text-rose-400">{units.length}/10</span>
          </div>
          {activeTraits.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              {lang === 'vi' ? 'Đặt tướng lên bàn cờ để xem mốc Tộc / Hệ.' : 'Place champions on the board to see active traits.'}
            </p>
          ) : (
            activeTraits.map((tr) => {
              const tierColors = [
                'border-slate-700 bg-canvas text-slate-400',
                'border-amber-700/60 bg-amber-950/30 text-amber-300',
                'border-slate-300/50 bg-slate-700/30 text-slate-100',
                'border-amber-400 bg-amber-500/20 text-amber-200',
                'border-fuchsia-400 bg-fuchsia-500/20 text-fuchsia-200'
              ];
              const cls = tierColors[Math.min(tr.tierIdx, tierColors.length - 1)];
              return (
                <div
                  key={tr.id}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-xs ${cls}`}
                >
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded bg-black/40 flex items-center justify-center font-extrabold">
                      {tr.count}
                    </span>
                    <span className="font-semibold">
                      {lang === 'vi' ? tr.trait?.nameVi || tr.id : tr.trait?.name || tr.id}
                    </span>
                  </div>
                  <span className="text-[10px] opacity-80">{tr.breakpoints.join(' / ')}</span>
                </div>
              );
            })
          )}
        </div>

        {/* Interactive Hex Board */}
        <div className="lg:col-span-6 bg-panel border border-borderSubtle rounded-xl p-4 flex flex-col items-center justify-center overflow-x-auto">
          <HexBoard
            units={units}
            champions={champions}
            items={items}
            interactive
            selectedHex={selectedHex}
            onHexClick={handleHexClick}
            onHexRightClick={handleHexRightClick}
          />
          <p className="text-[11px] text-slate-500 mt-3 text-center">{t(lang, 'clickHexHint')}</p>
        </div>

        {/* Selected Unit Inspector (Stars & Items) */}
        <div className="lg:col-span-3 bg-panel border border-borderSubtle rounded-xl p-3.5 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
            {lang === 'vi' ? 'Chỉnh sửa tướng đang chọn' : 'Selected Unit Editor'}
          </div>
          {selectedUnit && champMap.get(selectedUnit.championId) ? (
            <>
              <div className="flex items-center justify-between bg-canvas rounded-lg p-2.5 border border-borderSubtle">
                <div className="flex items-center gap-2.5">
                  <ChampionAvatar
                    champion={champMap.get(selectedUnit.championId)!}
                    size="sm"
                    stars={selectedUnit.stars}
                  />
                  <div>
                    <div className="font-bold text-sm text-white">
                      {champMap.get(selectedUnit.championId)!.name}
                    </div>
                    <div className="flex items-center gap-1 mt-1">
                      {([1, 2, 3] as const).map((s) => (
                        <button
                          key={s}
                          onClick={() => updateSelectedUnit((u) => ({ ...u, stars: s }))}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold flex items-center gap-0.5 ${
                            selectedUnit.stars === s
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-card text-slate-400 hover:text-white'
                          }`}
                        >
                          <Star className="w-2.5 h-2.5" />
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => handleHexRightClick(selectedUnit.row, selectedUnit.col)}
                  className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500 text-red-400 hover:text-white transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div>
                <div className="text-[11px] text-slate-400 mb-1.5">
                  {lang === 'vi' ? 'Trang bị đang cầm (tối đa 3):' : 'Equipped Items (max 3):'}
                </div>
                <div className="flex items-center gap-2">
                  {[0, 1, 2].map((slot) => {
                    const itId = selectedUnit.items[slot];
                    const it = itId ? itemMap.get(itId) : null;
                    return (
                      <div
                        key={slot}
                        onClick={() => {
                          if (!it) return;
                          updateSelectedUnit((u) => ({
                            ...u,
                            items: u.items.filter((_, idx) => idx !== slot)
                          }));
                        }}
                        title={it ? (lang === 'vi' ? 'Bấm để tháo' : 'Click to remove') : ''}
                        className="w-10 h-10 rounded-lg border border-dashed border-slate-600 bg-canvas flex items-center justify-center cursor-pointer hover:border-rose-400"
                      >
                        {it ? <ItemMiniIcon item={it} size="md" /> : <span className="text-slate-600 text-xs">+</span>}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1 mb-2">
                  {(['craftable', 'artifact', 'radiant', 'emblem'] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setItemTab(tab)}
                      className={`px-2 py-1 rounded text-[10px] font-semibold ${
                        itemTab === tab ? 'bg-rose-500 text-white' : 'bg-card text-slate-400'
                      }`}
                    >
                      {tab === 'craftable'
                        ? 'Thường'
                        : tab === 'artifact'
                        ? 'Tạo Tác'
                        : tab === 'radiant'
                        ? 'Ánh Sáng'
                        : 'Ấn'}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-5 gap-1.5 max-h-[155px] overflow-y-auto pr-1">
                  {itemsFiltered.map((it) => (
                    <button
                      key={it.id}
                      onClick={() => {
                        if (selectedUnit.items.length >= 3) return;
                        updateSelectedUnit((u) => ({ ...u, items: [...u.items, it.id] }));
                      }}
                      className="p-1 rounded bg-canvas hover:bg-cardHover border border-borderSubtle flex items-center justify-center"
                    >
                      <ItemMiniIcon item={it} size="sm" />
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-500 py-8 text-center">
              {lang === 'vi'
                ? 'Bấm vào một tướng đã đặt trên bàn cờ để đổi sao hoặc lắp trang bị.'
                : 'Click a placed unit on the board to edit stars and items.'}
            </p>
          )}
        </div>
      </div>

      {/* Bottom Champion Picker Palette */}
      <div className="bg-panel border border-borderSubtle rounded-xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="text-xs font-bold text-slate-300">
            {lang === 'vi' ? 'Chọn tướng để đặt lên bàn cờ:' : 'Pick a champion to place on board:'}
          </span>
          <div className="flex items-center gap-1">
            {[0, 1, 2, 3, 4, 5, 7].map((c) => (
              <button
                key={c}
                onClick={() => setCostFilter(c)}
                className={`px-2.5 py-1 rounded text-xs font-bold ${
                  costFilter === c ? 'bg-rose-500 text-white' : 'bg-card text-slate-300 border border-borderSubtle'
                }`}
              >
                {c === 0 ? (lang === 'vi' ? 'Tất cả' : 'All') : `${c}🟡`}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {rosterFiltered.map((ch) => (
            <ChampionAvatar
              key={ch.id}
              champion={ch}
              size="sm"
              showName
              selected={brushChampId === ch.id}
              onClick={() => setBrushChampId(ch.id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
