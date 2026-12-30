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
// Club levels and stamps: a tour3 run that buys them replays the same on the server
for (let seed = 0, bought = 0; !bought; seed++) { assert(seed < 40, 'never bought a level or a stamp'); const T = R.newTour('tour3-1797700000000-' + seed); R.act(T, { t: 'hire', id: T.offer[0] });
  for (let i = 0; i < 3000 && T.phase !== 'over' && T.done < 40; i++) { const p = T.phase;
    if (p === 'play') R.play(T, [best(T)], { off: i % 3 ? 0 : 5, dir: i % 4 ? 0 : 1 });
    else if (p === 'map') { const o = R.openNodes(T), w = o.find(l => ['shop', 'rest'].includes(T.map.rows[T.row + 1][l].type)); R.act(T, { t: 'node', l: w ?? o[0] }) } else if (p === 'hole') R.act(T, { t: 'claim' });
    else if (p === 'draft') R.act(T, { t: 'hire', id: T.offer[0], fire: T.crew[0] }) || R.act(T, { t: 'skip' }); else if (p === 'loot') R.act(T, { t: 'take', i: 0 });
    else if (p === 'shop') { if (R.act(T, { t: 'level', f: 'iron' })) bought++; const s = T.shop.stamps?.[0], c = s && T.bag.find(c => R.stampOk(c, s.k)); if (c && R.act(T, { t: 'stamp', i: 0, u: c.u })) bought++; R.act(T, { t: 'leave' }) }
    else if (p === 'rest') { if (R.act(T, { t: 'range', f: 'wood' })) bought++ } else if (p === 'event') T.told ? R.act(T, { t: 'leave' }) : (R.act(T, { t: 'choose', i: 0 }) || R.act(T, { t: 'choose', i: 1 }) || R.act(T, { t: 'choose', i: 2 })); }
  const back = R.replayTour(T.seed, T.moves); assert.equal(back.points, T.points); assert.equal(back.done, T.done); if (bought)
  console.log(`levels and stamps ok: ${bought} upgrades, ${T.done} holes, levels ${JSON.stringify(T.lv)}`) }

// Bump and run: near the green with only long clubs, the caddie hands you one. It never drops in, scores ×0.5, and replays the same
{ let seen = 0, holed = 0; for (let seed = 0; seed < 30; seed++) { const T = R.newTour('tour3-1797700000000-woods' + seed); T.bag = T.bag.filter(c => !R.isClub(c) || R.CARDS[c.id].yards >= 170); R.act(T, { t: 'hire', id: T.offer[0] });
  for (let i = 0; i < 3000 && T.phase !== 'over' && T.done < 8; i++) { const p = T.phase;
    if (p === 'play') { const b = T.hand.find(c => c.id === 'pitch'); if (b) { seen++; const q = R.play(T, [b.u], { off: 0, dir: 0 }); assert(q.ok && (q.zone !== 'hole' || q.by.includes('meg') || T.on === 'magnet') && (q.wet || q.xm <= .5), 'bump and run'); if (q.zone === 'green') holed++ } else R.play(T, [best(T)], {}) }
    else if (p === 'map') R.act(T, { t: 'node', l: R.openNodes(T)[0] }); else if (p === 'hole') R.act(T, { t: 'claim' }); else if (p === 'draft') R.act(T, { t: 'hire', id: T.offer[0], fire: T.crew[0] }) || R.act(T, { t: 'skip' });
    else if (p === 'loot') R.act(T, { t: 'skip' }); else if (p === 'shop') R.act(T, { t: 'leave' }); else if (p === 'rest') R.act(T, { t: 'drink' }); else if (p === 'event') T.told ? R.act(T, { t: 'leave' }) : (R.act(T, { t: 'choose', i: 1 }) || R.act(T, { t: 'choose', i: 0 })); }
  const B = R.newTour(T.seed); B.bag = B.bag.filter(c => !R.isClub(c) || R.CARDS[c.id].yards >= 170); B.moves = undefined;   // replay with the same thinned bag
  for (const m of T.moves) assert(m.t === 'hit' ? R.play(B, m.u, m).ok : m.t === 'swap' ? R.swap(B, m.u) : m.t === 'use' ? R.useCard(B, m.u) : m.t === 'back' ? R.backUp(B) : R.act(B, m), 'replay ' + m.t); assert.equal(B.points, T.points) }
  assert(seen > 10, 'no bump and run'); console.log(`bump and run ok: dealt ${seen} times, found the green ${holed}`) }
