// Mechanically enforces repository code, CSS, asset, and automation contracts
// that previously lived only as unstructured agent prose.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const failures = [];
const fail = (file, msg) => failures.push(`${file}: ${msg}`);

function walk(dir, predicate) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, predicate));
    else if (predicate(full)) out.push(full);
  }
  return out;
}

// 1. TypeScript & React contracts (src/)
const tsFiles = walk("src", (f) => /\.(ts|tsx)$/.test(f) && !f.endsWith("routeTree.gen.ts"));
const bookingHosts = /\b(cal\.com|calendly\.com|savvycal\.com|acuityscheduling\.com|meetings\.hubspot\.com)\b/i;

for (const file of tsFiles) {
  const src = readFileSync(file, "utf8");
  if (/(?::\s*any\b|\bas\s+any\b|<any>)/.test(src)) {
    fail(file, "explicit `any` is forbidden by strict TypeScript contract");
  }
  if (/@ts-(?:ignore|expect-error|nocheck)\b/.test(src)) {
    fail(file, "TypeScript suppression comments (@ts-ignore/@ts-expect-error/@ts-nocheck) are forbidden");
  }
  if (/\bas\s+(?:Line|ExternalHref|LogoSrc)\b/.test(src)) {
    fail(file, "casting to Line/ExternalHref/LogoSrc bypasses the content ledger contract");
  }
  if (bookingHosts.test(src)) {
    fail(file, "unapproved booking/scheduling URL (use Carlos's email via emailHref())");
  }
  // Raw internal <a href="/..."> should use TanStack <Link to="..."> (hash links like #main allowed)
  for (const m of src.matchAll(/<a\b[^>]*\bhref="(\/[^"]*)"/g)) {
    fail(file, `raw internal anchor href="${m[1]}" — use TanStack <Link> for internal routes`);
  }
}

// Every non-root, non-redirect page route must wire head via pageHead() and published content
const routeFiles = walk("src/routes", (f) => f.endsWith(".tsx") && !f.endsWith("__root.tsx"));
for (const file of routeFiles) {
  const src = readFileSync(file, "utf8");
  if (!src.includes("export const Route = createFileRoute(")) {
    fail(file, "route must export `Route = createFileRoute(...)`");
  }
  const isRedirectOnly = src.includes("throw redirect(") && !src.includes("component:");
  if (!isRedirectOnly) {
    if (!src.includes("pageHead(") || !src.includes("published")) {
      fail(file, "page route must set `head` via `pageHead(...)` using `published` content");
    }
  }
}

// Root shell must preserve <main id="main"> and skip link href="#main"
const rootSrc = readFileSync("src/routes/__root.tsx", "utf8");
if (!rootSrc.includes('<main id="main"')) {
  fail("src/routes/__root.tsx", 'root shell must render `<main id="main">`');
}
const headerSrc = readFileSync("src/components/SiteHeader.tsx", "utf8");
if (!headerSrc.includes('href="#main"')) {
  fail("src/components/SiteHeader.tsx", 'header must preserve skip link `href="#main"`');
}

