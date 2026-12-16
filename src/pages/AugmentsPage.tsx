import React, { useMemo, useState } from 'react';
import { Search, Sparkles } from 'lucide-react';
import { TIER_STYLES } from '../data/tftRules';
import { t } from '../i18n/translations';
import type { Language, TftAugment } from '../types/tft';

interface AugmentsPageProps {
  augments: TftAugment[];
  lang: Language;
  onSendAugmentToMatcher: (augmentId: string) => void;
}

const RARITY_BADGE: Record<TftAugment['rarity'], { labelVi: string; labelEn: string; cls: string }> = {
  silver: {
    labelVi: 'Bạc',
    labelEn: 'Silver',
    cls: 'bg-slate-500/20 text-slate-200 border-slate-400/40'
  },
  gold: {
    labelVi: 'Vàng',
    labelEn: 'Gold',
    cls: 'bg-amber-500/20 text-amber-300 border-amber-400/40'
  },
  prismatic: {
    labelVi: 'Kim Cương',
    labelEn: 'Prismatic',
    cls: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/40'
  }
};

export const AugmentsPage: React.FC<AugmentsPageProps> = ({
  augments,
  lang,
  onSendAugmentToMatcher
}) => {
  const [search, setSearch] = useState('');
  const [rarity, setRarity] = useState<'all' | TftAugment['rarity']>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return augments
      .filter((a) => {
        if (rarity !== 'all' && a.rarity !== rarity) return false;
        if (!q) return true;
        return (
          a.name.toLowerCase().includes(q) ||
          a.nameVi.toLowerCase().includes(q) ||
          a.descriptionVi.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.avgPlace - b.avgPlace);
  }, [augments, search, rarity]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-panel border border-borderSubtle rounded-xl p-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={lang === 'vi' ? 'Tìm Lõi Nâng Cấp (Augment)...' : 'Search Augments...'}
            className="w-full bg-canvas border border-borderSubtle rounded-lg pl-9 pr-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {(['all', 'prismatic', 'gold', 'silver'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRarity(r)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                rarity === r
                  ? 'bg-rose-500 text-white'
                  : 'bg-card border border-borderSubtle text-slate-300 hover:bg-cardHover'
              }`}
            >
              {r === 'all'
                ? lang === 'vi'
                  ? 'Tất cả'
                  : 'All'
                : lang === 'vi'
                ? RARITY_BADGE[r].labelVi
                : RARITY_BADGE[r].labelEn}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filtered.map((aug) => {
          const rStyle = RARITY_BADGE[aug.rarity];
          return (
            <div
              key={aug.id}
              className="bg-panel border border-borderSubtle hover:border-slate-600 rounded-xl p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {aug.icon && (
                      <img
                        src={aug.icon}
                        alt={aug.nameVi}
                        className="w-8 h-8 rounded-lg border border-borderSubtle bg-canvas shrink-0 object-cover"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    )}
                    <span className={`px-1.5 py-0.5 rounded text-[11px] font-black shrink-0 ${TIER_STYLES[aug.tier]}`}>
                      {aug.tier}
                    </span>
                    <h4 className="font-bold text-slate-100 text-sm truncate">
                      {lang === 'vi' ? aug.nameVi : aug.name}
                    </h4>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {aug.rounds && aug.rounds.length > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-canvas border border-borderSubtle text-[10px] text-slate-400">
                        {aug.rounds.join(', ')}
                      </span>
                    )}
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${rStyle.cls}`}>
                      {lang === 'vi' ? rStyle.labelVi : rStyle.labelEn}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                  {lang === 'vi' ? aug.descriptionVi : aug.description}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2.5 border-t border-borderSubtle/70 text-xs">
                <div className="flex items-center gap-4">
                  <span>
                    <span className="text-slate-500 mr-1">{t(lang, 'avgPlace')}:</span>
                    <strong className="text-amber-300">{aug.avgPlace.toFixed(2)}</strong>
                  </span>
                  <span>
                    <span className="text-slate-500 mr-1">Top 4:</span>
                    <strong className="text-emerald-400">{aug.top4Rate.toFixed(1)}%</strong>
                  </span>
                  <span>
                    <span className="text-slate-500 mr-1">Win:</span>
                    <strong className="text-rose-400">{aug.winRate.toFixed(1)}%</strong>
                  </span>
                </div>

                <button
                  onClick={() => onSendAugmentToMatcher(aug.id)}
                  className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500 text-rose-300 hover:text-white border border-rose-500/30 text-[11px] font-semibold flex items-center gap-1 transition-all"
                >
                  <Sparkles className="w-3 h-3" />
                  {t(lang, 'sendToMatcher')}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