// Heat: the seed sets it, old Tours never get it, build cards only turn up from tour3
{ const H = R.newTour('tour3-1797700000000-x-h8'), Z = R.newTour('tour3-1797700000000-x'), O = R.newTour('tour2-1797700000000-x');
  assert.equal(H.heat, 8); assert.equal(H.balls, R.TOUR.balls - 1); assert.equal(H.cash, 0); assert.equal(Z.heat, 0); assert(!O.heat);
  assert(H.map.rows.flat().every(n => n.weather !== 'clear')); assert(R.cutFor(H, { type: 'hole' }) > R.cutFor(Z, { type: 'hole' }));
  const v3 = Object.keys(R.CARDS).filter(k => R.CARDS[k].v3); let old = 0; for (let i = 0; i < 200; i++) { O.row = i; old += R.cardOffer(O, 4).filter(c => v3.includes(c.id)).length } assert.equal(old, 0);
  console.log(`heat ok: ${v3.length} build cards, cut ${R.cutFor(Z, { type: 'hole' })} -> ${R.cutFor(H, { type: 'hole' })} at Heat 8`) }

// Where new visitors came from: links win, then ?from= tags, then the site that sent them, and anything unknown is 'site'
const C = await import('../js/count.js');
assert.equal(C.doorOf('?vs=p12.8742.Lo&from=reddit'), 'link'); assert.equal(C.doorOf('?party=ABCDE'), 'link');
assert.equal(C.doorOf('?from=Reddit'), 'reddit'); assert.equal(C.doorOf('?from=hn'), 'hn'); assert.equal(C.doorOf('?from=<b>'), 'site');
assert.equal(C.doorOf('', 'https://old.reddit.com/r/WebGames/'), 'reddit'); assert.equal(C.doorOf('', 'https://t.co/abc'), 'x');
assert.equal(C.doorOf('', 'https://notreddit.com/'), 'site'); assert.equal(C.doorOf('', ''), 'site'); assert.equal(C.doorOf(), 'site');
console.log('visitor tags ok');

// Pin streaks: one missed day is covered by a mulligan, two in a row aren't until you've earned another
const P = await import('../js/pin.js'), D1 = Date.parse('2026-12-01'), on = (...n) => n.map(i => new Date(D1 + i * 864e5).toISOString().slice(0, 10)), run = (d, t) => P.streakOf(on(...d), on(t)[0]);
assert.deepEqual(run([], 5), { n: 0, left: 1, saved: false }); assert.deepEqual(run([0, 1, 2], 2), { n: 3, left: 1, saved: false }); assert.deepEqual(run([0, 1, 2], 3), { n: 3, left: 1, saved: false });
assert.deepEqual(run([0, 1, 2], 4), { n: 3, left: 0, saved: true }); assert.equal(run([0, 1, 2], 5).n, 0); assert.deepEqual(run([0, 1, 3], 3), { n: 3, left: 0, saved: false }); assert.equal(run([0, 1, 3, 5], 5).n, 1);
assert.deepEqual(run([0, 1, 2, 3, 4, 5, 6], 6), { n: 7, left: 2, saved: false }); assert.deepEqual(run([0, 1, 2, 3, 4, 5, 6], 9), { n: 7, left: 0, saved: true });
const ball = ft => ({ ft }); assert.deepEqual(P.lastSay({ n: 3, beat: 2, balls: [ball(9), ball(20)] }, 4), { won: true }); assert.deepEqual(P.lastSay({ n: 3, beat: 0, balls: [ball(9), ball(20)] }, 30), { place: 3 });
assert.deepEqual(P.lastSay({ n: 2, balls: [ball(9), ball(20)] }, null), {}); assert.equal(P.lastSay({ n: 1, balls: [ball(999)] }, null), null); assert.equal(P.lastSay({ n: 1, beat: 0, balls: [] }, 4), null);
console.log('pin streaks and yesterday ok');

// The pin's hops and roll: they never touch trouble, never roll over the cup, and only change what you see
{ const n = { back: 0, run: 0, plug: 0 }; for (let i = 0; i < 40; i++) { const H = P.holeOf(new Date(Date.parse('2026-12-26') + i * 864e5).toISOString().slice(0, 10));
  for (let p = -.3; p <= .3; p += .04) for (let d = -.3; d <= .3; d += .04) { const r = P.shot(H, p * p * p * 9, d * d * d * 9), was = JSON.stringify(r), o = P.runOut(H, r); assert.equal(JSON.stringify(r), was); n[o.plug ? 'plug' : o.back ? 'back' : 'run']++;
    if (o.plug) { assert.deepEqual(o.land, r.at); continue } if (r.score === 100) continue;
    for (let k = 0; k <= 1; k += .05) { const q = o.land.map((v, j) => v + (r.at[j] - v) * k); assert(['green', 'hole', 'fairway', 'rough'].includes(R.zoneAt(H, ...q)), 'rolls through trouble'); assert(Math.hypot(q[0] - H.pin, q[1] - H.ps) * 3 > Math.min(r.ft, 1) - .01, 'rolls over the cup') } } }
  assert(n.back > 50 && n.run > 500 && n.plug > 50); console.log(`pin landings ok: ${n.run} run on, ${n.back} spin back, ${n.plug} stop dead`) }

