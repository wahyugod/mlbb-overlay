const { getDb } = require('../config/database');
const { encrypt, decrypt, signSession, generateOverlaySlug } = require('../utils/crypto');
const roneService = require('../services/rone.service');
const cacheService = require('../services/cache.service');
const { SESSION_COOKIE_NAME } = require('../middleware/auth.middleware');

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function isValidNumericId(value, minLen = 1, maxLen = 15) {
  const str = String(value ?? '').trim();
  if (!/^\d+$/.test(str)) {
    return false;
  }
  return str.length >= minLen && str.length <= maxLen;
}

function setSessionCookie(res, accountId) {
  const token = signSession({
    accountId,
    exp: Date.now() + SESSION_TTL_MS,
  });

  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESSION_TTL_MS,
    path: '/',
  });
}

function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });
}

function ensureOverlaySettings(accountId) {
  const db = getDb();
  let settings = db.prepare('SELECT * FROM overlay_settings WHERE account_id = ?').get(accountId);
  if (!settings) {
    const slug = generateOverlaySlug();
    db.prepare(
      `INSERT INTO overlay_settings (
        account_id, slug, theme, layout, refresh_interval,
        show_avatar, show_username, show_level, show_user_id,
        show_current_rank, show_highest_rank, show_updated_at, show_connection_status,
        content_scale, card_padding, element_gap, content_align,
        show_card, bg_color, bg_color_secondary, border_color,
        custom_text, custom_text_font, custom_text_color, custom_text_size, custom_text_position
      ) VALUES (
        ?, ?, 'gradient', 'compact', 60,
        0, 0, 0, 0,
        1, 0, 0, 0,
        200, 34, 22, 'between',
        1, '#051b16', '#064e3b', 'none',
        'W=10 L=100', 'Rajdhani', '#fbbf24', 70, 'bottom-left'
      )`
    ).run(accountId, slug);
    settings = db.prepare('SELECT * FROM overlay_settings WHERE account_id = ?').get(accountId);
  }
  return settings;
}

async function sendCode(req, res, next) {
  try {
    const userId = String(req.body?.userId ?? '').trim();
    const serverId = String(req.body?.serverId ?? '').trim();

    if (!isValidNumericId(userId, 5, 15)) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Invalid User ID. Please enter a valid numeric MLBB User ID.',
      });
    }

    if (!isValidNumericId(serverId, 3, 8)) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Invalid Server ID. Please enter a valid numeric MLBB Server ID.',
      });
    }

    await roneService.sendVerificationCode(userId, serverId);

    return res.status(200).json({
      success: true,
      data: {
        userId,
        serverId,
        expiresInSeconds: 300,
      },
      message: 'Verification code sent to your in-game MLBB mail. Valid for 5 minutes.',
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const userId = String(req.body?.userId ?? '').trim();
    const serverId = String(req.body?.serverId ?? '').trim();
    const verificationCode = String(req.body?.verificationCode ?? '').trim();

    if (!isValidNumericId(userId, 5, 15)) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Invalid User ID.',
      });
    }

    if (!isValidNumericId(serverId, 3, 8)) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Invalid Server ID.',
      });
    }

    if (!isValidNumericId(verificationCode, 4, 8)) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Invalid verification code format.',
      });
    }

    const authResult = await roneService.login(userId, serverId, verificationCode);

    const encryptedJwt = encrypt(authResult.jwt);
    const encryptedToken = authResult.token ? encrypt(authResult.token) : null;

    const db = getDb();
    let account = db
      .prepare('SELECT * FROM accounts WHERE user_id = ? AND server_id = ?')
      .get(authResult.roleId, authResult.zoneId);

    if (account) {
      db.prepare(
        `UPDATE accounts
         SET encrypted_jwt = ?, encrypted_token = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`
      ).run(encryptedJwt, encryptedToken, account.id);
      account = db.prepare('SELECT * FROM accounts WHERE id = ?').get(account.id);
    } else {
      const insertRes = db
        .prepare(
          `INSERT INTO accounts (user_id, server_id, nickname, encrypted_jwt, encrypted_token)
           VALUES (?, ?, ?, ?, ?)`
        )
        .run(authResult.roleId, authResult.zoneId, authResult.name || '', encryptedJwt, encryptedToken);
      const accountId = Number(insertRes.lastInsertRowid);
      account = db.prepare('SELECT * FROM accounts WHERE id = ?').get(accountId);
    }

    const settings = ensureOverlaySettings(account.id);

    // Fetch initial profile immediately after login (PRD Section 5.1)
    let profileData = null;
    try {
      const fetched = await cacheService.getProfileWithCache(account, { forceRefresh: true });
      profileData = fetched.profile;
      account = db.prepare('SELECT * FROM accounts WHERE id = ?').get(account.id);
    } catch {
      // Login succeeded; profile can be fetched on dashboard load if transient issue occurred
    }

    setSessionCookie(res, account.id);

    return res.status(200).json({
      success: true,
      data: {
        authenticated: true,
        account: {
          id: account.id,
          userId: account.user_id,
          serverId: account.server_id,
          nickname: account.nickname,
        },
        overlaySlug: settings.slug,
        profile: profileData,
      },
      message: 'MLBB account authenticated successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

async function logout(req, res, next) {
  try {
    const account = req.account;
    const db = getDb();

    if (account) {
      try {
        const jwt = decrypt(account.encrypted_jwt);
        if (jwt) {
          await roneService.logout(jwt);
        }
      } catch {
        // Proceed with local cleanup even if external logout fails
      }

      cacheService.clearCachedProfile(account.id);
      db.prepare('DELETE FROM accounts WHERE id = ?').run(account.id);
    }

    clearSessionCookie(res);

    return res.status(200).json({
      success: true,
      data: {
        authenticated: false,
        connectionStatus: 'disconnected',
      },
      message: 'Logged out successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

async function status(req, res) {
  const account = req.account;
  if (!account) {
    return res.status(200).json({
      success: true,
      data: {
        authenticated: false,
        connectionStatus: 'disconnected',
        account: null,
        overlaySlug: null,
      },
      message: 'Not authenticated',
    });
  }

  const db = getDb();
  const settings = db.prepare('SELECT slug FROM overlay_settings WHERE account_id = ?').get(account.id);

  return res.status(200).json({
    success: true,
    data: {
      authenticated: true,
      connectionStatus: 'connected',
      account: {
        id: account.id,
        userId: account.user_id,
        serverId: account.server_id,
        nickname: account.nickname,
      },
      overlaySlug: settings ? settings.slug : null,
    },
    message: 'Authenticated',
  });
}

module.exports = {
  sendCode,
  login,
  logout,
  status,
};
