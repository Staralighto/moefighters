import assert from 'node:assert/strict';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

if (!isMainThread) {
  const disk = new Map(workerData.disk);
  globalThis.localStorage = {
    get length() { return disk.size; }, key: i => [...disk.keys()][i] ?? null,
    getItem: k => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, v),
  };
  globalThis.location = { hostname: 'www.bilibili.com', search: '' };
  let cloud = workerData.cloud;
  let writes = {};
  let removed = [];
  let redirect;
  let partialRemove;
  globalThis.toy = {
    async getCloudStorage(keys) {
      if (!cloud) throw new Error('offline');
      return keys ? Object.fromEntries(keys.filter(k => k in cloud).map(k => [k, cloud[k]])) : { ...cloud };
    },
    async setCloudStorage(items) {
      if (redirect) { cloud = redirect; redirect = undefined; }
      assert.ok(new Set([...Object.keys(cloud), ...Object.keys(items)]).size <= 128);
      cloud = { ...cloud, ...items };
      Object.assign(writes, items);
    },
    async removeCloudStorage(keys) {
      for (const key of keys) {
        delete cloud[key];
        removed.push(key);
        if (partialRemove) { partialRemove = false; throw new Error('interrupted remove'); }
      }
    },
  };
  const cloudSession = await import('../src/save/cloudSession.ts');
  await cloudSession.prepareToyCloud();
  await import('../src/game/game.ts');
  await import('../src/save/sections.ts');
  await import('../src/save/inventory.ts');
  await import('../src/tasks/progress.ts');
  await import('../src/story/progress.ts');
  const { earn, earnRewards, shards, spend } = await import('../src/save/wallet.ts');
  const { readBest, writeBest } = await import('../src/ui/challenge.ts');
  const { recordClear, readStamps } = await import('../src/ui/stamps.ts');
  const { guestSave } = await import('../src/save/guestSave.ts');
  const { syncCloud } = await import('../src/save/cloud.ts');
  const { readMusouRecords } = await import('../src/musou/records.ts');

  async function seedFullProgress() {
    const { PUBLIC_ROSTER } = await import('../src/data/characters.ts');
    const { ITEMS } = await import('../src/shop/catalog.ts');
    const { ALBUMS, TASKS } = await import('../src/tasks/defs.ts');
    const { ALL_STAGES } = await import('../src/story/chapters.ts');
    const { RELICS } = await import('../src/cards/relics.ts');
    const { MAX_DIFFICULTY } = await import('../src/cards/run.ts');
    const { planCloudMerge } = await import('../src/save/registry.ts');
    const ids = PUBLIC_ROSTER.map(c => c.id);
    const match = { kind: 'team', win: true, diff: 2, mine: ids, foes: ids };
    const sections = {
      inventory: { owned: ITEMS.filter(item => !item.base).map(item => item.id), flags: ['gift-finale'] },
      stamps: Object.fromEntries(ids.map(id => [id, { d: 2, rank: 'S' }])),
      tasks: {
        p: Object.fromEntries(TASKS.filter(task => !task.distinct).map(task => [task.id, task.goal])),
        s: Object.fromEntries(TASKS.filter(task => task.distinct).map(task => [task.id, task.distinct(match).slice(0, task.goal)])),
        c: [...TASKS.map(task => task.id), ...ALBUMS.map(album => `album:${album.id}`)],
      },
      story: { done: Object.fromEntries(ALL_STAGES.map(stage => [stage.id, 7])) },
      radio: { unlocked: MAX_DIFFICULTY, collected: RELICS.map(relic => relic.id) },
    };
    const apply = planCloudMerge(Object.fromEntries(Object.entries(sections).map(([id, data]) => [id, { v: 1, data }])));
    assert.ok(apply?.());
  }

  function reply(extra = {}) {
    parentPort.postMessage({ ...extra, cloud, writes, removed, disk: [...disk], balance: shards(), stamps: Object.keys(readStamps()).sort(),
      scope: cloudSession.toyCloud?.profile, best: readBest('brawl'), musou: readMusouRecords() });
    writes = {};
    removed = [];
  }

  parentPort.on('message', async action => {
    if (action.cloud) cloud = { ...action.cloud };
    redirect = action.redirect;
    partialRemove = action.partialRemove;
    if (action.full) await seedFullProgress();
    if (action.earn) assert.ok(earn(action.earn));
    if (action.reward) assert.ok(earnRewards([['task:best:first', action.reward]]));
    if (action.buy) assert.ok(spend(action.buy, 'frame:gold'));
    if (action.stamp) recordClear(action.stamp, 2, 'S');
    if (action.best) writeBest('brawl', action.best);
    let error, imported;
    try {
      if (action.import) imported = await guestSave()?.();
      if (action.sync) await syncCloud(cloudSession.toyCloud);
    } catch (reason) { error = reason.constructor.name; }
    reply({ error, imported });
  });
  reply();
} else {
  const workers = [];
  function receive(worker) {
    return new Promise((resolve, reject) => {
      worker.once('error', reject);
      worker.once('message', result => { worker.off('error', reject); resolve(result); });
    });
  }
  async function device(cloud, disk = []) {
    const worker = new Worker(new URL(import.meta.url), { workerData: { cloud, disk } });
    workers.push(worker);
    const boot = await receive(worker);
    return { boot, close: () => worker.terminate(), async run(action) {
      const result = receive(worker);
      worker.postMessage(action);
      return result;
    } };
  }

  function legacyWallet(balance) {
    const payload = JSON.stringify({ wallet: { v: 1, data: { shards: balance, earned: balance, updated: 1 } } });
    let hash = 2166136261;
    for (const ch of payload) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
    return { mf_save: JSON.stringify({ v: 1, n: 1, hash: hash >>> 0 }), mf_save_0: payload };
  }

  try {
    const offline = await device(null);
    const guest = await offline.run({ earn: 5 });
    const reopened = await device(legacyWallet(1000), guest.disk);
    assert.equal((await reopened.run({ sync: true })).balance, 1000, 'unbound offline progress requires a choice');
    const adopted = await reopened.run({ import: true, sync: true });
    assert.equal(adopted.imported, true);
    assert.equal(adopted.balance, 1005, 'a fresh device restarted after offline play keeps the old cloud balance and the offline gain');
    assert.equal((await reopened.run({ import: true, sync: true })).balance, 1005, 'retrying migration does not pay twice');

    const oldPage = await device(null);
    const initialGuest = await oldPage.run({ earn: 5 });
    const claimed = await device({}, initialGuest.disk);
    const initialImport = await claimed.run({ import: true, sync: true });
    assert.equal(initialImport.balance, 5);
    const late = await oldPage.run({ earn: 900, stamp: 'tomori' });
    const before = new Map(initialGuest.disk);
    const lateWrites = late.disk.filter(([key, value]) => before.get(key) !== value);
    const sharedDisk = [...new Map([...initialImport.disk, ...lateWrites])];

    const unrelated = await device({}, sharedDisk);
    const untouched = await unrelated.run({ import: true, sync: true });
    assert.equal(untouched.imported, undefined, 'another account cannot claim an archived guest save');
    assert.equal(untouched.balance, 0);
    assert.deepEqual(untouched.stamps, []);

    const claimingAccount = await device(initialImport.cloud, untouched.disk);
    const recoveredGuest = await claimingAccount.run({ sync: true });
    assert.equal(recoveredGuest.balance, 905, 'the original account recovers the 900 earned in a still-open guest tab');
    assert.deepEqual(recoveredGuest.stamps, ['tomori']);
    assert.equal((await claimingAccount.run({ sync: true })).balance, 905, 'repeated scans do not pay the archived gain twice');
    const guestRestore = await device(recoveredGuest.cloud);
    assert.equal((await guestRestore.run({ sync: true })).balance, 905, 'the recovered guest progress reaches the cloud');

    const a = await device({});
    const seed = await a.run({ earn: 100, sync: true });
    const b = await device(seed.cloud);
    await b.run({ sync: true });
    await b.run({ earn: 900 });
    // Start both saves from the same server snapshot. They can finish in either order.
    const shared = b.boot.cloud;
    const [first, second] = await Promise.all([
      a.run({ cloud: shared, earn: 5, reward: 20, buy: 25, stamp: 'tomori', best: 12, sync: true }),
      b.run({ cloud: shared, reward: 20, buy: 25, stamp: 'anon', sync: true }),
    ]);
    assert.equal(first.error, undefined);
    assert.equal(second.error, undefined);
    const merged = { ...shared, ...first.writes, ...second.writes };
    for (const key of [...first.removed, ...second.removed]) delete merged[key];
    const reader = await device(merged);
    const restored = await reader.run({ sync: true });
    assert.deepEqual(restored.stamps, ['anon', 'tomori'], 'both simultaneous snapshots survive a fresh-device restore');
    assert.equal(restored.best, 12, 'a fresh device can restore its best record without cookies');
    assert.equal(restored.balance, 1000, 'both earnings survive, with one charge and one reward for matching IDs');
    assert.equal((await b.run({ cloud: { ...shared, ...first.writes }, sync: true })).balance, 1000,
      'a later sequential merge also keeps the offline gains from both devices');

    const other = await device({});
    const otherAccount = await other.run({ earn: 30, stamp: 'anon', sync: true });
    const blocked = await a.run({ cloud: otherAccount.cloud, sync: true });
    assert.equal(blocked.error, 'CloudAccountError');
    assert.deepEqual(blocked.writes, {}, 'a running session cannot write cached progress into another account');

    const switched = await device(otherAccount.cloud, first.disk);
    const restoredOther = await switched.run({ sync: true });
    assert.notEqual(restoredOther.scope, first.scope);
    assert.equal(restoredOther.balance, 30);
    assert.equal(restoredOther.best, 0);
    assert.deepEqual(restoredOther.stamps, ['anon'], 'reopening the same browser under another account loads only that account');
    const back = await device(merged, restoredOther.disk);
    assert.equal((await back.run({ sync: true })).balance, 1000, 'switching back retains the original account profile');

    const midWrite = await a.run({ cloud: merged, redirect: otherAccount.cloud, earn: 10, sync: true });
    assert.equal(midWrite.error, 'CloudAccountError', 'a switch during upload fails the write confirmation');
    const afterRace = await device(midWrite.cloud, restoredOther.disk);
    const verify = await afterRace.run({ sync: true });
    assert.equal(verify.balance, 30);
    assert.deepEqual(verify.stamps, ['anon'], 'unlinked content from an interrupted account switch cannot become another account’s save');

    const full = { ...merged };
    for (let n = Object.keys(full).length; n < 128; n++) full[`occupied_${n}`] = 'value';
    const atCapacity = await device(full);
    const readOnly = await atCapacity.run({ sync: true });
    assert.equal(readOnly.balance, 1000, 'even a new device can restore at full cloud capacity');
    const pending = await atCapacity.run({ earn: 1, sync: true });
    assert.equal(pending.error, 'CloudCapacityError');
    assert.deepEqual(pending.writes, {});
    const availableAgain = await device(merged, pending.disk);
    assert.equal((await availableAgain.run({ sync: true })).balance, 1001, 'progress kept during read-only recovery uploads when space is available');

    const oldRecord = { rank: 'S', kills: 500, bosses: 10, streak: 20, level: 12, clear: true };
    const legacyMusou = await device({}, [['mf.musou.records.v1', JSON.stringify({ tomori: oldRecord })]]);
    assert.deepEqual(legacyMusou.boot.musou, {});
    const localRecord = await legacyMusou.run({ import: true, sync: true });
    assert.equal(localRecord.imported, true, 'a standalone legacy Sound Rush record offers migration');
    assert.deepEqual(localRecord.musou, { tomori: oldRecord });
    const sameBrowser = await device(localRecord.cloud, localRecord.disk);
    assert.deepEqual(sameBrowser.boot.musou, { tomori: oldRecord }, 'Sound Rush record survives a reopen');
    const freshBrowser = await device(localRecord.cloud);
    assert.deepEqual((await freshBrowser.run({ sync: true })).musou, {}, 'Sound Rush stays local');

    let cloud = {};
    for (let i = 1; i <= 10; i++) {
      const fresh = await device(cloud);
      const saved = await fresh.run({ full: i === 1, earn: 5, sync: true });
      assert.equal(saved.error, undefined, `full save remains writable after ${i} clean installations`);
      assert.equal(saved.balance, 5 * i);
      assert.ok(Object.keys(saved.cloud).length < 32, 'retired full snapshots are reclaimed');
      cloud = saved.cloud;
      await fresh.close();
    }

    const interrupted = await device(cloud);
    const partial = await interrupted.run({ earn: 5, partialRemove: true, sync: true });
    assert.equal(partial.error, 'Error');
    const afterPartial = await device(partial.cloud);
    const recovered = await afterPartial.run({ sync: true });
    assert.equal(recovered.error, undefined);
    assert.equal(recovered.balance, 55, 'new snapshot survives an interrupted cleanup');
    assert.ok(Object.keys(recovered.cloud).length < Object.keys(partial.cloud).length, 'cleanup resumes from verified cover data');
    console.log('Toy save regression ok');
  } finally {
    await Promise.all(workers.map(worker => worker.terminate()));
  }
}
