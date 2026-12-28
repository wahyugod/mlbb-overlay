const { getDb } = require('../config/database');
const { decrypt } = require('../utils/crypto');
const roneService = require('./rone.service');
const { parseRank } = require('./rank.service');

const CACHE_TTL_SECONDS = 50;
const inFlightRefreshes = new Map();

function normalizeProfile(rawInfo, account) {
  const currentRank = parseRank(rawInfo.rank_level);
  const highestRank = parseRank(rawInfo.history_rank_level);
  const updatedAt = new Date().toISOString();

  return {
    player: {
      name: rawInfo.name || account.nickname || 'Unknown Player',
      avatar: rawInfo.avatar || null,
      level: Number.isFinite(Number(rawInfo.level)) ? Number(rawInfo.level) : null,
      userId: String(rawInfo.roleId ?? rawInfo.roleid ?? account.user_id),
      serverId: String(rawInfo.zoneId ?? rawInfo.zoneid ?? account.server_id),
    },
    rank: {
      current: currentRank,
      highest: highestRank,
    },
    updatedAt,
  };
}

function getCachedProfile(accountId) {
  const db = getDb();
  const row = db
    .prepare('SELECT payload, fetched_at, expires_at FROM profile_cache WHERE account_id = ?')
    .get(accountId);

  if (!row) {
    return null;
  }

  try {
    const payload = JSON.parse(row.payload);
    const expiresAtMs = new Date(row.expires_at).getTime();
    const isExpired = Number.isNaN(expiresAtMs) || Date.now() >= expiresAtMs;
    return {
      payload,
      fetchedAt: row.fetched_at,
      expiresAt: row.expires_at,
      isExpired,
    };
  } catch {
    return null;
  }
}

function setCachedProfile(accountId, normalizedProfile) {
  const db = getDb();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + CACHE_TTL_SECONDS * 1000);

  db.prepare(
    `INSERT INTO profile_cache (account_id, payload, fetched_at, expires_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(account_id) DO UPDATE SET
       payload = excluded.payload,
       fetched_at = excluded.fetched_at,
       expires_at = excluded.expires_at`
  ).run(accountId, JSON.stringify(normalizedProfile), now.toISOString(), expiresAt.toISOString());

  if (normalizedProfile.player && normalizedProfile.player.name) {
    db.prepare('UPDATE accounts SET nickname = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(
      normalizedProfile.player.name,
      accountId
    );
  }

  return {
    payload: normalizedProfile,
    fetchedAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
    isExpired: false,
  };
}

function clearCachedProfile(accountId) {
  const db = getDb();
  db.prepare('DELETE FROM profile_cache WHERE account_id = ?').run(accountId);
}

async function fetchAndCacheProfile(account) {
  const jwt = decrypt(account.encrypted_jwt);
  const rawInfo = await roneService.getUserInfo(jwt);
  const normalized = normalizeProfile(rawInfo, account);
  setCachedProfile(account.id, normalized);
  return normalized;
}

/**
 * Retrieves player profile using the 50s backend cache.
 * Falls back to the last known cached profile if Rone Arena fails.
 * Prevents duplicate concurrent external fetches for the same account.
 */
async function getProfileWithCache(account, options = {}) {
  const { forceRefresh = false } = options;
  const cached = getCachedProfile(account.id);

  if (!forceRefresh && cached && !cached.isExpired) {
    return {
      profile: cached.payload,
      meta: {
        connectionStatus: 'connected',
        fromCache: true,
        stale: false,
      },
    };
  }

  let fetchPromise = inFlightRefreshes.get(account.id);
  if (!fetchPromise) {
    fetchPromise = fetchAndCacheProfile(account).finally(() => {
      inFlightRefreshes.delete(account.id);
    });
    inFlightRefreshes.set(account.id, fetchPromise);
  }

  try {
    const freshProfile = await fetchPromise;
    return {
      profile: freshProfile,
      meta: {
        connectionStatus: 'connected',
        fromCache: false,
        stale: false,
      },
    };
  } catch (err) {
    // Preserve last cached profile when external API fails (PRD Section 10)
    if (cached && cached.payload && !forceRefresh) {
      return {
        profile: cached.payload,
        meta: {
          connectionStatus: err.isAuthError ? 'auth_required' : 'disconnected',
          fromCache: true,
          stale: true,
          errorMessage: err.message,
        },
      };
    }

    if (cached && cached.payload && forceRefresh && !err.isAuthError) {
      return {
        profile: cached.payload,
        meta: {
          connectionStatus: 'disconnected',
          fromCache: true,
          stale: true,
          errorMessage: err.message,
        },
      };
    }

    throw err;
  }
}

module.exports = {
  CACHE_TTL_SECONDS,
  normalizeProfile,
  getCachedProfile,
  setCachedProfile,
  clearCachedProfile,
  getProfileWithCache,
};
