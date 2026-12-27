import { createElement } from "react";
import ReactDOMServer from "react-dom/server";
import type { Register } from "@tanstack/react-router";
import { getSsrStatus } from "@tanstack/react-router/ssr/server";
import {
  StartServer,
  createServerEntry as createCoreServerEntry,
  createStartHandler,
  defaultStreamHandler,
  defineHandlerCallback,
} from "@tanstack/react-start/server";
import type { RequestHandler } from "@tanstack/react-start/server";

const PROD_CSP =
  "default-src 'self'; script-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";

const DEV_CSP =
  "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'";

const SECURITY_HEADERS: ReadonlyArray<readonly [string, string]> = [
  ["Content-Security-Policy", import.meta.env.DEV ? DEV_CSP : PROD_CSP],
  ["Strict-Transport-Security", "max-age=31536000"],
  ["X-Content-Type-Options", "nosniff"],
  ["Referrer-Policy", "strict-origin-when-cross-origin"],
  ["Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()"],
];

// Production pages have no client-side interactivity; emit pure static HTML with
// zero client JS or hydration scripts. Vite dev keeps streaming + HMR intact.
const staticHtmlHandler = defineHandlerCallback(({ router, responseHeaders }) => {
  try {
    router.ssr = undefined;
    const markup = ReactDOMServer.renderToString(createElement(StartServer, { router }));
    const html = markup.startsWith("<!DOCTYPE") ? markup : `<!DOCTYPE html>${markup}`;
    return new Response(html, {
      status: getSsrStatus(router),
      headers: responseHeaders,
    });
  } finally {
    router.serverSsr?.cleanup();
  }
});

const baseFetch = createStartHandler(
  import.meta.env.DEV ? defaultStreamHandler : staticHtmlHandler,
);

const fetch: RequestHandler<Register> = async (request, opts) => {
  const response = await baseFetch(request, opts);
  const headers = new Headers(response.headers);
  for (const [name, value] of SECURITY_HEADERS) {
    if (!headers.has(name)) {
      headers.set(name, value);
    }
  }
  if (response.status === 404 && !headers.has("Cache-Control")) {
    headers.set("Cache-Control", "public, max-age=60");
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};

export type ServerEntry = { fetch: RequestHandler<Register> };

export const createServerEntry: (entry: ServerEntry) => ServerEntry =
  createCoreServerEntry<Register>;

export default createServerEntry({ fetch });
