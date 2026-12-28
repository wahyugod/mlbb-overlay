import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import usePlayerData from '../hooks/usePlayerData';
import PlayerCard from '../components/PlayerCard';
import LoadingState from '../components/LoadingState';
import '../styles/overlay.css';

export function Overlay() {
  const { slug } = useParams();

  useEffect(() => {
    document.documentElement.classList.add('obs-overlay');
    return () => {
      document.documentElement.classList.remove('obs-overlay');
    };
  }, []);

  const { data, loading, error, connectionStatus } = usePlayerData({
    mode: 'overlay',
    slug,
  });

  if (loading && !data) {
    return (
      <div className="obs-overlay-root">
        <LoadingState message="Syncing MLBB rank..." isOverlay />
      </div>
    );
  }

  if (!data && error) {
    return (
      <div className="obs-overlay-root">
        <div className="w-full h-full rounded-[28px] bg-slate-950/90 border-2 border-rose-800/70 px-8 py-6 flex flex-col justify-center text-rose-200">
          <div className="font-display font-bold text-3xl text-white mb-2">
            Overlay Unavailable
          </div>
          <p className="text-xl text-slate-400">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="obs-overlay-root">
      <PlayerCard
        profile={data}
        settings={data?.settings || {}}
        connectionStatus={connectionStatus}
        isOverlay
      />
    </div>
  );
}

export default Overlay;
