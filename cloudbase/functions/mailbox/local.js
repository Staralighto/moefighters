/* Local mailbox for development and the online E2E run. Same index.js, an in-memory
   document database in place of CloudBase, and the CORS header the gateway would write.
   node cloudbase/functions/mailbox/local.js   (PORT, default 9000) */

const Module = require('module');
const crypto = require('crypto');
const { Readable } = require('stream');

const tables = new Map();
const table = name => {
  if (!tables.has(name)) tables.set(name, new Map());
  return tables.get(name);
};
const clone = v => (v == null ? v : JSON.parse(JSON.stringify(v)));
const pathOf = (row, key) => String(key).split('.').reduce((o, k) => (o == null ? undefined : o[k]), row);

function collection(name) {
  const rows = table(name);
  return {
    doc(id) {
      return {
        async get() { const row = rows.get(id); return { data: row ? [{ _id: id, ...clone(row) }] : [] }; },
        // Production set({ data }) stores that object under a field named data. get() does not unwrap it.
        async set({ data }) { rows.set(id, { data: clone(data) }); return {}; },
        async update({ data }) {
          const row = rows.get(id);
          if (!row) return {};
          const patch = clone(data);
          if (row.data && typeof row.data === 'object' && patch && typeof patch === 'object') Object.assign(row.data, patch);
          else Object.assign(row, patch);
          return {};
        },
        async remove() { rows.delete(id); return {}; },
      };
    },
    where(match) {
      let order = null;
      const matches = (id, row) => Object.entries(match).every(([k, v]) => {
        const actual = k === '_id' ? id : pathOf(row, k);
        if (v && typeof v === 'object') {
          if ('$gt' in v) return actual > v.$gt;
          if ('$lte' in v) return actual <= v.$lte;
        }
        return actual === v;
      });
      const query = {
        orderBy(key, dir) { order = [key, dir === 'desc' ? -1 : 1]; return query; },
        async update(patch) {
          let updated = 0;
          for (const [id, row] of rows) {
            if (!matches(id, row)) continue;
            for (const [path, value] of Object.entries(patch)) {
              const at = path.lastIndexOf('.');
              const target = at < 0 ? row : pathOf(row, path.slice(0, at));
              if (value?.$unset) delete target[path.slice(at + 1)];
              else target[path.slice(at + 1)] = clone(value);
            }
            updated++;
          }
          return { updated };
        },
        async remove() {
          let deleted = 0;
          for (const [id, row] of rows) {
            if (matches(id, row) && rows.delete(id)) deleted++;
          }
          return { deleted };
        },
        limit(n) {
          return {
            async get() {
              let out = [];
              for (const [id, row] of rows) {
                if (matches(id, row)) out.push({ _id: id, ...clone(row) });
              }
              if (order) out.sort((a, b) => (pathOf(a, order[0]) - pathOf(b, order[0])) * order[1]);
              return { data: out.slice(0, n) };
            },
          };
        },
      };
      return query;
    },
  };
}

let transactions = Promise.resolve();
const fakeSdk = {
  SYMBOL_CURRENT_ENV: Symbol('env'),
  init: () => ({
    database: () => ({
      collection,
      command: { gt: value => ({ $gt: value }), lte: value => ({ $lte: value }), remove: () => ({ $unset: true }) },
      runTransaction(work) {
        const job = transactions.then(() => work({ collection }));
        transactions = job.catch(() => {});
        return job;
      },
      // One process, one event loop: writes go straight through, rollback is best effort.
      async startTransaction() { return { collection, async commit() {}, async rollback() {} }; },
    }),
  }),
};

const resolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  if (request === '@cloudbase/node-sdk') return request;
  return resolve.call(this, request, ...rest);
};
require.cache['@cloudbase/node-sdk'] = { id: '@cloudbase/node-sdk', filename: '@cloudbase/node-sdk', loaded: true, exports: fakeSdk };

const https = require('https');
const { EventEmitter } = require('events');

const { main, patrolTurn } = require('./index.js');
const { createMailboxServer } = require('./server.js');

async function checkHttpBody() {
  const [handleRequest] = createMailboxServer().listeners('request');
  async function* interrupted() {
    yield Buffer.from('{"op":');
    throw Object.assign(new Error('aborted'), { code: 'ECONNRESET' });
  }
  async function request(chunks) {
    const req = Readable.from(chunks);
    req.method = 'POST';
    req.headers = {};
    const res = {
      writeHead(status) { this.status = status; },
      end(body) { this.body = JSON.parse(body); },
      destroy() { this.destroyed = true; },
    };
    await handleRequest(req, res);
    return res;
  }
  const aborted = await request(interrupted());
  if (!aborted.destroyed || aborted.status) throw new Error('a truncated request must end without reaching the mailbox');
  const oversized = await request([Buffer.alloc(32769)]);
  if (oversized.status !== 413) throw new Error('oversized requests must still get 413');
  const ping = await request([Buffer.from('{"op":"ping"}')]);
  if (ping.status !== 200 || ping.body.ok !== true) throw new Error('mailbox must still accept requests after an aborted body');
  const small = JSON.stringify({ op: 'ping', note: 'é'.repeat(12500) });
  const encoded = await main({ httpMethod: 'POST', body: Buffer.from(small).toString('base64'), isBase64Encoded: true });
  if (encoded.statusCode !== 200) throw new Error('the body limit applies to decoded bytes');
  const large = JSON.stringify({ op: 'ping', note: 'é'.repeat(17000) });
  for (const [body, isBase64Encoded] of [[large, false], [Buffer.from(large).toString('base64'), true], [JSON.parse(large), false]]) {
    const out = await main({ httpMethod: 'POST', body, isBase64Encoded });
    if (out.statusCode !== 413) throw new Error('all gateway inputs must enforce the byte limit');
  }
}