// 2. CSS monochrome, font, logo, and motion contracts (src/styles/app.css)
const cssPath = "src/styles/app.css";
const css = readFileSync(cssPath, "utf8");
const cssNoComments = css.replace(/\/\*[\s\S]*?\*\//g, "");

// Every hex color must be monochrome (#rgb where r==g==b, or #rrggbb where rr==gg==bb)
for (const m of cssNoComments.matchAll(/#([0-9a-fA-F]{3,8})\b/g)) {
  const hex = m[1].toLowerCase();
  const mono3 = hex.length === 3 && hex[0] === hex[1] && hex[1] === hex[2];
  const mono4 = hex.length === 4 && hex[0] === hex[1] && hex[1] === hex[2];
  const mono6 = hex.length === 6 && hex.slice(0, 2) === hex.slice(2, 4) && hex.slice(2, 4) === hex.slice(4, 6);
  const mono8 = hex.length === 8 && hex.slice(0, 2) === hex.slice(2, 4) && hex.slice(2, 4) === hex.slice(4, 6);
  if (!mono3 && !mono4 && !mono6 && !mono8) {
    fail(cssPath, `non-monochrome hex color #${hex} (monochrome grays/black/white only)`);
  }
}
for (const m of cssNoComments.matchAll(/\b(?:hsl|hsla|oklch|lch|lab)\s*\([^)]*\)/gi)) {
  fail(cssPath, `non-monochrome color function ${m[0]}`);
}
for (const m of cssNoComments.matchAll(/\brgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/gi)) {
  if (m[1] !== m[2] || m[2] !== m[3]) {
    fail(cssPath, `non-monochrome rgb() color ${m[0]}`);
  }
}
if (/@import\s|url\(\s*["']?https?:\/\//i.test(cssNoComments)) {
  fail(cssPath, "third-party font or asset URL in CSS is forbidden (use local assets)");
}
if (/filter\s*:[^;]*invert/i.test(cssNoComments)) {
  fail(cssPath, "do not invert or recolor brand artwork with CSS filter");
}
if (!/@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/.test(cssNoComments)) {
  fail(cssPath, "missing `@media (prefers-reduced-motion: reduce)` guard");
}
for (const m of cssNoComments.matchAll(/@keyframes\s+([A-Za-z0-9_-]+)\s*\{([\s\S]*?)\n\}/g)) {
  if (/\b(?:to|100%)\s*\{[^}]*opacity\s*:\s*0\b/.test(m[2])) {
    fail(cssPath, `@keyframes ${m[1]} must animate from hidden toward visible, never end at opacity: 0`);
  }
}
for (const m of cssNoComments.matchAll(/scroll-margin-top\s*:\s*([^;]+);/g)) {
  if (!m[1].includes("--header-h")) {
    fail(cssPath, `scroll-margin-top (${m[1].trim()}) should account for var(--header-h)`);
  }
}

// 3. Static asset & font license hygiene (public/)
const fontFiles = readdirSync("public/fonts");
const woffFonts = fontFiles.filter((f) => f.endsWith(".woff2"));
const oflFiles = fontFiles.filter((f) => f.startsWith("OFL-") && f.endsWith(".txt"));
if (woffFonts.length === 0) fail("public/fonts", "expected local WOFF2 font files");
for (const ofl of oflFiles) {
  const familyKey = ofl.replace(/^OFL-/, "").replace(/\.txt$/, "").toLowerCase();
  const hasFont = woffFonts.some((w) => w.replace(/[^a-z0-9]/gi, "").toLowerCase().includes(familyKey));
  if (!hasFont) {
    fail(`public/fonts/${ofl}`, "orphaned font license with no matching .woff2 file");
  }
}

const assetsIgnore = new Set(
  readFileSync("public/.assetsignore", "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#")),
);
for (const entry of readdirSync("public")) {
  if (entry.endsWith(".md") && !assetsIgnore.has(entry)) {
    fail(`public/${entry}`, "Markdown file in public/ must be listed in public/.assetsignore");
  }
}

// 4. Automation & bash script hygiene
const shellScripts = [".agents/setup", ...walk(".amp", (f) => f.endsWith(".sh")), ...walk("scripts", (f) => f.endsWith(".sh"))];
for (const script of shellScripts) {
  let st;
  try {
    st = statSync(script);
  } catch {
    continue;
  }
  if ((st.mode & 0o111) === 0) fail(script, "shell script must be executable");
  const body = readFileSync(script, "utf8");
  if (!body.startsWith("#!/usr/bin/env bash\n")) fail(script, "must start with `#!/usr/bin/env bash`");
  if (!body.includes("set -euo pipefail")) fail(script, "must include `set -euo pipefail`");
  try {
    execFileSync("bash", ["-n", script], { stdio: "pipe" });
  } catch (err) {
    fail(script, `bash -n syntax error: ${err.stderr?.toString().trim() || err.message}`);
  }
}

// .agents/node.sha256 must match .node-version
const nodeVersion = readFileSync(".node-version", "utf8").trim();
const nodeSha = readFileSync(".agents/node.sha256", "utf8");
if (!nodeSha.includes(`node-v${nodeVersion}-`)) {
  fail(".agents/node.sha256", `pinned archive does not match .node-version (${nodeVersion})`);
}

// .amp/services.yaml portals must not point at retired redirect routes
const servicesYaml = readFileSync(".amp/services.yaml", "utf8");
for (const retired of ["/manifesto", "/agents", "/about", "/contact", "/violet-audio"]) {
  if (new RegExp(`url:\\s*${retired}\\b`).test(servicesYaml)) {
    fail(".amp/services.yaml", `portal points to retired redirect route ${retired}`);
  }
}

if (failures.length > 0) {
  console.error("lint:contracts failed:");
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}

console.log(`lint:contracts ok (${tsFiles.length} TS/TSX files, CSS monochrome/motion, ${shellScripts.length} bash scripts, assets)`);
