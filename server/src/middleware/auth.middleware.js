const { getDb } = require('../config/database');
const { verifySession } = require('../utils/crypto');

const SESSION_COOKIE_NAME = 'mlbb_session';

function extractAccountFromRequest(req) {
  const token = req.cookies && req.cookies[SESSION_COOKIE_NAME];
  if (!token) {
    return null;
  }

  const session = verifySession(token);
  if (!session || !session.accountId) {
    return null;
  }

  const db = getDb();
  const account = db.prepare('SELECT * FROM accounts WHERE id = ?').get(session.accountId);
  return account || null;
}

function requireAuth(req, res, next) {
  const account = extractAccountFromRequest(req);
  if (!account) {
    return res.status(401).json({
      success: false,
      data: null,
      message: 'Authentication required. Please log in with your MLBB account.',
    });
  }
  req.account = account;
  return next();
}

function optionalAuth(req, res, next) {
  req.account = extractAccountFromRequest(req);
  return next();
}

module.exports = {
  SESSION_COOKIE_NAME,
  requireAuth,
  optionalAuth,
};