async function check() {
  await checkHttpBody();
  const guestKey = 'test-guest-room-proof';
  const validSdp = 'v=0\r\na=ice-ufrag:ufrag1\r\na=ice-pwd:pwd12345678901234567890\r\na=candidate:1 1 UDP 2122260223 192.168.1.2 50000 typ host\r\n';
  let simNow = Date.parse('2026-10-18T12:00:00Z');
  let cfDayBytes = 10 * 1000 * 1000;
  let cfMonthBytes = 100 * 1000 * 1000;
  let cfMintCalls = 0;
  let cfGraphqlCalls = 0;
  let revokedUsers = [];
  let userSeq = 0;
  let failRevoke = false;
  let failGraphql = false;
  let failMint = false;
  let plantTripDuringMint = false;

  // Intercept https.request so `postJsonIpv4` tests real request construction, URL filtering, GraphQL, and /revoke.
  const origHttpsRequest = https.request;
  const realNow = Date.now;
  Date.now = () => simNow;
  https.request = (opts, cb) => {
    const req = new EventEmitter();
    let reqBody = '';
    req.write = chunk => { reqBody += String(chunk); };
    req.destroy = err => { if (err) req.emit('error', err); };
    req.end = () => {
      const res = new EventEmitter();
      const path = String(opts.path || '');
      let status = 200;
      let respText = '{}';
      if (path.endsWith('/credentials/generate-ice-servers')) {
        cfMintCalls++;
        const uname = 'cf-user-' + (++userSeq);
        if (failMint) {
          status = 500;
          respText = '{}';
        } else {
          status = 201;
          respText = JSON.stringify({
            iceServers: [
              { urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.cloudflare.com:53'] },
              {
                urls: [
                  'turn:turn.cloudflare.com:3478?transport=udp',
                  'turn:turn.cloudflare.com:53?transport=udp',
                  'turn:turn.cloudflare.com:3478?transport=tcp',
                  'turns:turn.cloudflare.com:5349?transport=tcp',
                ],
                username: uname,
                credential: 'secret-' + uname,
              },
            ],
          });
          if (plantTripDuringMint) {
            plantTripDuringMint = false;
            const row = table('rooms').get('_turn_quota');
            if (row && row.data) {
              row.data.trippedDay = new Date(simNow).toISOString().slice(0, 10);
              const extra = { u: 'already-live', exp: simNow + 600 * 1000 };
              row.data.activeUsers = Array.isArray(row.data.activeUsers) ? row.data.activeUsers.concat([extra]) : [extra];
            }
          }
        }
      } else if (path === '/client/v4/graphql') {
        cfGraphqlCalls++;
        if (failGraphql) {
          status = 500;
          respText = '{}';
        } else respText = JSON.stringify({
          data: {
            viewer: {
              accounts: [{
                month: [{ sum: { egressBytes: cfMonthBytes } }],
                day: [{ sum: { egressBytes: cfDayBytes } }],
              }],
            },
          },
        });
      } else if (path.includes('/credentials/') && path.endsWith('/revoke')) {
        if (failRevoke) {
          status = 500;
          respText = '{}';
        } else {
          const m = /\/credentials\/([^/]+)\/revoke$/.exec(path);
          if (m) revokedUsers.push(decodeURIComponent(m[1]));
          status = 204;
          respText = '';
        }
      }
      res.statusCode = status;
      setImmediate(() => {
        cb(res);
        if (respText) res.emit('data', Buffer.from(respText, 'utf8'));
        res.emit('end');
      });
    };
    return req;
  };

  try {
    process.env.TURN_KEY_ID = 'test-turn-key-id';
    process.env.TURN_KEY_SECRET = 'test-turn-key-secret';
    process.env.CF_ACCOUNT_ID = 'test-cf-account-id';
    process.env.CF_ANALYTICS_TOKEN = 'test-cf-analytics-token';

    const rawPost = async (body, headers = {}, ip = '198.51.100.1') => {
      const out = await main({
        httpMethod: 'POST',
        headers: { 'x-real-ip': ip, ...headers },
        requestContext: { sourceIp: ip },
        body: JSON.stringify(body),
        isBase64Encoded: false,
      });
      return { status: out.statusCode, headers: out.headers || {}, body: JSON.parse(out.body) };
    };
    const post = async (body, ip = '198.51.100.1') => (await rawPost(body, {}, ip)).body;

    // 1. Cross-build dead queue row cleanup & normal pairing
    const rows = table('queue');
    for (let i = 0; i < 10; i++) {
      // Inject dead rows across 10 DIFFERENT builds to verify cross-build corpse sweeping
      rows.set('old' + i + 'xxxx', { data: { build: i + ':dead', at: i, seen: 1, expireAt: 2, status: 'wait' } });
    }
    rows.set('expired-pair', { data: { expireAt: simNow - 1, status: 'gone' } });
    table('rooms').set('expired-room', { data: { expireAt: simNow - 1, joined: true } });
    const first = await post({ op: 'queue', ticket: 'live1111', build: 9, hash: 'dead', guestAuth: true });
    const guestTicket = { op: 'queue', ticket: 'live2222', build: 9, hash: 'dead', guestAuth: true };
    const [second, guestRetry] = await Promise.all([post(guestTicket), post(guestTicket)]);
    const host = await post({ op: 'queue', ticket: 'live1111', build: 9, hash: 'dead', guestAuth: true });
    const hostRetry = await post({ op: 'queue', ticket: 'live1111', build: 9, hash: 'dead', guestAuth: true });
    const other = await post({ op: 'queue', ticket: 'live3333', build: 9, hash: 'else' });
    const gone = [...Array(10).keys()].filter(i => !rows.has('old' + i + 'xxxx')).length;
    if (first.wait !== true || first.otherWaiting !== false) throw new Error('first ticket should wait alone after expired rows are swept');
    if (second.role !== 'guest' || typeof second.code !== 'string') throw new Error('second ticket should pair');
    if (host.role !== 'host' || host.code !== second.code || typeof host.key !== 'string') throw new Error('first ticket should become host with key');
    const joinedRooms = [...table('rooms').values()].filter(row => row.data.joined);
    if (guestRetry.role !== 'guest' || guestRetry.code !== second.code || guestRetry.key || joinedRooms.length !== 1) {
      throw new Error('a concurrent guest retry must return the original room with no host key or extra room');
    }
    if (hostRetry.role !== 'host' || hostRetry.code !== host.code || hostRetry.key !== host.key) {
      throw new Error('a lost host response must be recoverable using the same ticket');
    }
    if (rows.has('expired-pair') || table('rooms').has('expired-room')) throw new Error('new matches must clear abandoned matched rooms and unread tickets');
    const matchedTake = await rawPost({ op: 'take', code: second.code, guestKey: 'live2222' });
    if (matchedTake.status !== 200 || !matchedTake.body.wait) throw new Error('the matched guest can use its original ticket');
    const initialSeen = rows.get('live3333')?.data?.seen;
    const pollAgain = await post({ op: 'queue', ticket: 'live3333', build: 9, hash: 'else' });
    if (pollAgain.wait !== true || pollAgain.otherWaiting !== false) throw new Error('subsequent poll should not count its own ticket');
    if (rows.get('live3333')?.data?.seen !== initialSeen) throw new Error('rapid queue poll should throttle seen updates');
    if (gone !== 10) throw new Error('expired waits across different builds must be swept');

    // 2. Queue stuffing across builds must hit the same global cap under concurrency.
    const flood = await Promise.all(Array.from({ length: 24 }, (_, i) =>
      rawPost({ op: 'queue', ticket: 'flood_' + String(i).padStart(4, '0'), build: 100 + i, hash: 'h' + i })));
    const admitted = flood.filter(r => r.status === 200 && r.body.wait === true && r.body.otherWaiting === true);
    const denied = flood.filter(r => r.status === 429 && r.body.error === 'busy');
    if (admitted.length !== 19 || denied.length !== 5 || [...rows.values()].filter(row => row.data.status === 'wait').length !== 20) {
      throw new Error('24 concurrent requests with 19 free slots must admit 19 and reject 5');
    }
    const overflowQueue = await rawPost({ op: 'queue', ticket: 'flood_over', build: 999, hash: 'over' });
    if (overflowQueue.status !== 429 || overflowQueue.body.error !== 'busy') {
      throw new Error('21st concurrent queue waiter must be rejected with 429 busy');
    }
    // Even when queue is 20/20 full, a legitimate player matching an existing waiter's build still pairs!
    const matchWhenFull = await rawPost({ op: 'queue', ticket: 'legit_pair', build: 9, hash: 'else' });
    if (matchWhenFull.status !== 200 || matchWhenFull.body.role !== 'guest') {
      throw new Error('matching an existing waiter when queue is full must still succeed');
    }
    const freed = await rawPost({ op: 'queue', ticket: 'freed_slot', build: 999 });
    if (freed.status !== 200 || freed.body.wait !== true) throw new Error('matching must free a waiting slot');
    rows.clear();

    // A failed search leaves a live waiter. Retrying with a new ticket must not pair with it.
    await post({ op: 'queue', ticket: 'ghost1111', build: 7, hash: 'same' });
    const dropped = await post({ op: 'queue', ticket: 'ghost1111', drop: true });
    const alone = await post({ op: 'queue', ticket: 'ghost2222', build: 7, hash: 'same' });
    if (dropped.ok !== true || rows.has('ghost1111')) throw new Error('leaving the queue must remove that ticket');
    if (alone.role || alone.wait !== true) throw new Error('a new ticket must not pair with the waiter that just left');
    rows.clear();

    await post({ op: 'queue', ticket: 'retry1111', sid: 'samepage', build: 7 });
    const retry = await post({ op: 'queue', ticket: 'retry2222', sid: 'samepage', build: 7 });
    if (retry.wait !== true || retry.otherWaiting !== false) throw new Error('a lingering ticket from the same page is not another player');
    rows.clear();

    for (let i = 0; i < 30; i++) {
      rows.set('stale_' + i, { data: { at: i, seen: 1, expireAt: 2, status: 'wait' } });
    }
    rows.set('pastscan', { data: { build: 8, at: simNow, seen: simNow, expireAt: simNow + 60000, status: 'wait' } });
    const capped = await post({ op: 'queue', ticket: 'scan1111', build: 7 });
    if (capped.wait !== true || capped.otherWaiting !== undefined) throw new Error('a full scan must not claim there are no other players');
    const nextScan = await post({ op: 'queue', ticket: 'scan1111', build: 7 });
    if (nextScan.otherWaiting !== true) throw new Error('the next scan should see the player beyond the expired rows');
    rows.clear();

    // 3. Origin whitelist enforcement
    const evil = await rawPost({ op: 'ping' }, { origin: 'https://evil.example' });
    if (evil.status !== 403 || evil.headers['Access-Control-Allow-Origin']) throw new Error('evil origin should be rejected');
    const goodOrigin = await rawPost({ op: 'ping' }, { origin: 'https://moefighters.com' });
    if (goodOrigin.status !== 200 || goodOrigin.headers['Access-Control-Allow-Origin'] !== 'https://moefighters.com') throw new Error('allowed origin should pass');
    const hdslbOrigin = await rawPost({ op: 'ping' }, { origin: 'https://activity.hdslb.com' });
    if (hdslbOrigin.status !== 200 || hdslbOrigin.headers['Access-Control-Allow-Origin'] !== 'https://activity.hdslb.com') throw new Error('hdslb origin should pass');
    const biligameOrigin = await rawPost({ op: 'ping' }, { origin: 'https://game.biligame.com' });
    if (biligameOrigin.status !== 200 || biligameOrigin.headers['Access-Control-Allow-Origin'] !== 'https://game.biligame.com') throw new Error('biligame origin should pass');

    // 4. Attack simulation: Single-player `open` -> `turn` farming & fake SDP injection
    const bareTurn = await rawPost({ op: 'turn' });
    if (bareTurn.status !== 403) throw new Error('bare turn without room must be rejected');
    const opened = await post({ op: 'open', guestAuth: true });
    if ((await rawPost({ op: 'answer', code: opened.code, guestKey, sdp: validSdp })).status !== 403) throw new Error('answer before offer must be rejected');
    if ((await rawPost({ op: 'offer', code: opened.code, sdp: validSdp })).status !== 403) throw new Error('offer without key must be rejected');
    if ((await rawPost({ op: 'offer', code: opened.code, key: opened.key, sdp: 'v=0\r\nfake' })).status !== 400) {
      throw new Error('malformed SDP without candidate/ufrag/pwd must be rejected with 400');
    }
    if ((await rawPost({ op: 'turn', code: opened.code })).status !== 403) throw new Error('guest turn before join/offer must be rejected');
    // Crucial valve: Host cannot mint TURN right after `open` before any guest calls `take`!
    const prematureTurn = await rawPost({ op: 'turn', code: opened.code, key: opened.key });
    if (prematureTurn.status !== 403 || cfMintCalls !== 0) {
      throw new Error('single-player host turn before guest take must be rejected with 403');
    }
    const pollBeforeJoin = await post({ op: 'poll', code: opened.code, key: opened.key });
    if (pollBeforeJoin.joined) throw new Error('room must not be marked joined before guest takes');

    // Guest knocks via `take` -> marks room joined
    const firstTake = await post({ op: 'take', code: opened.code, guestKey });
    if (firstTake.wait !== true || firstTake.joined !== true) throw new Error('first take before offer should mark room joined');
    const pollAfterJoin = await post({ op: 'poll', code: opened.code, key: opened.key });
    if (pollAfterJoin.joined !== true) throw new Error('host poll must observe joined: true after guest take');

    // Now host turn with key passes, strips port 53, preserves UDP/TCP/TURNS, and caches credentials on room
    const hostTurn = await rawPost({ op: 'turn', code: opened.code, key: opened.key }, {}, '198.51.100.1');
    if (hostTurn.status !== 200 || cfMintCalls !== 1) throw new Error('joined host turn with key must mint once');
    const flatUrls = hostTurn.body.iceServers.flatMap(s => s.urls);
    if (flatUrls.some(u => u.includes(':53?') || u.endsWith(':53'))) {
      throw new Error('Port 53 TURN URLs must be stripped');
    }
    if (!flatUrls.includes('turn:turn.cloudflare.com:3478?transport=udp')) {
      throw new Error('UDP 3478 TURN URL must be preserved');
    }
    if (!flatUrls.includes('turn:turn.cloudflare.com:3478?transport=tcp') || !flatUrls.includes('turns:turn.cloudflare.com:5349?transport=tcp')) {
      throw new Error('TCP and TLS (turns:) TURN URLs must be preserved for VPN/proxy players');
    }

    const offers = await Promise.all([validSdp, validSdp + 'a=one\r\n'].map(sdp =>
      rawPost({ op: 'offer', code: opened.code, key: opened.key, sdp })));
    if (offers.map(r => r.status).join(',') !== '200,403') throw new Error('concurrent offers must only accept the first write');
    if ((await rawPost({ op: 'offer', code: opened.code, key: opened.key, sdp: validSdp })).status !== 403) throw new Error('second offer must be rejected');
    // Guest on the SAME IP (same Wi-Fi) gets the cached room TURN credentials without triggering a 2nd mint or hitting IP cooldown!
    const guestTurn = await rawPost({ op: 'turn', code: opened.code, guestKey }, {}, '198.51.100.1');
    if (guestTurn.status !== 200 || guestTurn.body.iceServers.length !== 2 || cfMintCalls !== 1) {
      throw new Error('guest turn after offer must reuse room cache without extra Cloudflare call');
    }
    const taken = await post({ op: 'take', code: opened.code, guestKey });
    if (taken.sdp !== validSdp) throw new Error('offer did not round-trip');
    for (const body of [
      { op: 'take', guestKey: 'different-guest' },
      { op: 'answer', sdp: validSdp },
      { op: 'turn' },
      { op: 'poll' },
    ]) {
      const denied = await rawPost({ code: opened.code, ...body });
      if (denied.status !== 403) throw new Error(body.op + ' must reject a party that only knows the room code');
    }
    const answers = await Promise.all([validSdp, validSdp + 'a=two\r\n'].map(sdp =>
      rawPost({ op: 'answer', code: opened.code, guestKey, sdp })));
    if (answers.map(r => r.status).join(',') !== '200,403') throw new Error('concurrent answers must only accept the first write');
    if ((await post({ op: 'poll', code: opened.code, key: opened.key })).sdp !== validSdp) throw new Error('the second answer must not replace the first');
    if ((await rawPost({ op: 'answer', code: opened.code, guestKey, sdp: validSdp })).status !== 403) throw new Error('second answer must be rejected');
    if ((await rawPost({ op: 'turn', code: opened.code })).status !== 403) throw new Error('guest turn after answer must be rejected');
    if ((await rawPost({ op: 'turn', code: opened.code, key: opened.key })).status !== 403) throw new Error('host turn after answer must be rejected');
    if ((await rawPost({ op: 'drop', code: opened.code })).status !== 403) throw new Error('drop without key must be rejected');
    if ((await rawPost({ op: 'drop', code: opened.code, key: opened.key })).status !== 200) throw new Error('drop with key must pass');

    const legacy = await post({ op: 'open' });
    if (!(await post({ op: 'take', code: legacy.code })).joined) throw new Error('the currently deployed client can still join');
    await post({ op: 'offer', ...legacy, sdp: validSdp });
    await post({ op: 'answer', code: legacy.code, sdp: validSdp });
    if ((await post({ op: 'poll', code: legacy.code })).sdp !== validSdp) throw new Error('legacy answer round trip failed');
    await post({ op: 'drop', ...legacy });

    // 5. Attack simulation: `open` room flood hits OPEN_MAX (30) -> 429 busy, and expired open rooms are swept
    const roomRows = table('rooms');
    for (let i = 0; i < 5; i++) {
      roomRows.set('EXP' + i, { data: { offer: '', answer: '', key: 'k', joined: false, expireAt: simNow - 1000 } });
    }
    const openResults = await Promise.all(Array.from({ length: 40 }, () => rawPost({ op: 'open' })));
    const openBatch = openResults.filter(r => r.status === 200).map(r => r.body);
    if (openBatch.length !== 30 || openResults.filter(r => r.status === 429).length !== 10) {
      throw new Error('40 concurrent opens must admit 30 and reject 10');
    }
    if ([0, 1, 2, 3, 4].some(i => roomRows.has('EXP' + i))) {
      throw new Error('expired unjoined rooms must be garbage-collected on open');
    }
    const open31 = await rawPost({ op: 'open' });
    if (open31.status !== 429 || open31.body.error !== 'busy') {
      throw new Error('31st unjoined open room must be rejected with 429 busy');
    }
    await post({ op: 'take', code: openBatch[0].code });
    const replacement = await rawPost({ op: 'open' });
    if (replacement.status !== 200) throw new Error('joining must free an open slot');
    await post({ op: 'drop', ...replacement.body });
    const afterDrop = await rawPost({ op: 'open' });
    if (afterDrop.status !== 200) throw new Error('dropping must free an open slot');
    openBatch.push(afterDrop.body);
    for (const r of openBatch) await post({ op: 'drop', code: r.code, key: r.key });

    // 6. Attack simulation: Single-IP rapid TURN farming (15s cooldown + 20/day per-IP cap)
    const attackerIp = '203.0.113.66';
    const openAndJoin = async ip => {
      const rm = await post({ op: 'open' }, ip);
      await post({ op: 'take', code: rm.code, guestKey }, ip);
      return rm;
    };
    // First mint by attackerIp succeeds
    const r1 = await openAndJoin(attackerIp);
    const t1 = await rawPost({ op: 'turn', code: r1.code, key: r1.key }, {}, attackerIp);
    if (t1.body.iceServers.length === 0 || cfMintCalls !== 2) throw new Error('first mint from attackerIp should succeed');
    // Immediate 2nd mint 2 seconds later by same attackerIp is blocked by 15s per-IP cooldown
    simNow += 2000;
    const r2 = await openAndJoin(attackerIp);
    const t2 = await rawPost({ op: 'turn', code: r2.code, key: r2.key }, {}, attackerIp);
    if (t2.body.iceServers.length !== 0 || cfMintCalls !== 2) {
      throw new Error('rapid 2nd TURN request from same IP within 15s cooldown must be blocked');
    }
    // Mint remaining 19 credentials for attackerIp spaced by 16s (total 20 for attackerIp)
    for (let i = 2; i <= 20; i++) {
      simNow += 16000;
      const rm = await openAndJoin(attackerIp);
      const tr = await rawPost({ op: 'turn', code: rm.code, key: rm.key }, {}, attackerIp);
      if (tr.body.iceServers.length === 0) throw new Error('attackerIp mint #' + i + ' after cooldown should succeed');
    }
    // 21st mint from attackerIp on the same day is blocked by TURN_IP_DAILY_MAX (20)
    simNow += 16000;
    const r21 = await openAndJoin(attackerIp);
    const t21 = await rawPost({ op: 'turn', code: r21.code, key: r21.key }, {}, attackerIp);
    if (t21.body.iceServers.length !== 0) {
      throw new Error('21st TURN mint from same IP must be blocked by TURN_IP_DAILY_MAX');
    }
    // Meanwhile, a normal player on a different IP (`198.51.100.88`) is completely unaffected!
    const normalPlayerRoom = await openAndJoin('198.51.100.88');
    const normalTurn = await rawPost({ op: 'turn', code: normalPlayerRoom.code, key: normalPlayerRoom.key }, {}, '198.51.100.88');
    if (normalTurn.body.iceServers.length === 0) {
      throw new Error('legitimate player on a different IP must not be blocked by attacker IP cap');
    }

    // 7. Attack simulation: 1 Gbps bandwidth flood triggers GraphQL Circuit Breaker + active `/revoke` + next-day recovery
    simNow += 61 * 1000; // Advance past 60s TURN_USAGE_CHECK_MS window
    cfDayBytes = 3.5 * 1000 * 1000 * 1000; // Simulate 3.5 GB traffic spike (> 2 GB spike threshold)
    cfMonthBytes = 3.6 * 1000 * 1000 * 1000;
    const mintsBeforeTrip = cfMintCalls;
    const tripRoom = await openAndJoin('198.51.100.99');
    const tripTurn = await rawPost({ op: 'turn', code: tripRoom.code, key: tripRoom.key }, {}, '198.51.100.99');
    if (tripTurn.body.iceServers.length !== 0 || cfMintCalls !== mintsBeforeTrip) {
      throw new Error('GraphQL traffic spike must trip circuit breaker and refuse new TURN credentials');
    }
    if (revokedUsers.length === 0 || !revokedUsers.includes('cf-user-' + userSeq)) {
      throw new Error('Circuit breaker trip must actively call /revoke on all unexpired TURN credentials');
    }
    // Subsequent requests on the same day short-circuit immediately without even calling GraphQL again
    const gqlBefore = cfGraphqlCalls;
    const afterTripRoom = await openAndJoin('198.51.100.100');
    const afterTripTurn = await rawPost({ op: 'turn', code: afterTripRoom.code, key: afterTripRoom.key }, {}, '198.51.100.100');
    if (afterTripTurn.body.iceServers.length !== 0 || cfGraphqlCalls !== gqlBefore) {
      throw new Error('tripped day breaker must block immediately without extra GraphQL calls');
    }

    // Advance to the next UTC day -> circuit breaker automatically recovers without touching TURN_KEY_ID!
    simNow += 24 * 3600 * 1000;
    cfDayBytes = 0;
    const nextDayRoom = await openAndJoin('198.51.100.101');
    const nextDayTurn = await rawPost({ op: 'turn', code: nextDayRoom.code, key: nextDayRoom.key }, {}, '198.51.100.101');
    if (nextDayTurn.body.iceServers.length === 0) {
      throw new Error('circuit breaker must automatically recover on the next UTC day');
    }

    // 8. Attack simulation: Monthly 800 GB cap trips for the remainder of the UTC month and auto-recovers on the 1st of next month
    simNow += 61 * 1000;
    cfDayBytes = 100 * 1000 * 1000;
    cfMonthBytes = 805 * 1000 * 1000 * 1000; // 805 GB (>= 800 GB monthly limit)
    const monthTripRoom = await openAndJoin('198.51.100.102');
    const monthTripTurn = await rawPost({ op: 'turn', code: monthTripRoom.code, key: monthTripRoom.key }, {}, '198.51.100.102');
    if (monthTripTurn.body.iceServers.length !== 0) {
      throw new Error('monthly 800GB threshold must trip circuit breaker');
    }
    // Even the next day within the SAME month (2026-10-20) stays blocked!
    simNow += 24 * 3600 * 1000;
    const sameMonthNextDay = await openAndJoin('198.51.100.103');
    const sameMonthTurn = await rawPost({ op: 'turn', code: sameMonthNextDay.code, key: sameMonthNextDay.key }, {}, '198.51.100.103');
    if (sameMonthTurn.body.iceServers.length !== 0) {
      throw new Error('tripped monthly breaker must stay tripped across days within the same UTC month');
    }
    // Roll over to next UTC month (2026-11-01) -> automatically recovers!
    simNow = Date.parse('2026-11-01T00:05:00Z');
    cfDayBytes = 0;
    cfMonthBytes = 0;
    const nextMonthRoom = await openAndJoin('198.51.100.104');
    const nextMonthTurn = await rawPost({ op: 'turn', code: nextMonthRoom.code, key: nextMonthRoom.key }, {}, '198.51.100.104');
    if (nextMonthTurn.body.iceServers.length === 0) {
      throw new Error('tripped monthly breaker must automatically recover on the 1st of the next UTC month');
    }

    // 9. Probe blip must not strip a cached credential, and must still refuse a new mint.
    simNow += 61 * 1000;
    cfDayBytes = 0;
    cfMonthBytes = 0;
    const cacheRoom = await openAndJoin('198.51.100.110');
    const cacheTurn = await rawPost({ op: 'turn', code: cacheRoom.code, key: cacheRoom.key }, {}, '198.51.100.110');
    if (cacheTurn.body.iceServers.length === 0) throw new Error('setup mint for cache must succeed');
    const mintsAtCache = cfMintCalls;
    // Room TTL is 60s, so move the clock and keep the room. Memory and checkedAt both go stale.
    simNow += 61 * 1000;
    table('rooms').get(cacheRoom.code).data.expireAt = simNow + 60 * 1000;
    const quotaRow = table('rooms').get('_turn_quota');
    failGraphql = true;
    const stillCached = await rawPost({ op: 'turn', code: cacheRoom.code, key: cacheRoom.key }, {}, '198.51.100.110');
    if (stillCached.body.iceServers.length === 0 || cfMintCalls !== mintsAtCache) {
      throw new Error('graphql blip must not strip a room that already has TURN');
    }
    const blockedNew = await openAndJoin('198.51.100.111');
    const blockedTurn = await rawPost({ op: 'turn', code: blockedNew.code, key: blockedNew.key }, {}, '198.51.100.111');
    if (blockedTurn.body.iceServers.length !== 0 || cfMintCalls !== mintsAtCache) {
      throw new Error('graphql blip must fail-closed on a new mint');
    }
    failGraphql = false;

    // 10. A room cache must not hide a usage trip, and the live username must be revoked.
    quotaRow.data.checkedAt = simNow - 61 * 1000;
    cfDayBytes = 3.5 * 1000 * 1000 * 1000;
    cfMonthBytes = 3.6 * 1000 * 1000 * 1000;
    const revokedBeforeCut = revokedUsers.length;
    const cut = await rawPost({ op: 'turn', code: cacheRoom.code, key: cacheRoom.key }, {}, '198.51.100.110');
    if (cut.body.iceServers.length !== 0 || revokedUsers.length <= revokedBeforeCut) {
      throw new Error('usage trip must refuse cached TURN and revoke the live credential');
    }

    // 11. A mint that finishes after the breaker trips must not clear trippedDay, and must revoke both sides.
    simNow += 24 * 3600 * 1000;
    cfDayBytes = 1000 * 1000;
    cfMonthBytes = 1000 * 1000;
    plantTripDuringMint = true;
    const raceRoom = await openAndJoin('198.51.100.112');
    const raceTurn = await rawPost({ op: 'turn', code: raceRoom.code, key: raceRoom.key }, {}, '198.51.100.112');
    if (raceTurn.body.iceServers.length !== 0 || !revokedUsers.includes('already-live')) {
      throw new Error('in-flight mint must revoke the new credential and any username planted during the mint');
    }
    const raced = table('rooms').get('_turn_quota');
    const racedDay = new Date(simNow).toISOString().slice(0, 10);
    if (!raced || raced.data.trippedDay !== racedDay) throw new Error('in-flight mint must not clear trippedDay');
    const stayRoom = await openAndJoin('198.51.100.113');
    const stayTurn = await rawPost({ op: 'turn', code: stayRoom.code, key: stayRoom.key }, {}, '198.51.100.113');
    if (stayTurn.body.iceServers.length !== 0 || table('rooms').get('_turn_quota').data.trippedDay !== racedDay) {
      throw new Error('trippedDay must stay set after the racing mint writes back');
    }

    // 12. Failed /revoke stays pending, including usernames past the old 30 cap, and patrol retries.
    simNow += 24 * 3600 * 1000;
    cfDayBytes = 1000 * 1000;
    cfMonthBytes = 1000 * 1000;
    const seedRoom = await openAndJoin('198.51.100.114');
    const seedTurn = await rawPost({ op: 'turn', code: seedRoom.code, key: seedRoom.key }, {}, '198.51.100.114');
    if (seedTurn.body.iceServers.length === 0) throw new Error('retry setup mint must succeed');
    const seeded = table('rooms').get('_turn_quota');
    seeded.data.activeUsers = Array.from({ length: 35 }, (_, i) => ({ u: 'bulk-' + i, exp: simNow + 600 * 1000 }));
    seeded.data.checkedAt = simNow - 61 * 1000;
    simNow += 61 * 1000;
    failRevoke = true;
    cfDayBytes = 3.5 * 1000 * 1000 * 1000;
    cfMonthBytes = 4 * 1000 * 1000 * 1000;
    const probeCount = cfGraphqlCalls;
    await Promise.all([patrolTurn(), patrolTurn()]);
    const pending = table('rooms').get('_turn_quota').data.revokePending || [];
    if (cfGraphqlCalls !== probeCount + 1 || !pending.includes('bulk-0') || !pending.includes('bulk-34')) {
      throw new Error('failed revoke must keep every live username pending');
    }
    failRevoke = false;
    await patrolTurn();
    const pendingAfter = table('rooms').get('_turn_quota').data.revokePending || [];
    if (pendingAfter.length !== 0 || !revokedUsers.includes('bulk-0') || !revokedUsers.includes('bulk-34')) {
      throw new Error('patrol must retry revoke until the pending list is empty');
    }

    // 13. A quiet sample is remembered. Unchanged egress is re-checked and not written back.
    simNow += 24 * 3600 * 1000;
    cfDayBytes = 1000;
    cfMonthBytes = 4 * 1000 * 1000 * 1000;
    const quiet = await openAndJoin('198.51.100.115');
    const quietTurn = await rawPost({ op: 'turn', code: quiet.code, key: quiet.key }, {}, '198.51.100.115');
    if (quietTurn.body.iceServers.length === 0) throw new Error('quiet mint must succeed');
    const stamped = table('rooms').get('_turn_quota').data.checkedAt;
    const gql = cfGraphqlCalls;
    await patrolTurn();
    if (cfGraphqlCalls !== gql || table('rooms').get('_turn_quota').data.checkedAt !== stamped) {
      throw new Error('patrol inside the window must not re-query usage or rewrite quota');
    }
    simNow += 61 * 1000;
    await patrolTurn();
    if (cfGraphqlCalls !== gql + 1 || table('rooms').get('_turn_quota').data.checkedAt !== stamped) {
      throw new Error('unchanged egress must be re-checked without rewriting quota');
    }
    cfDayBytes = 5000;
    simNow += 61 * 1000;
    const httpPatrol = await rawPost({ op: 'patrol' });
    if (httpPatrol.status !== 400 || table('rooms').get('_turn_quota').data.checkedAt === simNow) {
      throw new Error('only the internal timer or TURN issuance may patrol');
    }
    await patrolTurn();
    const moved = table('rooms').get('_turn_quota');
    if (moved.data.checkedAt !== simNow || moved.data.dayBytes !== 5000) {
      throw new Error('changed egress must record the new sample');
    }

    const oldConfig = {
      urls: ['turn:203.0.113.10:3478?transport=udp'],
      username: Math.floor(simNow / 1000) + 600 + ':room-TEST',
      credential: 'retired-test-credential',
    };
    const beforeLegacy = cfMintCalls;
    const legacyRoom = await openAndJoin('198.51.100.120');
    const newTurn = await rawPost({ op: 'turn', ...legacyRoom }, {}, '198.51.100.120');
    if (!newTurn.body.iceServers.length || cfMintCalls !== beforeLegacy + 1) throw new Error('Cloudflare TURN must still mint');
    table('rooms').get(legacyRoom.code).data.iceServers.unshift(oldConfig);
    await post({ op: 'offer', ...legacyRoom, sdp: validSdp });
    const legacyGuestTurn = await rawPost({ op: 'turn', code: legacyRoom.code, guestKey }, {}, '198.51.100.121');
    if (JSON.stringify(legacyGuestTurn.body.iceServers) !== JSON.stringify(newTurn.body.iceServers) || cfMintCalls !== beforeLegacy + 1) {
      throw new Error('an existing room must keep its Cloudflare credential and discard the retired relay');
    }

    failMint = true;
    const downRoom = await openAndJoin('198.51.100.130');
    table('rooms').get(downRoom.code).data.iceServers = [oldConfig];
    const beforeDown = cfMintCalls;
    const downTurn = await rawPost({ op: 'turn', ...downRoom }, {}, '198.51.100.130');
    failMint = false;
    if (downTurn.status !== 200 || cfMintCalls !== beforeDown + 1 || downTurn.body.iceServers.length !== 0) {
      throw new Error('a failed Cloudflare mint must leave the client free to use its default STUN servers');
    }

    simNow += 86400000;
    const day = new Date(simNow).toISOString().slice(0, 10);
    const legacyBucket = crypto.createHash('sha256').update('unknown:' + day).digest('hex').slice(0, 12);
    const quota = table('rooms').get('_turn_quota').data;
    const countBefore = (Number(process.env.TURN_DAILY_MAX) || 200) - 2;
    const legacyUsage = Number(process.env.TURN_IP_DAILY_MAX) || 20;
    Object.assign(quota, { day, count: countBefore, ips: { [legacyBucket]: { c: legacyUsage, t: simNow } } });
    const untrusted1 = await openAndJoin(null);
    const untrusted2 = await openAndJoin(null);
    const minted = await rawPost({ op: 'turn', ...untrusted1 }, {
      'x-real-ip': '198.51.100.50', 'x-forwarded-for': '198.51.100.50', 'x-client-ip': '198.51.100.50',
    }, null);
    const spoofed = await rawPost({ op: 'turn', ...untrusted2 }, {
      'x-real-ip': '198.51.100.51', 'x-forwarded-for': '198.51.100.51', 'x-client-ip': '198.51.100.51',
    }, null);
    const buckets = table('rooms').get('_turn_quota').data.ips;
    if (!minted.body.iceServers.length || !spoofed.body.iceServers.length || Object.keys(buckets).length !== 1 || buckets[legacyBucket]?.c !== legacyUsage) {
      throw new Error('different Web SCF rooms must mint without sharing a per-IP bucket or trusting forwarded headers');
    }
    const untrusted3 = await openAndJoin(null);
    const beforeCap = cfMintCalls;
    const cappedTurn = await rawPost({ op: 'turn', ...untrusted3 }, { 'x-forwarded-for': '198.51.100.52' }, null);
    if (cappedTurn.body.iceServers.length || cfMintCalls !== beforeCap) {
      throw new Error('Web SCF mints must still consume and respect the global daily cap');
    }
    console.log('mailbox HTTP body, pairing & all 8 security valve attack simulations ok');
  } finally {
    Date.now = realNow;
    https.request = origHttpsRequest;
  }
}

if (process.argv.includes('--check')) {
  check().catch(err => { console.error(err); process.exit(1); });
} else {
  const port = Number(process.env.PORT) || 9000;
  createMailboxServer(async event => {
    const out = await main(event);
    const headers = { ...(out.headers || {}) };
    // The CloudBase gateway writes this for loopback origins; index.js leaves it out on purpose.
    if (/^https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/.test(event.headers.origin ?? '') && !headers['Access-Control-Allow-Origin']) {
      headers['Access-Control-Allow-Origin'] = event.headers.origin;
      headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
      headers['Access-Control-Allow-Headers'] = 'Content-Type';
    }
    return { ...out, headers };
  }).listen(port, () => console.log('mailbox on http://127.0.0.1:' + port));
}
