'use strict';
/**
 * blitzer.js - live mobile speed traps in Germany from the blitzer.de map, on top of the offline packs.
 *
 * The endpoint is the one the blitzer.de web map reads (undocumented, no contract): a box around the car, mobile trap
 * types only. Clusters (type >= 1000) are asked again with a smaller box around them, capped. A failed poll keeps the
 * last list until it is STALE_MS old. Each poll sends a box around the car's position to blitzer.de.
 *
 *   const b = new Blitzer({ get, log });
 *   b.poll(lat, lon)   -> Promise of the list; b.list: cameras in the shape of Packs.cameras()
 * Plain Node 8.
 */
const URL = 'https://www.blitzer.de/karte/api/markers';
const TYPES = '1,2,3,4,5,6,7';          // mobile traps; 7 = "partly fixed" (trailers)
const RADIUS_KM = 15;
const MAX_DEPTH = 3;
const MAX_REQUESTS = 10;
const STALE_MS = 30 * 60 * 1000;
const KM_PER_DEG = 111.32;

function box(lat, lon, km) {
    const dLat = km / KM_PER_DEG, dLon = km / (KM_PER_DEG * Math.cos(lat * Math.PI / 180));
    return [lat - dLat, lon - dLon, lat + dLat, lon + dLon].map((v) => v.toFixed(5)).join(',');
}

function toCamera(p) {
    const v = Number(p.vmax);
    return { id: 'bz:' + p.id, lat: Number(p.lat), lon: Number(p.lng), limit: v > 0 ? v : null,
        label: (p.address && p.address.street) || 'Blitzer', dir: null, pack: 'de', iso: 'DE', units: 'kmh', legal: 'banned' };
}

class Blitzer {
    constructor(o) {
        this.get = o.get;
        this.log = o.log || { info: () => {}, warn: () => {} };
        this.list = [];
        this.t = 0;
        this.center = null;
    }

    poll(lat, lon) {
        const st = { n: 0, seen: {}, out: [] };
        const area = (la, lo, km, depth) => {
            if (st.n >= MAX_REQUESTS) return Promise.resolve();
            st.n++;
            return this.get(URL + '?type=' + TYPES + '&box=' + box(la, lo, km) + '&z=18', 15000).then((buf) => {
                const pois = JSON.parse(buf.toString('utf8')).pois;
                // one after another: the car's connection is slow, and the cap counts in order
                return (Array.isArray(pois) ? pois : []).reduce((p, poi) => p.then(() => {
                    if (poi.type === 'cluster' || Number(poi.type) >= 1000) {
                        return depth < MAX_DEPTH ? area(Number(poi.lat), Number(poi.lng), Math.max(km / 4, 0.5), depth + 1) : null;
                    }
                    const c = toCamera(poi);
                    if (typeof c.lat !== 'number' || isNaN(c.lat) || isNaN(c.lon) || st.seen[c.id]) return null;
                    st.seen[c.id] = 1;
                    st.out.push(c);
                    return null;
                }), Promise.resolve());
            });
        };
        return area(lat, lon, RADIUS_KM, 0).then(() => {
            this.list = st.out;
            this.t = Date.now();
            this.center = { lat, lon };
            this.log.info('blitzer: ' + st.out.length + ' traps (' + st.n + ' requests)');
            return this.list;
        }, (e) => {
            this.log.warn('blitzer: ' + e.message);
            if (Date.now() - this.t > STALE_MS) this.list = [];
            return this.list;
        });
    }
}

module.exports = { Blitzer, box, toCamera };
