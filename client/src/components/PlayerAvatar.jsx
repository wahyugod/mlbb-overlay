import { useState, useEffect } from 'react';
import { User } from 'lucide-react';

export function PlayerAvatar({ src, name = 'Player', size = 'md', pixelSize = null }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const sizeClasses =
    size === 'sm'
      ? 'w-10 h-10 text-sm rounded-lg'
      : size === 'lg'
        ? 'w-14 h-14 text-lg rounded-xl'
        : size === 'overlay'
          ? 'rounded-2xl'
          : 'w-11 h-11 text-base rounded-lg';

  const inlineStyle = pixelSize
    ? {
        width: `${pixelSize}px`,
        height: `${pixelSize}px`,
        fontSize: `${Math.round(pixelSize * 0.34)}px`,
      }
    : undefined;

  const initials = String(name || 'ML')
    .trim()
    .slice(0, 2)
    .toUpperCase();

  if (!src || failed) {
    return (
      <div
        style={inlineStyle}
        className={`${sizeClasses} shrink-0 bg-slate-800/90 border border-slate-700/80 flex items-center justify-center text-slate-300 font-display font-bold`}
        aria-label={name}
      >
        {initials ? initials : <User className="w-1/2 h-1/2 text-slate-400" />}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      style={inlineStyle}
      onError={() => setFailed(true)}
      className={`${sizeClasses} shrink-0 object-cover border border-slate-700/80 bg-slate-900`}
    />
  );
}

export default PlayerAvatar;
