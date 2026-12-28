import { Loader2 } from 'lucide-react';

export function LoadingState({ message = 'Loading player data...', compact = false, isOverlay = false }) {
  if (isOverlay) {
    return (
      <div className="w-full h-full rounded-[28px] bg-slate-950/90 border-2 border-slate-800/90 flex items-center justify-center gap-4 text-slate-300">
        <Loader2 className="w-8 h-8 animate-spin text-sky-400" />
        <span className="text-2xl font-medium">{message}</span>
      </div>
    );
  }

  if (compact) {
    return (
      <div className="w-full max-w-[540px] h-[168px] rounded-xl bg-slate-950/90 border border-slate-800/90 flex items-center justify-center gap-2.5 text-slate-300">
        <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
        <span className="text-xs font-medium">{message}</span>
      </div>
    );
  }

  return (
    <div className="w-full py-12 flex flex-col items-center justify-center gap-3 text-slate-400">
      <Loader2 className="w-6 h-6 animate-spin text-sky-400" />
      <p className="text-sm">{message}</p>
    </div>
  );
}

export default LoadingState;
