const STATUS_MAP = {
  connected: {
    dot: 'bg-emerald-400',
    text: 'text-emerald-300',
    label: 'Connected',
  },
  disconnected: {
    dot: 'bg-amber-400',
    text: 'text-amber-300',
    label: 'Offline',
  },
  auth_required: {
    dot: 'bg-rose-400',
    text: 'text-rose-300',
    label: 'Re-auth Required',
  },
};

export function ConnectionStatus({
  status = 'connected',
  compact = false,
  isOverlay = false,
  scale = 1,
}) {
  const cfg = STATUS_MAP[status] || STATUS_MAP.disconnected;

  if (isOverlay) {
    const fontSize = Math.round(18 * scale);
    const dotSize = Math.round(12 * scale);
    return (
      <span
        className="inline-flex items-center"
        style={{ gap: `${Math.round(10 * scale)}px`, fontSize: `${fontSize}px` }}
      >
        <span
          className={`rounded-full shrink-0 ${cfg.dot}`}
          style={{ width: `${dotSize}px`, height: `${dotSize}px` }}
        />
        <span className={`font-semibold leading-none ${cfg.text}`}>{cfg.label}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 ${
        compact
          ? 'text-[11px]'
          : 'text-xs px-2.5 py-1 rounded-full bg-slate-900/80 border border-slate-800'
      }`}
    >
      <span className={`w-2 h-2 rounded-full shrink-0 ${cfg.dot}`} />
      <span className={`font-medium ${cfg.text}`}>{cfg.label}</span>
    </span>
  );
}

export default ConnectionStatus;
