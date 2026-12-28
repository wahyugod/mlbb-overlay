const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.NODE_ENV = 'test';
process.env.DATABASE_PATH = ':memory:';
process.env.ENCRYPTION_KEY = 'test-encryption-key-32-bytes-long-secret';
process.env.SESSION_SECRET = 'test-session-secret-32-bytes-long-secret';

const { initDatabase, getDb, closeDb } = require('../src/config/database');
const { parseRank } = require('../src/services/rank.service');
const { encrypt, decrypt, signSession, verifySession } = require('../src/utils/crypto');
const roneService = require('../src/services/rone.service');
const { createApp } = require('../src/app');

function requestJson(server, method, path, { body, cookie } = {}) {
  return new Promise((resolve, reject) => {
    const address = server.address();
    const payload = body ? JSON.stringify(body) : null;
    const headers = {
      Accept: 'application/json',
    };
    if (payload) {
      headers['Content-Type'] = 'application/json';
      headers['Content-Length'] = Buffer.byteLength(payload);
    }
    if (cookie) {
      headers.Cookie = cookie;
    }

    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: address.port,
        path,
        method,
        headers,
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => {
          raw += chunk;
        });
        res.on('end', () => {
          let json = null;
          try {
            json = JSON.parse(raw);
          } catch {
            json = raw;
          }
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: json,
          });
        });
      }
    );

    req.on('error', reject);
    if (payload) {
      req.write(payload);
    }
    req.end();
  });
}

describe('Rank Parser Service', () => {
  it('parses verified PRD rank codes accurately', () => {
    const epic = parseRank(97);
    assert.equal(epic.tier, 'Epic II');
    assert.equal(epic.division, 'II');
    assert.equal(epic.stars, 3);
    assert.equal(epic.category, 'Epic');
    assert.equal(epic.isUnknown, false);

    const glory = parseRank(207);
    assert.equal(glory.tier, 'Mythical Glory');
    assert.equal(glory.division, null);
    assert.equal(glory.stars, 71);
    assert.equal(glory.category, 'Mythical Glory');
    assert.equal(glory.isUnknown, false);
  });

  it('parses Mythic tier boundaries accurately', () => {
    assert.deepEqual(
      { tier: parseRank(136).tier, stars: parseRank(136).stars },
      { tier: 'Mythic', stars: 0 }
    );
    assert.deepEqual(
      { tier: parseRank(161).tier, stars: parseRank(161).stars },
      { tier: 'Mythical Honor', stars: 25 }
    );
    assert.deepEqual(
      { tier: parseRank(186).tier, stars: parseRank(186).stars },
      { tier: 'Mythical Glory', stars: 50 }
    );
    assert.deepEqual(
      { tier: parseRank(236).tier, stars: parseRank(236).stars },
      { tier: 'Mythical Immortal', stars: 100 }
    );
  });

  it('handles unknown or invalid rank codes safely', () => {
    for (const bad of [null, undefined, '', -5, 'invalid', 1]) {
      const result = parseRank(bad);
      assert.equal(result.tier, 'Unknown Rank');
      assert.equal(result.isUnknown, true);
    }
  });
});

describe('Crypto & Session Utilities', () => {
  it('encrypts and decrypts tokens without exposing plaintext', () => {
    const secretJwt = 'eyJhbGciOiJIUzI1NiJ9.super_secret_payload.signature';
    const cipher = encrypt(secretJwt);
    assert.notEqual(cipher, secretJwt);
    assert.ok(!cipher.includes('super_secret_payload'));
    assert.equal(decrypt(cipher), secretJwt);
  });

  it('signs and verifies session cookies', () => {
    const token = signSession({ accountId: 42, exp: Date.now() + 60000 });
    const verified = verifySession(token);
    assert.equal(verified.accountId, 42);
    assert.equal(verifySession(`${token}tampered`), null);
  });
});

