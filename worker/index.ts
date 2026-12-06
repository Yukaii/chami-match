// Runs only for paths matched by `assets.run_worker_first` in wrangler.jsonc.
// Everything else is served straight from static assets with SPA fallback.
//
// /.well-known/* must not fall back to index.html: clients probing for
// manifests there (ARD, security.txt, app links, ...) would get HTML with a
// 200 and treat it as an invalid manifest instead of an absent one.
export default {
  fetch(): Response {
    return new Response("Not Found", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  },
};
