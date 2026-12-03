export async function onRequestGet({ env }) {
  if (!env.SQM_KV) {
    return new Response(JSON.stringify({ enabled: true }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }
  const state = await env.SQM_KV.get('event_active');
  const enabled = state !== 'false';
  return new Response(JSON.stringify({ enabled }), {
    headers: { 'Content-Type': 'application/json' }
  });
}

export async function onRequestPost({ request, env }) {
  const cookie = request.headers.get('Cookie') || '';
  if (!cookie.includes('admin_session=') && !cookie.includes('session=')) {
    return new Response(JSON.stringify({ error: 'Admin login required.' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  if (!env.SQM_KV) {
    return new Response(JSON.stringify({ error: 'SQM_KV binding not configured in Cloudflare.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const body = await request.json().catch(() => ({}));
  const enabled = Boolean(body.enabled);
  await env.SQM_KV.put('event_active', enabled ? 'true' : 'false');

  return new Response(JSON.stringify({ enabled }), {
    headers: { 'Content-Type': 'application/json' }
  });
}
