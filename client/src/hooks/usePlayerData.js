import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../services/api';

const DEFAULT_POLL_SECONDS = 60;

/**
 * Shared player data hook for both Dashboard and OBS Overlay.
 * - Retains last known data if a refresh/poll fails.
 * - Prevents overlapping requests.
 * - Stops polling immediately when unmounted.
 */
export function usePlayerData({ mode = 'dashboard', slug = null, enabled = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('connected');

  const isFetchingRef = useRef(false);
  const isMountedRef = useRef(true);

  const fetchData = useCallback(
    async ({ force = false, isInitial = false } = {}) => {
      if (!enabled) {
        return;
      }
      if (mode === 'overlay' && !slug) {
        setLoading(false);
        setError('Invalid overlay URL.');
        setConnectionStatus('disconnected');
        return;
      }

      if (isFetchingRef.current) {
        return;
      }

      isFetchingRef.current = true;
      if (isInitial) {
        setLoading(true);
      } else if (force) {
        setRefreshing(true);
      }

      try {
        let response;
        if (mode === 'overlay') {
          response = await api.getOverlayData(slug);
        } else if (force) {
          response = await api.refreshPlayerProfile();
        } else {
          response = await api.getPlayerProfile();
        }

        if (!isMountedRef.current) {
          return;
        }

        const payload = response.data;
        setData(payload);
        setConnectionStatus(payload?.connectionStatus || 'connected');
        setError(payload?.stale ? response.message : null);
      } catch (err) {
        if (!isMountedRef.current) {
          return;
        }
        // Keep existing `data` intact when a request fails (PRD Section 5.5)
        setError(err.message || 'Unable to fetch player data');
        setConnectionStatus(err.status === 401 ? 'auth_required' : 'disconnected');
      } finally {
        isFetchingRef.current = false;
        if (isMountedRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [enabled, mode, slug]
  );

  useEffect(() => {
    isMountedRef.current = true;
    fetchData({ isInitial: true });
    return () => {
      isMountedRef.current = false;
    };
  }, [fetchData]);

  const refreshIntervalSec =
    mode === 'overlay'
      ? Number(data?.settings?.refreshInterval) || DEFAULT_POLL_SECONDS
      : null;

  useEffect(() => {
    if (!enabled || mode !== 'overlay' || !slug) {
      return undefined;
    }

    const intervalMs = Math.max(30, refreshIntervalSec) * 1000;
    const timer = setInterval(() => {
      fetchData({ force: false, isInitial: false });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [enabled, mode, slug, refreshIntervalSec, fetchData]);

  const manualRefresh = useCallback(() => {
    return fetchData({ force: true, isInitial: false });
  }, [fetchData]);

  return {
    data,
    loading,
    refreshing,
    error,
    connectionStatus,
    refresh: manualRefresh,
    reload: () => fetchData({ force: false, isInitial: false }),
  };
}

export default usePlayerData;
