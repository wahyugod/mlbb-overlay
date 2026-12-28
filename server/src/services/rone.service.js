const axios = require('axios');

const DEFAULT_BASE_URL = 'https://arena.fastapicloud.dev/api';
const REQUEST_TIMEOUT_MS = 10000;

class RoneApiError extends Error {
  constructor(message, options = {}) {
    super(message);
    this.name = 'RoneApiError';
    this.statusCode = options.statusCode || 502;
    this.apiCode = options.apiCode ?? null;
    this.isAuthError = Boolean(options.isAuthError);
    this.isTimeout = Boolean(options.isTimeout);
    this.isUnavailable = Boolean(options.isUnavailable);
    this.isVerificationExpired = Boolean(options.isVerificationExpired);
    this.isInvalidCode = Boolean(options.isInvalidCode);
  }
}

function getClient() {
  const baseURL = (process.env.RONE_API_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, '');
  return axios.create({
    baseURL,
    timeout: REQUEST_TIMEOUT_MS,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  });
}

function mapAxiosError(err, fallbackMessage) {
  if (err instanceof RoneApiError) {
    return err;
  }

  if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
    return new RoneApiError('Rone Arena API request timed out', {
      statusCode: 504,
      isTimeout: true,
      isUnavailable: true,
    });
  }

  if (!err.response) {
    return new RoneApiError('Rone Arena API is currently unavailable', {
      statusCode: 503,
      isUnavailable: true,
    });
  }

  const status = err.response.status;
  const body = err.response.data || {};
  const rawMsg = String(body.msg || body.message || body.detail || '').toLowerCase();

  if (status === 401 || status === 403) {
    return new RoneApiError('Session expired or invalid. Please re-authenticate.', {
      statusCode: 401,
      apiCode: body.code ?? status,
      isAuthError: true,
    });
  }

  if (rawMsg.includes('expire')) {
    return new RoneApiError('Verification code has expired. Please request a new code.', {
      statusCode: 400,
      apiCode: body.code ?? status,
      isVerificationExpired: true,
    });
  }

  if (rawMsg.includes('vc') || rawMsg.includes('code') || rawMsg.includes('verify')) {
    return new RoneApiError('Invalid verification code. Please check and try again.', {
      statusCode: 400,
      apiCode: body.code ?? status,
      isInvalidCode: true,
    });
  }

  if (status >= 500) {
    return new RoneApiError('Rone Arena API is currently unavailable', {
      statusCode: 503,
      apiCode: body.code ?? status,
      isUnavailable: true,
    });
  }

  return new RoneApiError(fallbackMessage || 'External API request failed', {
    statusCode: status >= 400 && status < 500 ? status : 502,
    apiCode: body.code ?? null,
  });
}

function validateApiEnvelope(payload, context) {
  if (!payload || typeof payload !== 'object') {
    throw new RoneApiError(`Invalid response received from Rone Arena (${context})`, {
      statusCode: 502,
      isUnavailable: true,
    });
  }

  if (payload.code !== undefined && payload.code !== 0) {
    const rawMsg = String(payload.msg || payload.message || '').toLowerCase();

    if (
      payload.code === 401 ||
      payload.code === 10001 ||
      rawMsg.includes('jwt') ||
      rawMsg.includes('token') ||
      rawMsg.includes('unauthorized') ||
      rawMsg.includes('login')
    ) {
      throw new RoneApiError('MLBB session expired. Please log in again.', {
        statusCode: 401,
        apiCode: payload.code,
        isAuthError: true,
      });
    }

    if (rawMsg.includes('expire')) {
      throw new RoneApiError('Verification code has expired. Please request a new code.', {
        statusCode: 400,
        apiCode: payload.code,
        isVerificationExpired: true,
      });
    }

    if (context === 'login') {
      throw new RoneApiError('Invalid or expired verification code.', {
        statusCode: 400,
        apiCode: payload.code,
        isInvalidCode: true,
      });
    }

    throw new RoneApiError(payload.msg || payload.message || `Rone Arena ${context} failed`, {
      statusCode: 400,
      apiCode: payload.code,
    });
  }

  return payload;
}

async function sendVerificationCode(userId, serverId) {
  try {
    const client = getClient();
    const response = await client.post('/user/auth/send-vc', {
      role_id: Number(userId),
      zone_id: Number(serverId),
    });
    return validateApiEnvelope(response.data, 'send-vc');
  } catch (err) {
    throw mapAxiosError(err, 'Failed to send verification code');
  }
}

async function login(userId, serverId, verificationCode) {
  try {
    const client = getClient();
    const response = await client.post('/user/auth/login', {
      role_id: Number(userId),
      zone_id: Number(serverId),
      vc: Number(verificationCode),
    });
    const envelope = validateApiEnvelope(response.data, 'login');
    const data = envelope.data || {};
    if (!data.jwt) {
      throw new RoneApiError('Authentication succeeded without a valid session token', {
        statusCode: 502,
      });
    }
    return {
      jwt: data.jwt,
      token: data.token || null,
      roleId: String(data.roleid || data.roleId || userId),
      zoneId: String(data.zoneid || data.zoneId || serverId),
      name: data.name || '',
    };
  } catch (err) {
    throw mapAxiosError(err, 'Failed to authenticate MLBB account');
  }
}

async function logout(jwt) {
  try {
    const client = getClient();
    const response = await client.post(
      '/user/auth/logout',
      {},
      {
        headers: {
          Authorization: `Bearer ${jwt}`,
        },
      }
    );
    return validateApiEnvelope(response.data, 'logout');
  } catch (err) {
    throw mapAxiosError(err, 'Failed to logout from Rone Arena');
  }
}

async function getUserInfo(jwt, lang = 'en') {
  try {
    const client = getClient();
    const response = await client.get('/user/info', {
      params: { lang },
      headers: {
        Authorization: `Bearer ${jwt}`,
      },
    });
    const envelope = validateApiEnvelope(response.data, 'user-info');
    if (!envelope.data || typeof envelope.data !== 'object') {
      throw new RoneApiError('Empty player profile returned by Rone Arena', {
        statusCode: 502,
      });
    }
    return envelope.data;
  } catch (err) {
    throw mapAxiosError(err, 'Failed to fetch player profile');
  }
}

module.exports = {
  RoneApiError,
  sendVerificationCode,
  login,
  logout,
  getUserInfo,
};
