// Runs on Supabase. Stripe can't log in, so the platform's JWT check is off and every message's signature is checked instead.
import { makeHook } from './handler.js';
const url = Deno.env.get('SUPABASE_URL')!;
const named = (v: string) => { try { return JSON.parse(Deno.env.get(v) ?? '{}').default as string } catch { return undefined } };
const secret = named('SUPABASE_SECRET_KEYS') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const admin = { apikey: secret, authorization: 'Bearer ' + secret, 'content-type': 'application/json' };
Deno.serve(makeHook({
  secret: Deno.env.get('STRIPE_WEBHOOK_SECRET'),
  db: {
    give: async (user_id: string, payment: string) => {
      const r = await fetch(`${url}/rest/v1/passes`, { method: 'POST', headers: { ...admin, prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify({ user_id, payment }) });
      if (r.ok) return true; const t = await r.text(); if (t.includes('23503')) { console.warn('Paid, but that account is gone:', payment); return false } throw Error(r.status + ' ' + t);
    },
    take: async (payment: string) => { const r = await fetch(`${url}/rest/v1/passes?payment=eq.${encodeURIComponent(payment)}`, { method: 'DELETE', headers: { ...admin, prefer: 'return=minimal' } }); if (!r.ok) throw Error(r.status + ' ' + await r.text()) }
  }
}));
