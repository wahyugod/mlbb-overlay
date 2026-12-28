import axios from 'axios';

const client = axios.create({
  baseURL: '/api',
  withCredentials: true,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

function extractErrorMessage(err, fallback = 'Request failed') {
  if (err?.response?.data?.message) {
    return err.response.data.message;
  }
  if (err?.code === 'ECONNABORTED') {
    return 'Request timed out. Please try again.';
  }
  if (!err?.response) {
    return 'Unable to reach backend server.';
  }
  return fallback;
}

async function request(promise, fallbackError) {
  try {
    const response = await promise;
    return response.data;
  } catch (err) {
    const error = new Error(extractErrorMessage(err, fallbackError));
    error.status = err?.response?.status ?? null;
    throw error;
  }
}

export const api = {
  sendVerificationCode(userId, serverId) {
    return request(
      client.post('/auth/send-code', { userId, serverId }),
      'Failed to send verification code'
    );
  },

  login(userId, serverId, verificationCode) {
    return request(
      client.post('/auth/login', { userId, serverId, verificationCode }),
      'Failed to authenticate MLBB account'
    );
  },

  logout() {
    return request(client.post('/auth/logout'), 'Failed to logout');
  },

  getAuthStatus() {
    return request(client.get('/auth/status'), 'Failed to check authentication status');
  },

  getPlayerProfile() {
    return request(client.get('/player/profile'), 'Failed to load player profile');
  },

  refreshPlayerProfile() {
    return request(client.post('/player/refresh'), 'Failed to refresh player profile');
  },

  getOverlaySettings() {
    return request(client.get('/overlay/settings'), 'Failed to load overlay settings');
  },

  updateOverlaySettings(settings) {
    return request(client.patch('/overlay/settings', settings), 'Failed to update overlay settings');
  },

  getOverlayData(slug) {
    return request(client.get(`/overlay/${encodeURIComponent(slug)}`), 'Failed to load overlay data');
  },

  getHealth() {
    return request(client.get('/health'), 'Backend unavailable');
  },
};

export default api;
