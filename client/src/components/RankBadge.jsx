import { useState, useEffect } from 'react';
import { Star, Shield } from 'lucide-react';

const RANK_ICONS = {
  Elite: '/assets/01_elite.png',
  Master: '/assets/02_master.png',
  Grandmaster: '/assets/03_grandmaster.png',
  Epic: '/assets/04_epic.png',
  Legend: '/assets/05_legend.png',
  Mythic: '/assets/06_mythic.png',
  'Mythical Honor': '/assets/07_mythical_honor.png',
  'Mythical Glory': '/assets/08_mythical_glory.png',
  'Mythical Immortal': '/assets/09_mythical_immortal.png',
};

const STAR_ICONS = {
  gold: '/assets/13_star_gold.png',
  immortal: '/assets/14_star_mythic_pink.png',
};

const CATEGORY_STYLES = {
  Warrior: {
    border: 'border-amber-800/70',
    text: 'text-amber-300',
    star: 'text-amber-400',
  },
  Elite: {
    border: 'border-slate-500/60',
    text: 'text-slate-200',
    star: 'text-slate-300',
  },
  Master: {
    border: 'border-yellow-700/70',
    text: 'text-yellow-300',
    star: 'text-yellow-400',
  },
  Grandmaster: {
    border: 'border-cyan-700/70',
    text: 'text-cyan-300',
    star: 'text-cyan-400',
  },
  Epic: {
    border: 'border-emerald-600/70',
    text: 'text-emerald-300',
    star: 'text-emerald-400',
  },
  Legend: {
    border: 'border-amber-500/60',
    text: 'text-amber-200',
    star: 'text-amber-400',
  },
  Mythic: {
    border: 'border-violet-500/60',
    text: 'text-violet-200',
    star: 'text-amber-400',
  },
  'Mythical Honor': {
    border: 'border-sky-400/60',
    text: 'text-sky-200',
    star: 'text-amber-400',
  },
  'Mythical Glory': {
    border: 'border-rose-500/60',
    text: 'text-rose-200',
    star: 'text-amber-400',
  },
  'Mythical Immortal': {
    border: 'border-amber-400/70',
    text: 'text-amber-200',
    star: 'text-amber-300',
  },
  Unknown: {
    border: 'border-slate-700/70',
    text: 'text-slate-400',
    star: 'text-slate-500',
  },
};

const ALIGN_JUSTIFY = {
  between: 'justify-between',
  center: 'justify-center',
  left: 'justify-start',
  right: 'justify-end',
};

