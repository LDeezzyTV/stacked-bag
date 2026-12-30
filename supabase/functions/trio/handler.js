// The daily's three holes. No account needed, like the pin. Only the taps come up: the holes and the score are worked out here, and your first round of the day stands.
// db and now are passed in so this can be tested without a server.
import { play } from '../../../js/trio.js';

const CORS = {'access-control-allow-origin':'*','access-control-allow-headers':'authorization, x-client-info, apikey, content-type','access-control-allow-methods':'POST, OPTIONS'};
const reply = (status, body) => new Response(JSON.stringify(body), {status, headers:{...CORS,'content-type':'application/json'}}), no = m => reply(400, { error: m });
// "Today" depends on the player's clock, so allow a day either side
const open = (day, now) => /^\d{4}-\d{2}-\d{2}$/.test(day) && Math.abs(Date.parse(day + 'T12:00:00Z') - now) < 38 * 36e5;

export function makeHandler({ db, now = () => Date.now() }) {
  return async req => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
    if (req.method !== 'POST') return reply(405, { error: 'Not allowed.' });
    try {
      const text = await req.text(); if (text.length > 4000) return reply(413, { error: 'That round is too big to check.' });
      let b; try { b = JSON.parse(text) } catch {} if (!b || typeof b.sid !== 'string' || !/^[a-z0-9]{8,40}$/i.test(b.sid)) return no('That did not come through. Try again.');
      if (!open(b.day, now())) return no('That daily has closed.');
      let st; try { st = play(b.day, b.moves); if (!st.over) throw 0 } catch { return no('That round does not add up, so it was not saved.') }
      const name = String(b.name || '').replace(/[^A-Za-z0-9 '_-]/g, '').trim().slice(0, 16) || null;
      await db.addTrio({ day: b.day, sid: b.sid, name, score: st.total, fts: st.done.map(h => h.ft), moves: b.moves });
      return reply(200, await db.trioBoard(b.day, b.sid));
    } catch (e) { console.error(e); return reply(500, { error: 'Something broke on our end. Try again in a minute.' }) }
  };
}
