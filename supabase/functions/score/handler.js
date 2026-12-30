// Checks a finished round by replaying every move, then saves it. Also deletes accounts.
// who, db and now are passed in so this can be tested without a server.
import { replay, replayTour, toPar, VERSION } from './rules.js';
import { play } from './trio.js';

const CORS = {'access-control-allow-origin':'*','access-control-allow-headers':'authorization, x-client-info, apikey, content-type, x-supabase-api-version','access-control-allow-methods':'POST, OPTIONS'};
const reply = (status, body) => new Response(JSON.stringify(body), {status, headers:{...CORS,'content-type':'application/json'}});
const SQ = ['⬜','🟩','🟦','🟪','🟧','💎'];
const OLD = 'The game was updated since that round, so it can\'t go on the board.';
// "Today" depends on the player's clock, so allow a day either side
const open = (day, now) => /^\d{4}-\d{2}-\d{2}$/.test(day) && Math.abs(Date.parse(day + 'T12:00:00Z') - now) < 38 * 36e5;

export function makeHandler({ who, db, now = () => Date.now() }) {
  return async req => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
    if (req.method !== 'POST') return reply(405, { error: 'Not allowed.' });
    try {
      const text = await req.text(); if (text.length > 400000) return reply(413, { error: 'That round is too big to check.' });
      let b; try { b = JSON.parse(text) } catch { return reply(400, { error: 'That did not come through. Try again.' }) } if (!b || typeof b !== 'object') return reply(400, { error: 'That did not come through. Try again.' });
      // The daily's three holes need no account, like the pin. Only the taps come up: the holes and the score are worked out here. Your first round of the day stands
      if (b.kind === 'trio') {
        if (!open(b.day, now())) return reply(400, { error: 'That daily has closed.' });
        if (typeof b.sid !== 'string' || !/^[a-z0-9]{8,40}$/i.test(b.sid)) return reply(400, { error: 'That did not come through. Try again.' });
        let st; try { st = play(b.day, b.moves); if (!st.over) throw 0 } catch { return reply(400, { error: 'That round does not add up, so it was not saved.' }) }
        const name = String(b.name || '').replace(/[^A-Za-z0-9 '_-]/g, '').trim().slice(0, 16) || null;
        await db.addTrio({ day: b.day, sid: b.sid, name, score: st.total, fts: st.done.map(h => h.ft), moves: b.moves });
        return reply(200, await db.trioBoard(b.day, b.sid));
      }
      const user = await who(req.headers.get('authorization') || ''); if (!user) return reply(401, { error: 'Log in again to save your score.' });
      if (b.kind === 'delete') { await db.remove(user); return reply(200, { ok: true }) }
      if (!await db.hasProfile(user)) return reply(409, { error: 'Pick a player name first.' });
      if (b.kind === 'daily') {
        if (!open(b.day, now())) return reply(400, { error: 'That daily has closed.' });
        if (b.version !== VERSION) return reply(400, { error: OLD });
        let S; try { S = replay(b.day, b.moves) } catch { return reply(400, { error: 'That round does not add up, so it was not saved.' }) }
        await db.addScore({ day: b.day, user_id: user, points: S.points, to_par: toPar(S), version: VERSION, grid: S.holes.map(h => h.log.map(l => l.tier < 0 ? (l.zone === 'out' ? '🟥' : '💦') : SQ[l.tier]).join('')).join('\n') });
        return reply(200, { ok: true, points: S.points });
      }
      if (b.kind === 'tour') {
        if (b.version !== VERSION) return reply(400, { error: OLD });
        let S; try { S = replayTour(b.seed, b.moves) } catch { return reply(400, { error: 'That Tour does not add up, so it was not saved.' }) }
        if (S.done) await db.addTour({ user_id: user, seed: b.seed, points: S.points, version: VERSION, holes: S.done, courses: S.act, crew: S.crew });
        return reply(200, { ok: true, points: S.points });
      }
      return reply(400, { error: 'Nothing to do.' });
    } catch (e) { console.error(e); return reply(500, { error: 'Something broke on our end. Try again in a minute.' }) }
  };
}
