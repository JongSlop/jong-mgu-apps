'use strict';
/** blitzer.js with a stubbed download: node test/speedcam_blitzerde/blitzer_test.js (LIVE=1: also one real request near Berlin) */
const assert = require('assert');
const path = require('path');
const A = path.join(__dirname, '..', '..', 'apps', 'speedcam_blitzerde');
const { Blitzer } = require(path.join(A, 'blitzer'));

// first answer: a trap, a cluster and a broken entry; every cluster answer: a trap and another cluster (depth cap)
let calls = 0;
const stub = () => {
    calls++;
    const n = calls;
    return Promise.resolve(Buffer.from(JSON.stringify({ pois: n === 1
        ? [{ id: 'a', lat: 52.5, lng: 13.4, type: 1, vmax: 50, address: { street: 'X' } }, { lat: 52.6, lng: 13.5, type: 1000 }, { id: 'bad', lat: 'x', lng: 1, type: 1 }]
        : [{ id: 'c' + n, lat: 52.6, lng: 13.5, type: 1, vmax: '0' }, { lat: 52.6, lng: 13.5, type: 1000 }] })));
};
const b = new Blitzer({ get: stub });
b.poll(52.5, 13.4).then((l) => {
    assert.strictEqual(calls, 4, 'clusters followed 3 levels deep, no further');
    assert.deepStrictEqual(l.map((c) => c.id), ['bz:a', 'bz:c2', 'bz:c3', 'bz:c4']);
    assert.strictEqual(l[0].limit, 50);
    assert.strictEqual(l[1].limit, null, 'vmax "0": no limit');
    assert.strictEqual(l[0].legal, 'banned', 'Germany: only with "at my own responsibility"');
    b.get = () => Promise.reject(new Error('down'));
    return b.poll(52.5, 13.4);
}).then((l) => {
    assert.strictEqual(l.length, 4, 'a failed poll keeps the last list');
    console.log('blitzer: stub checks passed');
    if (!process.env.LIVE) return null;
    return new Blitzer({ get: require(path.join(A, 'updater')).get }).poll(52.50, 13.38).then((live) => {
        assert(live.length > 0, 'live: no traps around Berlin');
        console.log('blitzer: live ' + live.length + ' traps');
    });
}).catch((e) => { console.error('FAIL', e.message); process.exit(1); });
