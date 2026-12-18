// Runs on Supabase. It checks who is asking itself, so the platform's own JWT check is off.
import { makeHandler } from './handler.js';
const url = Deno.env.get('SUPABASE_URL')!;
const named = (v: string) => { try { return JSON.parse(Deno.env.get(v) ?? '{}').default as string } catch { return undefined } };
const secret = named('SUPABASE_SECRET_KEYS') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const pub = named('SUPABASE_PUBLISHABLE_KEYS') ?? Deno.env.get('SUPABASE_ANON_KEY')!;
const admin = { apikey: secret, authorization: 'Bearer ' + secret, 'content-type': 'application/json' };
const ok = async (r: Response) => { if (!r.ok) throw Error(r.status + ' ' + await r.text()); return r };
const add = (table: string) => async (row: unknown) => { await ok(await fetch(`${url}/rest/v1/${table}`, { method: 'POST', headers: { ...admin, prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify(row) })) };
Deno.serve(makeHandler({
  who: async (auth: string) => { if (!auth.startsWith('Bearer ')) return null; const r = await fetch(`${url}/auth/v1/user`, { headers: { apikey: pub, authorization: auth } }); return r.ok ? (await r.json()).id as string : null },
  db: {
    hasProfile: async (id: string) => (await (await ok(await fetch(`${url}/rest/v1/profiles?id=eq.${id}&select=id`, { headers: admin }))).json()).length > 0,
    addScore: add('scores'), addTour: add('tours'),
    remove: async (id: string) => { await ok(await fetch(`${url}/auth/v1/admin/users/${id}`, { method: 'DELETE', headers: admin })) }
  }
}));
