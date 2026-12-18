// node tools/test.mjs  checks the score server without needing a server
import assert from 'node:assert'; import { readFileSync } from 'node:fs';
import * as R from '../js/rules.js'; import { makeHandler } from '../supabase/functions/score/handler.js';
const same = f => readFileSync(new URL(f, import.meta.url), 'utf8');
assert.equal(same('../js/rules.js'), same('../supabase/functions/score/rules.js'), 'copy js/rules.js into supabase/functions/score');
const now = Date.parse('2026-12-19T15:00:00Z'), day = '2026-12-19', scores = new Map, tours = new Map, gone = [];
const h = makeHandler({ now: () => now, who: async a => ({ 'Bearer a': 'A', 'Bearer new': 'N' })[a] ?? null, db: { hasProfile: async u => u === 'A', addScore: async r => scores.has(r.day + r.user_id) || scores.set(r.day + r.user_id, r), addTour: async r => tours.set(r.seed, r), remove: async u => gone.push(u) } });
const send = async (b, t = 'a') => { const r = await h(new Request('https://x/score', { method: 'POST', headers: { authorization: 'Bearer ' + t }, body: JSON.stringify(b) })); return [r.status, await r.json()] };
const best = S => S.hand.filter(R.isClub).map(c => [R.plan(S, [c.u]), c.u]).sort((a, b) => a[0].wet - b[0].wet || a[0].miss - b[0].miss)[0][1];
const D = R.newDaily(day); while (D.phase !== 'over') D.phase === 'hole' ? R.nextDaily(D) : R.play(D, [best(D)], { off: 5, sec: 12.5 });
const T = R.newTour('tour-test'); R.act(T, { t: 'hire', id: T.offer[0] }); for (let i = 0; i < 400 && T.phase !== 'over'; i++) { if (T.done > 30) R.act(T, { t: 'quit' }); const p = T.phase; if (p === 'play') R.play(T, [best(T)]); else R.act(T, p === 'map' ? { t: 'node', l: R.openNodes(T)[0] } : p === 'hole' ? { t: 'claim' } : p === 'rest' ? { t: 'drink' } : p === 'event' ? (T.told ? { t: 'leave' } : { t: 'choose', i: R.EVENTS[T.event].picks.findLastIndex(p => !p.ok || p.ok(T)) }) : p === 'shop' ? { t: 'leave' } : { t: 'skip' }) }
assert.equal(T.phase, 'over');
assert.equal((await send({ kind: 'daily', day, version: R.VERSION, moves: D.moves }, 'nobody'))[0], 401); assert.equal((await send({ kind: 'daily', day, version: R.VERSION, moves: D.moves }, 'new'))[0], 409);
let [st, j] = await send({ kind: 'daily', day, version: R.VERSION, moves: D.moves }); assert.equal(st, 200); assert.equal(j.points, D.points); assert.equal(scores.get(day + 'A').points, D.points);
assert.equal((await send({ kind: 'daily', day, version: 1, moves: D.moves }))[0], 400);
const cheat = structuredClone(D.moves); cheat[0].sec = 900; assert.equal((await send({ kind: 'daily', day, version: R.VERSION, moves: cheat }))[0], 400);
assert.equal((await send({ kind: 'daily', day, version: R.VERSION, moves: D.moves.slice(0, -1) }))[0], 400); assert.equal((await send({ kind: 'daily', day: '2026-12-01', version: R.VERSION, moves: D.moves }))[0], 400);
[st, j] = await send({ kind: 'tour', seed: T.seed, version: R.VERSION, moves: T.moves }); assert.equal(st, 200); assert.equal(tours.get('tour-test').points, T.points);
assert.equal((await send({ kind: 'tour', seed: 'another', version: R.VERSION, moves: T.moves }))[0], 400); assert.equal((await send({ kind: 'tour', seed: T.seed, version: 0, moves: T.moves }))[0], 400);
assert.equal((await send({ kind: 'tour', seed: T.seed, version: R.VERSION, moves: [T.moves[0], { t: 'node', l: 0 }, { t: 'buyball' }] }))[0], 400);
assert.equal((await send({ kind: 'delete' }))[0], 200); assert.deepEqual(gone, ['A']);
console.log(`score server ok: daily ${D.points} points, Tour ${T.points} points over ${T.done} holes`);
// The rookie rounds: all four can be finished, the dice are fair, and the Gamble button never turns up as a real card
globalThis.document = { documentElement: { dataset: {} } }; const K = await import('../js/rookie.js'); let rolls = 0, good = 0;
for (let i = 0; i < 400; i++) { const S = K.start(1 + i % 4, ['shelly']); let g = 0; while (S.phase !== 'over') { assert(g++ < 60, 'rookie round never ends'); if (S.phase === 'hole') { K.next(S); continue } const p = R.play(S, S.plain ? [S.sel[0], 99] : [best(S)], {}); assert(p.ok, p.why); for (const d of p.dice) { rolls++; good += d.ok } if (S.plain) K.deal(S) } assert.equal(S.holes.length, 3) }
assert(Math.abs(good / rolls - .5) < .1, 'loaded dice'); assert(!Object.keys(R.CARDS).includes('gamble'));
console.log(`rookie rounds ok: ${rolls} gambles, ${Math.round(good / rolls * 100)}% good`);
