# Alfaro Labs

React 19 + TanStack Start + Vite site on Cloudflare Workers (`/`, `/services`, `/software`, `/hardware`, `/show`).

- Gate: `npm run check` (runs `typecheck`, `lint:contracts`, `build`, `smoke`, `smoke:preview`).
- Dev: `npm run dev`.
- Do not hand-edit `src/routeTree.gen.ts` or run `wrangler deploy` locally (`main` deploys via CI).
