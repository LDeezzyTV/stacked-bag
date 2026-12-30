// Runs on Supabase. It checks who is asking itself, so the platform's own JWT check is off.
import { makeHandler } from './handler.js';
const url = Deno.env.get('SUPABASE_URL')!;
const named = (v: string) => { try { return JSON.parse(Deno.env.get(v) ?? '{}').default as string } catch { return undefined } };
const secret = named('SUPABASE_SECRET_KEYS') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const pub = named('SUPABASE_PUBLISHABLE_KEYS') ?? Deno.env.get('SUPABASE_ANON_KEY')!;
const admin = { apikey: secret, authorization: 'Bearer ' + secret, 'content-type': 'application/json' };
const ok = async (r: Response) => { if (!r.ok) throw Error(r.status + ' ' + await r.text()); return r };
const add = (table: string) => async (row: unknown) => { await ok(await fetch(`${url}/rest/v1/${table}`, { method: 'POST', headers: { ...admin, prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify(row) })) };
// A round on newer rules takes the place of one from older rules on the same day. Otherwise the first score of the day stands
const replaceOld = async (row: any) => { await ok(await fetch(`${url}/rest/v1/scores?day=eq.${row.day}&user_id=eq.${row.user_id}&version=lt.${row.version}`, { method: 'PATCH', headers: { ...admin, prefer: 'return=minimal' }, body: JSON.stringify({ ...row, created_at: new Date().toISOString() }) })) };
Deno.serve(makeHandler({
  who: async (auth: string) => { if (!auth.startsWith('Bearer ')) return null; const r = await fetch(`${url}/auth/v1/user`, { headers: { apikey: pub, authorization: auth } }); return r.ok ? (await r.json()).id as string : null },
  db: {
    hasProfile: async (id: string) => (await (await ok(await fetch(`${url}/rest/v1/profiles?id=eq.${id}&select=id`, { headers: admin }))).json()).length > 0,
    addScore: async (row: unknown) => { await replaceOld(row); await add('scores')(row) }, addTour: add('tours'), addTrio: add('trio_rounds'),
    trioBoard: async (p_day: string, p_sid: string) => (await ok(await fetch(`${url}/rest/v1/rpc/trio_board`, { method: 'POST', headers: admin, body: JSON.stringify({ p_day, p_sid }) }))).json(),
    remove: async (id: string) => { await ok(await fetch(`${url}/auth/v1/admin/users/${id}`, { method: 'DELETE', headers: admin })) }
  }
}));
