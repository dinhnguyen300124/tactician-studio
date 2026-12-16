import React, { useState } from 'react';
import { COST_COLORS } from '../data/tftRules';
import type { TftChampion, TftItem } from '../types/tft';

interface ChampionAvatarProps {
  champion: TftChampion;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  stars?: 1 | 2 | 3;
  items?: TftItem[];
  isCarry?: boolean;
  showName?: boolean;
  onClick?: () => void;
  selected?: boolean;
}

const SIZE_MAP = {
  xs: 'w-8 h-8 text-[10px]',
  sm: 'w-11 h-11 text-xs',
  md: 'w-14 h-14 text-sm',
  lg: 'w-16 h-16 text-base'
};

export const ChampionAvatar: React.FC<ChampionAvatarProps> = ({
  champion,
  size = 'md',
  stars,
  items,
  isCarry,
  showName = false,
  onClick,
  selected
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const style = COST_COLORS[champion.cost];
  const initials = champion.name
    .split(/[\s'.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  return (
    <div
      onClick={onClick}
      className={`inline-flex flex-col items-center select-none ${onClick ? 'cursor-pointer group' : ''}`}
    >
      <div className="relative">
        {stars && stars >= 2 && (
          <div
            className={`absolute -top-2 left-1/2 -translate-x-1/2 z-10 flex items-center text-[10px] leading-none font-bold drop-shadow ${
              stars === 3 ? 'text-amber-300' : 'text-sky-200'
            }`}
          >
            {'★'.repeat(stars)}
          </div>
        )}
        <div
          className={`relative rounded-lg border-2 ${style.border} bg-gradient-to-br ${style.bg} ${
            SIZE_MAP[size]
          } flex items-center justify-center overflow-hidden font-bold tracking-tight transition-transform ${
            onClick ? 'group-hover:scale-105' : ''
          } ${selected ? 'ring-2 ring-rose-400 ring-offset-2 ring-offset-canvas' : ''} ${
            isCarry ? 'shadow-md shadow-amber-500/35' : ''
          }`}
        >
          {champion.icon && !imgFailed ? (
            <img
              src={champion.icon}
              alt={champion.name}
              className="w-full h-full object-cover"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <span className={`${style.text} font-extrabold`}>{initials}</span>
          )}
          <span
            className={`absolute bottom-0 right-0 px-1 text-[9px] font-bold leading-tight text-white ${style.badge} rounded-tl`}
          >
            {champion.cost}
          </span>
        </div>

        {items && items.length > 0 && (
          <div className="flex items-center justify-center gap-0.5 -mt-1.5 relative z-10">
            {items.slice(0, 3).map((it, i) => (
              <ItemMiniIcon key={`${it.id}-${i}`} item={it} />
            ))}
          </div>
        )}
      </div>

      {showName && (
        <span className="mt-1 text-[11px] text-slate-300 truncate max-w-[68px] text-center">
          {champion.name}
        </span>
      )}
    </div>
  );
};

export const ItemMiniIcon: React.FC<{ item: TftItem; size?: 'xs' | 'sm' | 'md' }> = ({
  item,
  size = 'xs'
}) => {
  const [failed, setFailed] = useState(false);
  const dim = size === 'xs' ? 'w-4 h-4 text-[7px]' : size === 'sm' ? 'w-6 h-6 text-[9px]' : 'w-9 h-9 text-xs';
  const catStyle =
    item.category === 'artifact'
      ? 'border-amber-400 bg-amber-950/90 text-amber-200'
      : item.category === 'radiant'
      ? 'border-cyan-300 bg-cyan-950/90 text-cyan-200'
      : item.category === 'emblem'
      ? 'border-fuchsia-400 bg-fuchsia-950/90 text-fuchsia-200'
      : item.category === 'component'
      ? 'border-slate-500 bg-slate-800 text-slate-200'
      : 'border-indigo-400/70 bg-indigo-950/90 text-indigo-100';

  const short = item.name
    .replace(/[^A-Za-z0-9 ]/g, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  return (
    <div
      title={`${item.nameVi} (${item.name})`}
      className={`${dim} rounded border ${catStyle} flex items-center justify-center font-bold overflow-hidden shrink-0`}
    >
      {item.icon && !failed ? (
        <img
          src={item.icon}
          alt={item.name}
          className="w-full h-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <span>{short || 'IT'}</span>
      )}
    </div>
  );
};
