import React from 'react';
import { COST_COLORS } from '../data/tftRules';
import type { BoardUnit, TftChampion, TftItem } from '../types/tft';
import { ItemMiniIcon } from './ChampionAvatar';

interface HexBoardProps {
  units: BoardUnit[];
  champions: TftChampion[];
  items: TftItem[];
  compact?: boolean;
  mirrored?: boolean;
  interactive?: boolean;
  selectedHex?: { row: number; col: number } | null;
  onHexClick?: (row: number, col: number, existing?: BoardUnit) => void;
  onHexRightClick?: (row: number, col: number, existing?: BoardUnit) => void;
}

export const HexBoard: React.FC<HexBoardProps> = ({
  units,
  champions,
  items,
  compact = false,
  mirrored = false,
  interactive = false,
  selectedHex,
  onHexClick,
  onHexRightClick
}) => {
  const champMap = new Map(champions.map((c) => [c.id, c]));
  const itemMap = new Map(items.map((i) => [i.id, i]));
  const displayUnits = mirrored
    ? units.map((u) => ({ ...u, col: Math.max(0, Math.min(6, 6 - u.col)) }))
    : units;
  const unitAt = (row: number, col: number) => displayUnits.find((u) => u.row === row && u.col === col);

  const hexW = compact ? 'w-10 h-11' : 'w-16 h-[72px]';
  const offsetClass = compact ? 'ml-5' : 'ml-8';
  const rowMargin = compact ? '-mt-2' : '-mt-3';

  return (
    <div className="inline-flex flex-col select-none py-1">
      {[0, 1, 2, 3].map((row) => (
        <div
          key={row}
          className={`flex items-center gap-1 ${row % 2 === 1 ? offsetClass : ''} ${row > 0 ? rowMargin : ''}`}
        >
          {[0, 1, 2, 3, 4, 5, 6].map((col) => {
            const unit = unitAt(row, col);
            const champ = unit ? champMap.get(unit.championId) : undefined;
            const unitItems = unit
              ? unit.items.map((id) => itemMap.get(id)).filter((x): x is TftItem => Boolean(x))
              : [];
            const isSelected = selectedHex?.row === row && selectedHex?.col === col;
            const costStyle = champ ? COST_COLORS[champ.cost] : null;

            return (
              <div
                key={`${row}-${col}`}
                onClick={() => interactive && onHexClick?.(row, col, unit)}
                onContextMenu={(e) => {
                  if (!interactive) return;
                  e.preventDefault();
                  onHexRightClick?.(row, col, unit);
                }}
                title={champ ? `${champ.name} (${unit?.stars || 1}★)` : `Row ${row + 1}, Col ${col + 1}`}
                className={`relative ${hexW} flex items-center justify-center ${
                  interactive ? 'cursor-pointer group' : ''
                }`}
              >
                {/* Outer border hex */}
                <div
                  className={`hex-cell w-full h-full p-[2px] transition-all ${
                    isSelected
                      ? 'bg-rose-500 scale-105'
                      : champ
                      ? champ.cost === 7
                        ? 'bg-gradient-to-tr from-rose-500 via-amber-400 to-fuchsia-500'
                        : champ.cost === 5
                        ? 'bg-amber-400'
                        : champ.cost === 4
                        ? 'bg-fuchsia-500'
                        : champ.cost === 3
                        ? 'bg-sky-500'
                        : champ.cost === 2
                        ? 'bg-emerald-500'
                        : 'bg-slate-400'
                      : interactive
                      ? 'bg-slate-700/70 group-hover:bg-rose-500/60'
                      : 'bg-slate-800/80'
                  }`}
                >
                  <div
                    className={`hex-cell w-full h-full flex flex-col items-center justify-center relative overflow-hidden ${
                      champ && costStyle
                        ? `bg-gradient-to-b ${costStyle.bg}`
                        : 'bg-[#11141e]'
                    }`}
                  >
                    {champ ? (
                      <>
                        {champ.icon ? (
                          <img
                            src={champ.icon}
                            alt={champ.name}
                            className="w-full h-full object-cover opacity-90"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).style.display = 'none';
                            }}
                          />
                        ) : null}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col items-center justify-end pb-1.5 px-0.5">
                          <span
                            className={`font-bold text-white leading-tight truncate max-w-full drop-shadow ${
                              compact ? 'text-[8px]' : 'text-[10px]'
                            }`}
                          >
                            {champ.name}
                          </span>
                        </div>
                      </>
                    ) : null}
                  </div>
                </div>

                {/* Stars badge */}
                {unit && unit.stars >= 2 && (
                  <div
                    className={`absolute -top-1 left-1/2 -translate-x-1/2 z-20 font-bold leading-none drop-shadow ${
                      compact ? 'text-[8px]' : 'text-[11px]'
                    } ${unit.stars === 3 ? 'text-amber-300' : 'text-sky-200'}`}
                  >
                    {'★'.repeat(unit.stars)}
                  </div>
                )}

                {/* Items strip */}
                {!compact && unitItems.length > 0 && (
                  <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 z-20 flex items-center gap-0.5">
                    {unitItems.slice(0, 3).map((it, idx) => (
                      <ItemMiniIcon key={`${it.id}-${idx}`} item={it} size="xs" />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
};