describe('Express API End-to-End Flow', () => {
  let server;
  let sessionCookie = '';
  let overlaySlug = '';
  let userInfoCallCount = 0;

  const originalSendVc = roneService.sendVerificationCode;
  const originalLogin = roneService.login;
  const originalLogout = roneService.logout;
  const originalGetUserInfo = roneService.getUserInfo;

  before(async () => {
    initDatabase(':memory:');

    roneService.sendVerificationCode = async () => ({ code: 0, data: '', msg: 'ok' });
    roneService.login = async (userId, serverId) => ({
      jwt: 'mock.jwt.secret.token',
      token: 'mock-session-token',
      roleId: String(userId),
      zoneId: String(serverId),
      name: 'TestStreamer',
    });
    roneService.logout = async () => ({ code: 0, data: '', msg: 'ok' });
    roneService.getUserInfo = async () => {
      userInfoCallCount += 1;
      return {
        name: 'TestStreamer',
        avatar: 'https://example.com/avatar.jpg',
        level: 114,
        roleId: 603993738,
        zoneId: 8400,
        rank_level: 97,
        history_rank_level: 207,
      };
    };

    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', resolve);
    });
  });

  after(async () => {
    roneService.sendVerificationCode = originalSendVc;
    roneService.login = originalLogin;
    roneService.logout = originalLogout;
    roneService.getUserInfo = originalGetUserInfo;

    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    closeDb();
  });

  it('GET /api/health returns healthy status', async () => {
    const res = await requestJson(server, 'GET', '/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.status, 'ok');
  });

  it('POST /api/auth/send-code validates input and succeeds on valid IDs', async () => {
    const bad = await requestJson(server, 'POST', '/api/auth/send-code', {
      body: { userId: 'abc', serverId: '8400' },
    });
    assert.equal(bad.status, 400);
    assert.equal(bad.body.success, false);

    const ok = await requestJson(server, 'POST', '/api/auth/send-code', {
      body: { userId: '603993738', serverId: '8400' },
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.success, true);
  });

  it('POST /api/auth/login encrypts tokens, sets HttpOnly cookie, and hides JWT from client', async () => {
    const res = await requestJson(server, 'POST', '/api/auth/login', {
      body: { userId: '603993738', serverId: '8400', verificationCode: '1234' },
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.authenticated, true);
    assert.ok(res.body.data.overlaySlug && res.body.data.overlaySlug.length >= 8);
    assert.ok(!JSON.stringify(res.body).includes('mock.jwt.secret.token'));

    const setCookie = res.headers['set-cookie']?.[0] || '';
    assert.ok(setCookie.includes('mlbb_session='));
    assert.ok(setCookie.toLowerCase().includes('httponly'));
    sessionCookie = setCookie.split(';')[0];
    overlaySlug = res.body.data.overlaySlug;

    const dbRow = getDb().prepare('SELECT encrypted_jwt FROM accounts LIMIT 1').get();
    assert.ok(dbRow.encrypted_jwt);
    assert.notEqual(dbRow.encrypted_jwt, 'mock.jwt.secret.token');
  });

  it('GET /api/player/profile uses backend cache and avoids redundant external API calls', async () => {
    const callsBefore = userInfoCallCount;
    const res = await requestJson(server, 'GET', '/api/player/profile', {
      cookie: sessionCookie,
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.fromCache, true);
    assert.equal(res.body.data.rank.current.tier, 'Epic II');
    assert.equal(res.body.data.rank.current.stars, 3);
    assert.equal(res.body.data.rank.highest.tier, 'Mythical Glory');
    assert.equal(res.body.data.rank.highest.stars, 71);
    assert.equal(userInfoCallCount, callsBefore);
  });

  it('POST /api/player/refresh forces fresh fetch and preserves cache if external API fails', async () => {
    const callsBefore = userInfoCallCount;
    const fresh = await requestJson(server, 'POST', '/api/player/refresh', {
      cookie: sessionCookie,
    });
    assert.equal(fresh.status, 200);
    assert.equal(fresh.body.data.fromCache, false);
    assert.equal(userInfoCallCount, callsBefore + 1);

    // Simulate external API outage
    const workingFn = roneService.getUserInfo;
    roneService.getUserInfo = async () => {
      throw new roneService.RoneApiError('Rone Arena API is currently unavailable', {
        statusCode: 503,
        isUnavailable: true,
      });
    };

    const fallback = await requestJson(server, 'POST', '/api/player/refresh', {
      cookie: sessionCookie,
    });
    assert.equal(fallback.status, 200);
    assert.equal(fallback.body.data.stale, true);
    assert.equal(fallback.body.data.connectionStatus, 'disconnected');
    assert.equal(fallback.body.data.player.name, 'TestStreamer');

    roneService.getUserInfo = workingFn;
  });

  it('GET & PATCH /api/overlay/settings persist configuration and GET /api/overlay/:slug works without cookie', async () => {
    const patchRes = await requestJson(server, 'PATCH', '/api/overlay/settings', {
      cookie: sessionCookie,
      body: {
        theme: 'gradient',
        layout: 'stacked',
        refreshInterval: 60,
        showUsername: false,
        showUserId: false,
        showConnectionStatus: false,
        contentScale: 160,
        cardPadding: 20,
        elementGap: 24,
        contentAlign: 'center',
        showCard: false,
        bgColor: '#1a103d',
        bgColorSecondary: '#3b0764',
        borderColor: '#a855f7',
        customText: 'ROAD TO IMMORTAL',
        customTextFont: 'Orbitron',
        customTextColor: '#fbbf24',
        customTextSize: 42,
        customTextPosition: 'bottom-right',
      },
    });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.body.data.theme, 'gradient');
    assert.equal(patchRes.body.data.layout, 'stacked');
    assert.equal(patchRes.body.data.showUsername, false);
    assert.equal(patchRes.body.data.showUserId, false);
    assert.equal(patchRes.body.data.showConnectionStatus, false);
    assert.equal(patchRes.body.data.contentScale, 160);
    assert.equal(patchRes.body.data.cardPadding, 20);
    assert.equal(patchRes.body.data.elementGap, 24);
    assert.equal(patchRes.body.data.contentAlign, 'center');
    assert.equal(patchRes.body.data.showCard, false);
    assert.equal(patchRes.body.data.bgColor, '#1a103d');
    assert.equal(patchRes.body.data.bgColorSecondary, '#3b0764');
    assert.equal(patchRes.body.data.borderColor, '#a855f7');
    assert.equal(patchRes.body.data.customText, 'ROAD TO IMMORTAL');
    assert.equal(patchRes.body.data.customTextFont, 'Orbitron');
    assert.equal(patchRes.body.data.customTextColor, '#fbbf24');
    assert.equal(patchRes.body.data.customTextSize, 42);
    assert.equal(patchRes.body.data.customTextPosition, 'bottom-right');

    // Also verify solid theme is accepted
    const solidRes = await requestJson(server, 'PATCH', '/api/overlay/settings', {
      cookie: sessionCookie,
      body: { theme: 'solid' },
    });
    assert.equal(solidRes.status, 200);
    assert.equal(solidRes.body.data.theme, 'solid');

    // OBS Browser Source accesses overlay endpoint WITHOUT dashboard cookie
    const overlayRes = await requestJson(server, 'GET', `/api/overlay/${overlaySlug}`);
    assert.equal(overlayRes.status, 200);
    assert.equal(overlayRes.body.data.player.name, 'TestStreamer');
    assert.equal(overlayRes.body.data.settings.theme, 'solid');
    assert.equal(overlayRes.body.data.settings.showUsername, false);
    assert.equal(overlayRes.body.data.settings.showUserId, false);
    assert.equal(overlayRes.body.data.settings.showConnectionStatus, false);
  });

  it('POST /api/auth/logout clears local account, cache, and session', async () => {
    const logoutRes = await requestJson(server, 'POST', '/api/auth/logout', {
      cookie: sessionCookie,
    });
    assert.equal(logoutRes.status, 200);
    assert.equal(logoutRes.body.data.connectionStatus, 'disconnected');

    const accountsCount = getDb().prepare('SELECT COUNT(*) as count FROM accounts').get().count;
    assert.equal(accountsCount, 0);
  });
});
