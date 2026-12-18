// Stripe calls this when somebody pays or gets their money back. Kept apart from index.ts so it can be tested anywhere.
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0 };
// Stripe signs every message with a secret only it and this function know. Anything older than five minutes is refused
export async function signed(body, header, secret, now) {
  const parts = (header || '').split(',').map(p => p.split('=')), t = parts.find(p => p[0] === 't')?.[1]; if (!/^\d+$/.test(t || '') || Math.abs(now / 1000 - t) > 300) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const want = hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(t + '.' + body))); return parts.some(p => p[0] === 'v1' && same(p[1] || '', want));
}
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export function makeHook({ secret, db, now = () => Date.now() }) {
  const say = (code, text) => new Response(JSON.stringify({ text }), { status: code, headers: { 'content-type': 'application/json' } });
  return async req => {
    if (req.method !== 'POST') return say(405, 'POST only'); if (!secret) return say(503, 'The pass is not on sale yet');
    const body = await req.text(); if (body.length > 2e5 || !await signed(body, req.headers.get('stripe-signature'), secret, now())) return say(400, 'bad signature');
    let e; try { e = JSON.parse(body) } catch { return say(400, 'bad message') } const o = e.data?.object || {};
    try {
      if (['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(e.type) && o.payment_status === 'paid' && o.mode === 'payment') {
        if (!UUID.test(o.client_reference_id || '')) { console.warn('Paid, but no player attached. Refund or add by hand:', o.id); return say(200, 'no player') }
        return say(200, await db.give(o.client_reference_id, o.payment_intent || o.id) ? 'pass given' : 'player not found');
      }
      if ((e.type === 'charge.refunded' && o.refunded === true) || e.type === 'charge.dispute.created') { if (typeof o.payment_intent === 'string') await db.take(o.payment_intent); return say(200, 'pass removed') }
      return say(200, 'nothing to do');
    } catch (x) { console.error(x); return say(500, 'try again') }   // Stripe sends it again later
  };
}
