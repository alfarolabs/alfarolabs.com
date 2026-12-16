import start, { createServerEntry } from "@tanstack/react-start/server-entry";

// Cloudflare applies public/_headers only to static assets. Worker redirects
// and server-rendered pages (including 404s) need the same policy.
export default createServerEntry({
  async fetch(request, options) {
    const response = await start.fetch(request, options);
    const result = new Response(response.body, response);
    result.headers.set("Content-Security-Policy", "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'");
    result.headers.set("Strict-Transport-Security", "max-age=31536000");
    result.headers.set("X-Content-Type-Options", "nosniff");
    result.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    result.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
    return result;
  },
});
