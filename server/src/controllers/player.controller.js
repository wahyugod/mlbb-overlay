const cacheService = require('../services/cache.service');

async function getProfile(req, res, next) {
  try {
    const { profile, meta } = await cacheService.getProfileWithCache(req.account, {
      forceRefresh: false,
    });

    return res.status(200).json({
      success: true,
      data: {
        ...profile,
        connectionStatus: meta.connectionStatus,
        fromCache: meta.fromCache,
        stale: meta.stale,
      },
      message: meta.stale
        ? 'Showing cached profile because external API is temporarily unavailable.'
        : 'Player profile retrieved successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

async function refreshProfile(req, res, next) {
  try {
    const { profile, meta } = await cacheService.getProfileWithCache(req.account, {
      forceRefresh: true,
    });

    return res.status(200).json({
      success: true,
      data: {
        ...profile,
        connectionStatus: meta.connectionStatus,
        fromCache: meta.fromCache,
        stale: meta.stale,
      },
      message: meta.stale
        ? 'External API failed; retained last cached profile.'
        : 'Player profile refreshed successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getProfile,
  refreshProfile,
};