// Leagues: codes, days left, and the one line that says where you stand
{ const nth = n => n + (['th', 'st', 'nd', 'rd'][n] || 'th'), L = (...r) => ({ rows: r.map(([name, pts, me]) => ({ name, pts, me: !!me, days: pts ? 1 : 0 })) }), line = (...r) => P.leagueLine(L(...r), nth);
  assert.equal(P.leagueCode(' efs-z7v '), 'EFSZ7V'); assert.equal(P.leagueCode('EFSZ7'), ''); assert.equal(P.leagueCode('EFSZ71'), ''); assert.equal(P.leagueCode(null), '');
  assert.equal(P.pinsLeft('2026-12-28'), 7); assert.equal(P.pinsLeft('2026-12-30'), 5); assert.equal(P.pinsLeft('2027-01-03'), 1);
  assert.match(line(['A', 0, 1]), /Just you/); assert.match(line(['B', 0], ['A', 0, 1]), /Nobody/); assert.equal(line(['A', 90, 1], ['B', 80.5]), 'You lead B by 9.50.'); assert.equal(line(['B', 90], ['C', 85], ['A', 80, 1]), "You're 3rd of 3, 10.00 behind B.");
  assert.equal(line(['B', 90], ['A', 90, 1]), "You're tied with B for the lead."); console.log('leagues ok') }

// The daily: three holes from six taps at most. The server plays the taps back and never takes a score, and every hole gives you somewhere dry to aim
{ const Q = await import('../js/trio.js'), at = i => new Date(Date.parse('2026-12-30') + i * 864e5).toISOString().slice(0, 10); assert.equal(same('../js/trio.js'), same('../supabase/functions/score/trio.js'), 'copy js/trio.js into supabase/functions/score');
  const round = (key, pick, tap) => { const st = Q.start(key), m = []; while (!st.over) { const o = pick(Q.options(st), st), t = [o.c, ...tap()]; m.push(t); const r = Q.hit(st, ...t); assert(r.last || Q.options(st).length); if (r.wet && !r.last) assert(!['water', 'out'].includes(R.zoneAt(st.hole, ...st.pos)), 'dropped in trouble') } return [st, m] };
  let wild = 0, dry = 0; for (let i = 0; i < 300; i++) { const key = at(i), H = Q.holesOf(key); assert.deepEqual(H.map(h => h.par), [3, 4, 5]); assert.equal(new Set(H.map(h => h.world)).size, 3);
    const [st] = round(key, (o, st) => { for (const x of o) { const z = R.zoneAt(st.hole, ...x.to); assert(!['water', 'out'].includes(z), 'aims at water'); if (!x.pin) z === 'fairway' ? dry++ : wild++ } return o.at(-1) }, () => [0, 0]); assert.equal(st.total, 300, key + ' perfect taps') }
  assert(dry > wild * 4); const r = R.dice('trio-test'), tap = () => [r() * .3 - .15, r() * .3 - .15], P2 = await import('../js/pin.js');
  for (let i = 0; i < 200; i++) { const [st, m] = round(at(i), o => o[Math.floor(r() * o.length)], tap); assert.equal(Q.play(at(i), JSON.parse(JSON.stringify(m))).total, st.total); const s2 = Q.start(at(i)); for (const t of m) { const H = s2.hole, x = Q.hit(s2, ...t), lay = !x.last && !x.pin, o = P2.runOut(H, x, { from: x.from, lay }); if (!o.plug) for (let k = 0; k <= 1; k += .1) assert(!['water', 'out', 'sand', 'crater', 'trees'].includes(R.zoneAt(H, ...o.land.map((v, j) => v + (x.at[j] - v) * k))), 'rolls through trouble') } }
  const rows = new Map, day = '2026-12-31', hd = makeHandler({ now: () => Date.parse('2026-12-31T15:00:00Z'), who: async () => null, db: { addTrio: async r => rows.has(r.day + r.sid) || rows.set(r.day + r.sid, r), trioBoard: async () => ({ n: rows.size }) } });
  const post = async b => { const r = await hd(new Request('https://x/score', { method: 'POST', body: JSON.stringify(b) })); return [r.status, await r.json()] }, [st, moves] = round(day, o => o[0], tap), sid = 'abcdef0123456789';
  assert.deepEqual(await post({ kind: 'trio', day, sid, moves, name: 'Lo<b>', score: 300 }), [200, { n: 1 }]); assert.equal(rows.get(day + sid).score, st.total); assert.equal(rows.get(day + sid).name, 'Lob');
  for (const bad of [{ moves: moves.slice(0, -1) }, { moves: [...moves, moves[0]] }, { moves: moves.map(m => ['putt', 0, 0]) }, { moves: moves.map(m => [m[0], 9, 0]) }, { moves: moves.map(m => [m[0], '0', 0]) }, { moves: 'x' }, { sid: 'x' }, { day: '2026-12-01' }, { day: '2027-01-09' }]) assert.equal((await post({ kind: 'trio', day, sid, moves, ...bad }))[0], 400, JSON.stringify(bad));
  assert.equal((await post(null))[0], 400); assert.equal(rows.size, 1); console.log(`daily ok: 300 days, ${dry} long shots aimed at fairway and ${wild} at rough, server gives ${st.total}`) }