function hexToRgba(hex, alpha = 1) {
  if (!hex || typeof hex !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(hex)) {
    return `rgba(13, 17, 23, ${alpha})`;
  }
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function getBadgeBackgroundStyle({ showCard, theme, bgColor, bgColorSecondary }) {
  if (!showCard) {
    return { background: 'transparent' };
  }
  const primary = bgColor || '#0d1117';
  const secondary = bgColorSecondary || '#1e1b4b';

  if (theme === 'gradient') {
    return {
      backgroundImage: `linear-gradient(135deg, ${primary} 0%, ${secondary} 100%)`,
    };
  }
  if (theme === 'solid') {
    return {
      backgroundColor: primary,
    };
  }
  if (theme === 'transparent') {
    return {
      backgroundColor: hexToRgba(primary, 0.62),
    };
  }
  if (theme === 'midnight') {
    return {
      backgroundColor: hexToRgba(primary, 0.94),
    };
  }
  return {
    backgroundColor: hexToRgba(primary, 0.92),
  };
}

export function RankBadge({
  label,
  rank,
  emphasized = false,
  isOverlay = false,
  scale = 2,
  align = 'between',
  gap = 22,
  padding = 34,
  showCard = true,
  theme = 'gradient',
  bgColor = '#051b16',
  bgColorSecondary = '#064e3b',
  borderColor = 'none',
  customTextConfig = null,
}) {
  const category = rank?.category || 'Unknown';
  const style = CATEGORY_STYLES[category] || CATEGORY_STYLES.Unknown;
  const tierText = rank?.tier || 'Unknown Rank';
  const hasStars = rank && !rank.isUnknown && rank.stars !== null && rank.stars !== undefined;

  const rankIconSrc = RANK_ICONS[category] || null;
  const starIconSrc = category === 'Mythical Immortal' ? STAR_ICONS.immortal : STAR_ICONS.gold;

  const [rankIconFailed, setRankIconFailed] = useState(false);
  const [starIconFailed, setStarIconFailed] = useState(false);

  useEffect(() => {
    setRankIconFailed(false);
  }, [rankIconSrc]);

  useEffect(() => {
    setStarIconFailed(false);
  }, [starIconSrc]);

  const justifyClass = ALIGN_JUSTIFY[align] || ALIGN_JUSTIFY.between;
  const bgStyle = getBadgeBackgroundStyle({ showCard, theme, bgColor, bgColorSecondary });

  const isCustomBorder =
    showCard && typeof borderColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(borderColor);
  const isNoBorder = !showCard || borderColor === 'none';
  const borderClass = isNoBorder ? 'border-0' : isCustomBorder ? 'border-2' : `border-2 ${style.border}`;
  const borderInlineStyle = isCustomBorder ? { borderColor } : undefined;

  const hasCustomText = Boolean(customTextConfig && customTextConfig.text);
  const isCustomTextTop = hasCustomText && String(customTextConfig.position || 'top-center').startsWith('top-');
  const customTextAlignClass = hasCustomText
    ? String(customTextConfig.position || 'top-center').endsWith('-left')
      ? 'text-left'
      : String(customTextConfig.position || 'top-center').endsWith('-right')
        ? 'text-right'
        : 'text-center'
    : 'text-center';

  const renderCustomText = (isTop) => {
    if (!hasCustomText) {
      return null;
    }
    const fontSizePx = isOverlay
      ? Math.max(12, Math.min(96, Number(customTextConfig.size) || 28))
      : Math.max(11, Math.round((Number(customTextConfig.size) || 28) * 0.5));

    const marginStyle = isTop
      ? { marginBottom: `${Math.round(6 * scale)}px` }
      : { marginTop: `${Math.round(8 * scale)}px` };

    return (
      <div
        className={`w-full shrink-0 font-bold leading-tight tracking-wide truncate ${customTextAlignClass}`}
        style={{
          fontFamily: `'${customTextConfig.font || 'Rajdhani'}', sans-serif`,
          color: customTextConfig.color || '#f8fafc',
          fontSize: `${fontSizePx}px`,
          ...marginStyle,
        }}
      >
        {customTextConfig.text}
      </div>
    );
  };

  if (isOverlay) {
    const emblemSize = Math.round(136 * scale);
    const labelSize = Math.round(16 * scale);
    const tierSize = Math.round((emphasized ? 44 : 38) * scale);
    const starIconSize = Math.round(38 * scale);
    const starTextSize = Math.round(38 * scale);
    const isSpread = align === 'between';

    return (
      <div
        className={`rounded-[24px] flex items-center min-w-0 h-full w-full ${justifyClass} ${
          showCard
            ? `${borderClass} ${theme === 'transparent' ? 'backdrop-blur-sm' : ''} shadow-xl shadow-black/40`
            : 'border-0 bg-transparent drop-shadow-[0_3px_12px_rgba(0,0,0,0.9)]'
        }`}
        style={{
          ...bgStyle,
          ...borderInlineStyle,
          padding: showCard
            ? `${padding}px ${Math.round(padding * 1.2)}px`
            : `${Math.round(padding * 0.4)}px`,
          gap: `${Math.round(gap * 1.1)}px`,
        }}
      >
        <div
          className={`flex items-center min-w-0 ${isSpread ? 'flex-1' : ''}`}
          style={{ gap: `${gap}px` }}
        >
          {rankIconSrc && !rankIconFailed ? (
            <img
              src={rankIconSrc}
              alt={category}
              onError={() => setRankIconFailed(true)}
              style={{ width: `${emblemSize}px`, height: `${emblemSize}px` }}
              className="shrink-0 object-contain drop-shadow-lg"
            />
          ) : (
            <div
              style={{ width: `${emblemSize}px`, height: `${emblemSize}px` }}
              className="shrink-0 rounded-2xl bg-slate-900/70 border border-slate-800/80 flex items-center justify-center"
            >
              <Shield
                style={{
                  width: `${Math.round(emblemSize * 0.5)}px`,
                  height: `${Math.round(emblemSize * 0.5)}px`,
                }}
                className="text-slate-400"
              />
            </div>
          )}

          <div className={`min-w-0 flex flex-col justify-center ${isSpread ? 'flex-1' : ''}`}>
            {isCustomTextTop && renderCustomText(true)}

            <div
              className="uppercase tracking-widest text-slate-400 leading-none font-medium"
              style={{
                fontSize: `${labelSize}px`,
                marginBottom: `${Math.round(6 * scale)}px`,
              }}
            >
              {label}
            </div>
            <div
              className={`font-display font-bold truncate leading-none ${style.text}`}
              style={{ fontSize: `${tierSize}px` }}
            >
              {tierText}
            </div>

            {!isCustomTextTop && renderCustomText(false)}
          </div>
        </div>

        {hasStars && (
          <div
            className={`shrink-0 flex items-center rounded-2xl ${
              showCard
                ? 'bg-slate-950/70 border border-slate-700/80'
                : 'bg-transparent border-0 drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]'
            }`}
            style={{
              gap: `${Math.round(10 * scale)}px`,
              padding: showCard
                ? `${Math.round(10 * scale)}px ${Math.round(18 * scale)}px`
                : `0px ${Math.round(6 * scale)}px`,
            }}
          >
            {!starIconFailed ? (
              <img
                src={starIconSrc}
                alt="Star"
                onError={() => setStarIconFailed(true)}
                style={{ width: `${starIconSize}px`, height: `${starIconSize}px` }}
                className="object-contain"
              />
            ) : (
              <Star
                style={{ width: `${starIconSize}px`, height: `${starIconSize}px` }}
                className={`fill-current ${style.star}`}
              />
            )}
            <span
              className="font-display font-bold text-slate-100 leading-none"
              style={{ fontSize: `${starTextSize}px` }}
            >
              {rank.stars}
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`rounded-lg px-2.5 py-1.5 flex items-center gap-2 min-w-0 ${justifyClass} ${
        isNoBorder ? 'border-0' : isCustomBorder ? 'border' : `border ${style.border}`
      }`}
      style={{ ...bgStyle, ...borderInlineStyle }}
    >
      <div className="flex items-center gap-2 min-w-0">
        {rankIconSrc && !rankIconFailed ? (
          <img
            src={rankIconSrc}
            alt={category}
            onError={() => setRankIconFailed(true)}
            className="w-11 h-11 shrink-0 object-contain drop-shadow"
          />
        ) : (
          <div className="w-11 h-11 shrink-0 rounded-md bg-slate-900/70 border border-slate-800/80 flex items-center justify-center">
            <Shield className="w-5 h-5 text-slate-400" />
          </div>
        )}

        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-wider text-slate-400 leading-none mb-0.5">
            {label}
          </div>
          <div
            className={`font-display font-bold truncate leading-tight ${
              emphasized ? 'text-[16px]' : 'text-[14px]'
            } ${style.text}`}
          >
            {tierText}
          </div>
        </div>
      </div>

      {hasStars && (
        <div
          className={`shrink-0 flex items-center gap-1 px-1.5 py-0.5 rounded ${
            showCard ? 'bg-slate-950/60 border border-slate-800/80' : 'bg-transparent'
          }`}
        >
          {!starIconFailed ? (
            <img
              src={starIconSrc}
              alt="Star"
              onError={() => setStarIconFailed(true)}
              className="w-3.5 h-3.5 object-contain"
            />
          ) : (
            <Star className={`w-3.5 h-3.5 fill-current ${style.star}`} />
          )}
          <span className="font-display font-bold text-sm text-slate-100 leading-none">
            {rank.stars}
          </span>
        </div>
      )}
    </div>
  );
}

export default RankBadge;
