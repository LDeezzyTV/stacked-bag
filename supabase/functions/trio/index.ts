// Runs on Supabase. Players don't log in for the daily, so the platform's own JWT check is off.
import { makeHandler } from './handler.js';
const url = Deno.env.get('SUPABASE_URL')!;
const secret = (() => { try { return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default } catch { return undefined } })() ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const headers = { apikey: secret, authorization: 'Bearer ' + secret, 'content-type': 'application/json' };
const post = async (path: string, body: unknown, prefer = '') => { const r = await fetch(`${url}/rest/v1/${path}`, { method: 'POST', headers: { ...headers, prefer }, body: JSON.stringify(body) }); if (!r.ok) throw Error(r.status + ' ' + await r.text()); return r };
Deno.serve(makeHandler({ db: {
  addTrio: async (row: unknown) => { await post('trio_rounds', row, 'resolution=ignore-duplicates,return=minimal') },
  trioBoard: async (p_day: string, p_sid: string) => (await post('rpc/trio_board', { p_day, p_sid })).json(),
} }));
