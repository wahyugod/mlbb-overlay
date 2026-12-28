const { getDb } = require('../config/database');
const { generateOverlaySlug } = require('../utils/crypto');
const cacheService = require('../services/cache.service');

const ALLOWED_THEMES = ['dark', 'midnight', 'transparent', 'solid', 'gradient'];
const ALLOWED_LAYOUTS = ['compact', 'wide', 'stacked'];
const ALLOWED_ALIGNS = ['between', 'center', 'left', 'right'];
const ALLOWED_FONTS = [
  'Rajdhani',
  'Inter',
  'Orbitron',
  'Bebas Neue',
  'Montserrat',
  'Poppins',
  'JetBrains Mono',
];
const ALLOWED_TEXT_POSITIONS = [
  'top-left',
  'top-center',
  'top-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
];

function formatSettings(row) {
  if (!row) {
    return null;
  }
  return {
    slug: row.slug,
    theme: row.theme,
    layout: row.layout,
    refreshInterval: Number(row.refresh_interval),
    showAvatar: Boolean(row.show_avatar),
    showUsername: row.show_username === undefined ? true : Boolean(row.show_username),
    showLevel: Boolean(row.show_level),
    showUserId: Boolean(row.show_user_id),
    showCurrentRank: Boolean(row.show_current_rank),
    showHighestRank: Boolean(row.show_highest_rank),
    showUpdatedAt: Boolean(row.show_updated_at),
    showConnectionStatus:
      row.show_connection_status === undefined ? true : Boolean(row.show_connection_status),
    contentScale: row.content_scale === undefined ? 135 : Number(row.content_scale),
    cardPadding: row.card_padding === undefined ? 28 : Number(row.card_padding),
    elementGap: row.element_gap === undefined ? 20 : Number(row.element_gap),
    contentAlign: row.content_align || 'between',
    showCard: row.show_card === undefined ? true : Boolean(row.show_card),
    bgColor: row.bg_color || '#0d1117',
    bgColorSecondary: row.bg_color_secondary || '#1e1b4b',
    borderColor: row.border_color || 'auto',
    customText: row.custom_text ?? '',
    customTextFont: row.custom_text_font || 'Rajdhani',
    customTextColor: row.custom_text_color || '#f8fafc',
    customTextSize: row.custom_text_size === undefined ? 28 : Number(row.custom_text_size),
    customTextPosition: row.custom_text_position || 'top-center',
    updatedAt: row.updated_at,
  };
}

function getOrCreateSettings(accountId) {
  const db = getDb();
  let row = db.prepare('SELECT * FROM overlay_settings WHERE account_id = ?').get(accountId);
  if (!row) {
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
    row = db.prepare('SELECT * FROM overlay_settings WHERE account_id = ?').get(accountId);
  }
  return row;
}

