export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);

  // Always allow access to admin panel and admin API routes
  if (url.pathname.startsWith('/admin') || url.pathname.startsWith('/api/admin')) {
    return next();
  }

  if (env.SQM_KV) {
    const state = await env.SQM_KV.get('event_active');
    if (state === 'false') {
      // Block API queue/search requests when offline
      if (url.pathname.startsWith('/api/')) {
        return new Response(JSON.stringify({ error: 'Event is currently offline.' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      // Serve maintenance screen for guests
      const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="theme-color" content="#09090b" />
  <title>Event Offline</title>
  <style>
    body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px;background:#09090b;color:#f5f4f0;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;text-align:center}
    .card{background:#121216;border:1px solid #26231c;border-radius:18px;padding:36px;max-width:440px;width:100%;box-shadow:0 16px 36px rgba(0,0,0,.55)}
    .icon{font-size:42px;margin-bottom:14px;color:#d4af37}
    h1{font-size:22px;margin:0 0 10px}
    p{color:#9a968c;font-size:15px;margin:0;line-height:1.5}
  </style>
</head>
<body>
  <div class="card">
    <div class="icon">♫</div>
    <h1>Service temporarily unavailable</h1>
    <p>The event has ended or has not started yet.<br>Please check back later!</p>
  </div>
</body>
</html>`;
      return new Response(html, {
        status: 503,
        headers: { 'Content-Type': 'text/html; charset=utf-8' }
      });
    }
  }

  return next();
}
