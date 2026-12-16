import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { promisify } from "node:util";

const run = promisify(execFile);
const smoke = (url) => run(process.execPath, ["scripts/smoke.mjs", `--url=${url}`]);

test("the deployment artifact serves only the client build on the two custom domains", async () => {
  const deploy = JSON.parse(await readFile(".wrangler/deploy/config.json", "utf8"));
  const config = resolve(".wrangler/deploy", deploy.configPath);
  assert.equal(config, resolve("dist/server/wrangler.json"));
  const worker = JSON.parse(await readFile(config, "utf8"));
  assert.equal(resolve(dirname(config), worker.assets.directory), resolve("dist/client"));
  assert.equal(worker.workers_dev, false);
  assert.equal(worker.preview_urls, false);
  assert.deepEqual(worker.routes, [
    { pattern: "alfarolabs.com", custom_domain: true },
    { pattern: "www.alfarolabs.com", custom_domain: true },
  ]);
});

for (const url of [
  "",
  "not-a-url",
  "file:///local",
  "https://user@example.invalid",
  "https://example.invalid/path",
  "https://example.invalid/?q=1",
  "https://example.invalid/#fragment",
]) {
  test(`smoke rejects ${url || "an empty --url"} before checking pages`, async () => {
    await assert.rejects(smoke(url), { stderr: /--url must be an HTTP\(S\) origin/ });
  });
}

test("HTTP smoke reports broken redirects, assets and discovery files", async (t) => {
  const server = createServer((request, response) => {
    switch (request.url) {
      case "/contact":
        response.writeHead(301, { Location: "https://elsewhere.invalid/services" });
        break;
      case "/about/":
        response.writeHead(301, { Location: "services" });
        break;
      case "/agents":
        response.writeHead(301, { Location: "http://[" });
        break;
      case "/__smoke_missing_route__":
        response.writeHead(302, { Location: "/fallback" });
        break;
      case "/fallback":
        response.writeHead(404);
        return response.end("Page not found Back to home");
      case "/":
        return response.end('<link href="/assets/test.css?v=1">');
      case "/assets/test.css?v=1":
      case "/robots.txt":
      case "/sitemap.xml":
        response.setHeader("Content-Type", "text/html");
        return response.end("<html></html>");
    }
    response.end();
  });
  server.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  await assert.rejects(smoke(`http://127.0.0.1:${server.address().port}`), ({ stderr }) => {
    for (const failure of [
      "/contact: expected 301 to /services",
      "/about/: expected 301 to /services",
      "/agents: expected 301 to /services",
      "missing route: expected 404, got 302",
      "/assets/test.css?v=1: no dark theme",
      "/assets/test.css?v=1: returned HTML",
      "/assets/test.css?v=1: expected immutable",
      "/robots.txt: returned HTML",
      "/sitemap.xml: missing https://alfarolabs.com/",
    ]) {
      assert.ok(stderr.includes(failure), `missing diagnostic: ${failure}`);
    }
    return true;
  });
});