async function getSettings(req, res, next) {
  try {
    const row = getOrCreateSettings(req.account.id);
    return res.status(200).json({
      success: true,
      data: formatSettings(row),
      message: 'Overlay settings retrieved successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

async function updateSettings(req, res, next) {
  try {
    const db = getDb();
    const existing = getOrCreateSettings(req.account.id);
    const body = req.body || {};

    let nextSlug = existing.slug;
    if (body.regenerateSlug === true) {
      nextSlug = generateOverlaySlug();
    } else if (typeof body.slug === 'string' && body.slug.trim()) {
      const candidate = body.slug.trim().toLowerCase();
      if (!/^[a-z0-9_-]{4,48}$/.test(candidate)) {
        return res.status(400).json({
          success: false,
          data: null,
          message: 'Overlay slug must be 4-48 characters using lowercase letters, numbers, - or _.',
        });
      }
      const conflict = db
        .prepare('SELECT id FROM overlay_settings WHERE slug = ? AND account_id != ?')
        .get(candidate, req.account.id);
      if (conflict) {
        return res.status(409).json({
          success: false,
          data: null,
          message: 'Overlay slug is already in use.',
        });
      }
      nextSlug = candidate;
    }

    let nextTheme = existing.theme;
    if (body.theme !== undefined) {
      if (!ALLOWED_THEMES.includes(body.theme)) {
        return res.status(400).json({
          success: false,
          data: null,
          message: `Invalid theme. Allowed values: ${ALLOWED_THEMES.join(', ')}.`,
        });
      }
      nextTheme = body.theme;
    }

    let nextLayout = existing.layout;
    if (body.layout !== undefined) {
      if (!ALLOWED_LAYOUTS.includes(body.layout)) {
        return res.status(400).json({
          success: false,
          data: null,
          message: `Invalid layout. Allowed values: ${ALLOWED_LAYOUTS.join(', ')}.`,
        });
      }
      nextLayout = body.layout;
    }

    let nextRefreshInterval = Number(existing.refresh_interval);
    if (body.refreshInterval !== undefined) {
      const parsed = Number(body.refreshInterval);
      if (!Number.isInteger(parsed) || parsed < 30 || parsed > 300) {
        return res.status(400).json({
          success: false,
          data: null,
          message: 'Refresh interval must be an integer between 30 and 300 seconds.',
        });
      }
      nextRefreshInterval = parsed;
    }

    const toBoolInt = (val, fallback) =>
      typeof val === 'boolean' ? (val ? 1 : 0) : fallback ? 1 : 0;

    const showAvatar = toBoolInt(body.showAvatar, existing.show_avatar);
    const showUsername = toBoolInt(body.showUsername, existing.show_username ?? 1);
    const showLevel = toBoolInt(body.showLevel, existing.show_level);
    const showUserId = toBoolInt(body.showUserId, existing.show_user_id);
    const showCurrentRank = toBoolInt(body.showCurrentRank, existing.show_current_rank);
    const showHighestRank = toBoolInt(body.showHighestRank, existing.show_highest_rank);
    const showUpdatedAt = toBoolInt(body.showUpdatedAt, existing.show_updated_at);
    const showConnectionStatus = toBoolInt(
      body.showConnectionStatus,
      existing.show_connection_status ?? 1
    );

    let nextContentScale = Number(existing.content_scale ?? 135);
    if (body.contentScale !== undefined) {
      const parsed = Number(body.contentScale);
      if (!Number.isInteger(parsed) || parsed < 70 || parsed > 220) {
        return res.status(400).json({
          success: false,
          data: null,
          message: 'Element scale must be an integer between 70 and 220.',
        });
      }
      nextContentScale = parsed;
    }

    let nextCardPadding = Number(existing.card_padding ?? 28);
    if (body.cardPadding !== undefined) {
      const parsed = Number(body.cardPadding);
      if (!Number.isInteger(parsed) || parsed < 8 || parsed > 64) {
        return res.status(400).json({
          success: false,
          data: null,
          message: 'Card padding must be an integer between 8 and 64.',
        });
      }
      nextCardPadding = parsed;
    }

    let nextElementGap = Number(existing.element_gap ?? 20);
    if (body.elementGap !== undefined) {
      const parsed = Number(body.elementGap);
      if (!Number.isInteger(parsed) || parsed < 8 || parsed > 48) {
        return res.status(400).json({
          success: false,
          data: null,
          message: 'Element gap must be an integer between 8 and 48.',
        });
      }
      nextElementGap = parsed;
    }

    let nextContentAlign = existing.content_align || 'between';
    if (body.contentAlign !== undefined) {
      if (!ALLOWED_ALIGNS.includes(body.contentAlign)) {
        return res.status(400).json({
          success: false,
          data: null,
          message: `Invalid alignment. Allowed values: ${ALLOWED_ALIGNS.join(', ')}.`,
        });
      }
      nextContentAlign = body.contentAlign;
    }

    const showCard = toBoolInt(body.showCard, existing.show_card ?? 1);

    const isValidHexColor = (val) => typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim());

    let nextBgColor = existing.bg_color || '#0d1117';
    if (body.bgColor !== undefined) {
      if (!isValidHexColor(body.bgColor)) {
        return res.status(400).json({
          success: false,
          data: null,
          message: 'Background color must be a valid 6-digit hex color (e.g. #0d1117).',
        });
      }
      nextBgColor = body.bgColor.trim().toLowerCase();
    }

    let nextBgColorSecondary = existing.bg_color_secondary || '#1e1b4b';
    if (body.bgColorSecondary !== undefined) {
      if (!isValidHexColor(body.bgColorSecondary)) {
        return res.status(400).json({
          success: false,
          data: null,
          message: 'Secondary background color must be a valid 6-digit hex color (e.g. #1e1b4b).',
        });
      }
      nextBgColorSecondary = body.bgColorSecondary.trim().toLowerCase();
    }

    let nextBorderColor = existing.border_color || 'auto';
    if (body.borderColor !== undefined) {
      const val = String(body.borderColor).trim().toLowerCase();
      if (val !== 'auto' && val !== 'none' && !isValidHexColor(val)) {
        return res.status(400).json({
          success: false,
          data: null,
          message: "Border color must be 'auto', 'none', or a valid 6-digit hex color.",
        });
      }
      nextBorderColor = val;
    }

    let nextCustomText = existing.custom_text ?? '';
    if (body.customText !== undefined) {
      if (typeof body.customText !== 'string' || body.customText.length > 120) {
        return res.status(400).json({
          success: false,
          data: null,
          message: 'Custom text must be a string up to 120 characters.',
        });
      }
      nextCustomText = body.customText;
    }

    let nextCustomTextFont = existing.custom_text_font || 'Rajdhani';
    if (body.customTextFont !== undefined) {
      if (!ALLOWED_FONTS.includes(body.customTextFont)) {
        return res.status(400).json({
          success: false,
          data: null,
          message: `Invalid font. Allowed values: ${ALLOWED_FONTS.join(', ')}.`,
        });
      }
      nextCustomTextFont = body.customTextFont;
    }

    let nextCustomTextColor = existing.custom_text_color || '#f8fafc';
    if (body.customTextColor !== undefined) {
      if (!isValidHexColor(body.customTextColor)) {
        return res.status(400).json({
          success: false,
          data: null,
          message: 'Custom text color must be a valid 6-digit hex color.',
        });
      }
      nextCustomTextColor = body.customTextColor.trim().toLowerCase();
    }

    let nextCustomTextSize = Number(existing.custom_text_size ?? 28);
    if (body.customTextSize !== undefined) {
      const parsed = Number(body.customTextSize);
      if (!Number.isInteger(parsed) || parsed < 12 || parsed > 96) {
        return res.status(400).json({
          success: false,
          data: null,
          message: 'Custom text size must be an integer between 12 and 96.',
        });
      }
      nextCustomTextSize = parsed;
    }

    let nextCustomTextPosition = existing.custom_text_position || 'top-center';
    if (body.customTextPosition !== undefined) {
      if (!ALLOWED_TEXT_POSITIONS.includes(body.customTextPosition)) {
        return res.status(400).json({
          success: false,
          data: null,
          message: `Invalid text position. Allowed values: ${ALLOWED_TEXT_POSITIONS.join(', ')}.`,
        });
      }
      nextCustomTextPosition = body.customTextPosition;
    }

    db.prepare(
      `UPDATE overlay_settings
       SET slug = ?,
           theme = ?,
           layout = ?,
           refresh_interval = ?,
           show_avatar = ?,
           show_username = ?,
           show_level = ?,
           show_user_id = ?,
           show_current_rank = ?,
           show_highest_rank = ?,
           show_updated_at = ?,
           show_connection_status = ?,
           content_scale = ?,
           card_padding = ?,
           element_gap = ?,
           content_align = ?,
           show_card = ?,
           bg_color = ?,
           bg_color_secondary = ?,
           border_color = ?,
           custom_text = ?,
           custom_text_font = ?,
           custom_text_color = ?,
           custom_text_size = ?,
           custom_text_position = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE account_id = ?`
    ).run(
      nextSlug,
      nextTheme,
      nextLayout,
      nextRefreshInterval,
      showAvatar,
      showUsername,
      showLevel,
      showUserId,
      showCurrentRank,
      showHighestRank,
      showUpdatedAt,
      showConnectionStatus,
      nextContentScale,
      nextCardPadding,
      nextElementGap,
      nextContentAlign,
      showCard,
      nextBgColor,
      nextBgColorSecondary,
      nextBorderColor,
      nextCustomText,
      nextCustomTextFont,
      nextCustomTextColor,
      nextCustomTextSize,
      nextCustomTextPosition,
      req.account.id
    );

    const updated = db
      .prepare('SELECT * FROM overlay_settings WHERE account_id = ?')
      .get(req.account.id);

    return res.status(200).json({
      success: true,
      data: formatSettings(updated),
      message: 'Overlay settings updated successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

async function getOverlayBySlug(req, res, next) {
  try {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    if (!slug || !/^[a-z0-9_-]{4,48}$/.test(slug)) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Overlay not found.',
      });
    }

    const db = getDb();
    const settingsRow = db.prepare('SELECT * FROM overlay_settings WHERE slug = ?').get(slug);
    if (!settingsRow) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Overlay not found or account disconnected.',
      });
    }

    const account = db.prepare('SELECT * FROM accounts WHERE id = ?').get(settingsRow.account_id);
    if (!account) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Account not found for this overlay.',
      });
    }

    try {
      const { profile, meta } = await cacheService.getProfileWithCache(account, {
        forceRefresh: false,
      });

      return res.status(200).json({
        success: true,
        data: {
          ...profile,
          connectionStatus: meta.connectionStatus,
          fromCache: meta.fromCache,
          stale: meta.stale,
          settings: formatSettings(settingsRow),
        },
        message: 'Overlay data retrieved successfully.',
      });
    } catch (err) {
      return res.status(200).json({
        success: true,
        data: {
          player: {
            name: account.nickname || 'Unknown Player',
            avatar: null,
            level: null,
            userId: account.user_id,
            serverId: account.server_id,
          },
          rank: {
            current: {
              code: null,
              tier: 'Unknown Rank',
              division: null,
              stars: null,
              category: 'Unknown',
              isUnknown: true,
            },
            highest: {
              code: null,
              tier: 'Unknown Rank',
              division: null,
              stars: null,
              category: 'Unknown',
              isUnknown: true,
            },
          },
          updatedAt: null,
          connectionStatus: err.isAuthError ? 'auth_required' : 'disconnected',
          fromCache: false,
          stale: true,
          settings: formatSettings(settingsRow),
        },
        message: err.isAuthError
          ? 'Re-authentication required in dashboard.'
          : 'External API unavailable.',
      });
    }
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getSettings,
  updateSettings,
  getOverlayBySlug,
};
