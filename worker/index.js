/* Serves /podcast/ as Markdown when a client asks for text/markdown, and as
   the normal HTML page for everyone else. All other files come straight from
   the assets layer. Same logic as worker/index.js in pp-website-main. */

/* Quality value (0 to 1) an Accept header gives a media type. Only exact
   matches count, so browsers and wildcard clients always get HTML. */
function acceptQ(accept, type) {
  for (const part of accept.toLowerCase().split(',')) {
    const [name, ...params] = part.split(';').map((s) => s.trim());
    if (name !== type) continue;
    const q = params.find((s) => s.startsWith('q='));
    const n = q ? Number.parseFloat(q.slice(2)) : 1;
    return Number.isNaN(n) ? 0 : n;
  }
  return 0;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/podcast/' || !['GET', 'HEAD'].includes(request.method)) return env.ASSETS.fetch(request);

    const accept = request.headers.get('Accept') || '';
    const md = acceptQ(accept, 'text/markdown');
    let res;
    if (md > 0 && md >= acceptQ(accept, 'text/html')) {
      const copy = await env.ASSETS.fetch(new Request(new URL('/podcast/index.md', url), request));
      if (copy.ok || copy.status === 304) res = copy;
    }
    res = res || await env.ASSETS.fetch(request);
    // Tells caches that the same address has two versions
    const out = new Response(res.body, res);
    out.headers.append('Vary', 'Accept');
    return out;
  },
};
