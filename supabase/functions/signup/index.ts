import { createClient } from 'npm:@supabase/supabase-js@2';

// Creates a MindVault account that is ready to use right away (no confirmation email),
// then reports the sign-up and its affiliate code to Lighthouse, which shares this database.
// Deploy with JWT verification OFF: people who sign up have no session yet.
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  let body: any = {};
  try { body = await req.json(); } catch { return json({ error: 'Bad request' }, 400); }
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  const name = String(body.name || '').trim().slice(0, 80);
  const code = String(body.ref || '').trim().toUpperCase();
  const affiliate = /^[A-Z0-9_-]{2,40}$/.test(code) ? code : null;
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 254) return json({ error: 'Enter a valid email.' }, 400);
  if (password.length < 6 || password.length > 72) return json({ error: 'Password needs at least 6 characters.' }, 400);
  if (!name) return json({ error: 'Please enter your name.' }, 400);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name } });
  if (error) {
    const m = (error.message || '').toLowerCase();
    if (m.includes('already') || (error as any).code === 'email_exists') return json({ error: 'already registered' }, 409);
    return json({ error: error.message || 'Could not create account' }, 400);
  }

  // The account exists by now, so a Lighthouse problem is logged and never fails the sign-up.
  try {
    const { error: lh } = await admin.rpc('lh_ingest', { app: 'mindvault', event: {
      id: 'signup-' + data.user.id, type: 'user.signed_up', at: data.user.created_at,
      data: { user_id: data.user.id, name, email, affiliate },
    } });
    if (lh) console.error('Lighthouse sign-up not recorded:', data.user.id, lh.message);
  } catch (e) { console.error('Lighthouse sign-up not recorded:', data.user.id, e); }
  return json({ ok: true });
});
