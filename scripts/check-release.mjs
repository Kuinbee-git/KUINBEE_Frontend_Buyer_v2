import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { chromium } from "playwright";
import { app } from "./deployment-environment.mjs";
import {
  DatasetCategoryDirectoryQuerySchema,
  DatasetCategoryDirectoryResponseSchema,
  datasetCategoryRouteKey,
} from "@kuinbee/dataset-preparation-contracts";
import {
  dataset as contentFixture,
  legacyCard,
} from "./buyer-dataset-fixtures.mjs";
const sampleContent = contentFixture("SAMPLE_ONLY", ["AUDIO"]);
const oldCard = legacyCard();

const origin = "http://127.0.0.1:3020";
let apiOrigin = "http://127.0.0.1";
const requests = [];
const fixture = createServer((req, res) => {
  const url = new URL(req.url, apiOrigin);
  requests.push({ method: req.method, path: url.pathname });
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Headers", "content-type,authorization");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }
  res.setHeader("Content-Type", "application/json");
  if (/\/auth\//.test(url.pathname)) {
    res.writeHead(401);
    res.end(
      JSON.stringify({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Fixture credentials rejected",
        },
      })
    );
    return;
  }
  if (url.pathname === "/api/v2/marketplace/dataset-categories") {
    const query = DatasetCategoryDirectoryQuerySchema.parse(
      Object.fromEntries(url.searchParams)
    );
    const id = "c000000000000000000000010",
      name = "CI fixture subject";
    const matches =
      !query.q || name.toLowerCase().includes(query.q.toLowerCase());
    const items =
      matches && (!query.afterId || id > query.afterId)
        ? [
            {
              id,
              name,
              routeKey: datasetCategoryRouteKey(id, name),
              datasetCount: 1,
            },
          ]
        : [];
    res.end(
      JSON.stringify({
        success: true,
        data: DatasetCategoryDirectoryResponseSchema.parse({
          revision: "1",
          total: matches ? 1 : 0,
          items,
          nextCursor: null,
        }),
      })
    );
    return;
  }
  if (url.pathname === "/api/v2/marketplace/datasets/listings") {
    const base = { category: "Research", free: false, enterprise: false, perFile: false, sample: false, buyInParts: false,
      license: null, tags: [], updatedAt: "2026-01-01T00:00:00.000Z", searchScore: null, price: null,
      modalities: [], measurements: [], materials: [], format: null, coverage: null, statedSize: null, score: null };
    const items = [
      { ...base, representation: "LEGACY", id: oldCard.id, title: oldCard.title, summary: null, free: true, mode: "FREE" },
      { ...base, representation: "CONTENT", id: sampleContent.item.id, title: sampleContent.item.title, summary: "Audio recordings",
        sample: true, enterprise: true, mode: "ENQUIRY" },
    ].filter(row => !url.searchParams.has("collection") || (url.searchParams.get("collection") === "kuinbee-free" ? row.free : row.enterprise));
    res.end(JSON.stringify({ success: true, data: {items, total: items.length, page: 1, pageSize: Number(url.searchParams.get("pageSize") || 10)} }));
    return;
  }
  if (url.pathname === "/api/v2/marketplace/datasets") {
    const page = Number(url.searchParams.get("page") || 1),
      pageSize = Number(url.searchParams.get("pageSize") || 20);
    const rows = [
      { representation: "LEGACY", legacy: oldCard },
      { representation: "CONTENT", item: sampleContent.item },
    ];
    res.end(
      JSON.stringify({
        success: true,
        data: {
          items: rows.slice((page - 1) * pageSize, page * pageSize),
          total: rows.length,
          page,
          pageSize,
        },
      })
    );
    return;
  }
  if (
    url.pathname === "/api/v2/marketplace/datasets/" + sampleContent.item.id ||
    url.pathname ===
      "/api/v2/marketplace/datasets/" + sampleContent.item.id + "/metadata"
  ) {
    res.end(JSON.stringify({ success: true, data: sampleContent }));
    return;
  }
  const collections = [
    "datasets",
    "categories",
    "custom-collection-services",
    "data-requirements",
  ];
  const collection = url.pathname.split("/").at(-1);
  if (req.method === "GET" && collections.includes(collection)) {
    const items =
      collection === "categories"
        ? [
            {
              id: "c000000000000000000000010",
              name: "CI fixture subject",
              datasetCount: 1,
            },
          ]
        : [];
    res.end(
      JSON.stringify({
        success: true,
        data: {
          items,
          total: items.length,
          page: Number(url.searchParams.get("page") || 1),
          pageSize:
            url.pathname === "/api/v2/marketplace/datasets"
              ? Number(url.searchParams.get("pageSize") || 20)
              : 100,
        },
      })
    );
    return;
  }
  res.writeHead(404);
  res.end(
    JSON.stringify({
      success: false,
      error: { code: "NOT_FOUND", message: "Fixture route not found" },
    })
  );
});
const env = {
  ...process.env,
  CI: "1",
  NEXT_TELEMETRY_DISABLED: "1",
  NEXT_PUBLIC_APP_ENV: "local",
  NEXT_PUBLIC_SITE_URL: origin,
  NEXT_PUBLIC_USER_APP_URL: origin,
  NEXT_PUBLIC_API_BASE_URL: apiOrigin,
  NEXT_PUBLIC_API_URL: apiOrigin + "/api",
  NODE_OPTIONS: "--max-old-space-size=2048",
};
for (const name of [
  "VERCEL",
  "VERCEL_ENV",
  "ADMIN_API_PROXY_TARGET",
  "NEXT_PUBLIC_MARKETPLACE_URL",
])
  delete env[name];
const children = new Set();
function start(script, args = []) {
  const child = spawn(process.execPath, [script, ...args], {
    env,
    stdio: "inherit",
  });
  children.add(child);
  child.once("exit", () => children.delete(child));
  return child;
}
async function run(script, args = []) {
  const child = start(script, args);
  const [code, signal] = await once(child, "exit");
  assert.equal(code, 0, `${script} failed (${code ?? signal})`);
}
async function waitForServer(child, path) {
  const deadline = Date.now() + 60000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null)
      throw new Error("Frontend exited before readiness");
    try {
      const response = await fetch(origin + path, {
        signal: AbortSignal.timeout(2000),
      });
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("Frontend did not become ready");
}
let browser;
try {
  await new Promise((resolve, reject) => {
    fixture.once("error", reject);
    fixture.listen(0, "127.0.0.1", resolve);
  });
  // A fresh fixture origin prevents an earlier build cache from satisfying this run.
  apiOrigin = `http://127.0.0.1:${fixture.address().port}`;
  env.NEXT_PUBLIC_API_BASE_URL = apiOrigin;
  env.NEXT_PUBLIC_API_URL = apiOrigin + "/api";
  await run("node_modules/next/dist/bin/next", ["build"]);
  await run("node_modules/typescript/bin/tsc", ["--noEmit"]);
  const route =
    app === "buyer" ? "/" : app === "supplier" ? "/auth/login" : "/login";
  const server = start("node_modules/next/dist/bin/next", [
    "start",
    "--hostname",
    "127.0.0.1",
    "--port",
    "3020",
  ]);
  await waitForServer(server, route);
  const response = await fetch(origin + route);
  assert.equal(response.status, 200);
  if (app === "buyer") {
    const html = await response.text();
    const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
    assert(
      visible.includes("CI fixture subject"),
      "SSR must render fixture API data, not a fallback-only page"
    );
    assert(
      requests.some((r) => r.path === "/api/v2/marketplace/dataset-categories")
    );
  }
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const errors = [];
  const wrongApi = [];
  const apiCalls = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin === apiOrigin)
      apiCalls.push({ path: url.pathname, method: route.request().method() });
    if (![origin, apiOrigin].includes(url.origin)) {
      if (["fetch", "xhr"].includes(route.request().resourceType()))
        wrongApi.push(url.origin + url.pathname);
      return route.abort();
    }
    return route.continue();
  });
  await page.goto(origin + route, { waitUntil: "domcontentloaded" });
  if (app === "buyer")
    await page
      .getByRole("button", { name: "Sign In", exact: true })
      .first()
      .click();
  const loginForm =
    app === "supplier"
      ? page.locator("body")
      : page
          .locator("form")
          .filter({ has: page.locator('input[type="password"]') })
          .first();
  await loginForm.locator('input[type="email"]').fill("fixture@example.test");
  await loginForm
    .locator('input[type="password"]')
    .fill("Fixture-password-123");
  if (app === "supplier")
    await loginForm
      .getByRole("button", { name: "Sign in", exact: true })
      .click();
  else await loginForm.locator('button[type="submit"]').click();
  await page.waitForFunction(() =>
    document.body.innerText.includes("Fixture credentials rejected")
  );
  assert(
    apiCalls.some((r) => r.method === "POST" && r.path.includes("/auth/")),
    "Compiled frontend must send login to the configured API"
  );
  if (app === "buyer") {
    const searchTerm = "sensor & audio";
    const nativeContext = await browser.newContext({ javaScriptEnabled: false });
    try {
      const nativePage = await nativeContext.newPage();
      await nativePage.goto(origin, { waitUntil: "domcontentloaded" });
      const search = nativePage.getByRole("searchbox", {
        name: "Search datasets and services",
      });
      await search.fill(`  ${searchTerm}  `);
      await search.press("Enter");
      await nativePage.waitForURL(
        (url) =>
          url.pathname === "/datasets" &&
          url.searchParams.get("q")?.trim() === searchTerm
      );
      await nativePage
        .getByRole("heading", { name: `Results for “${searchTerm}”`, exact: true })
        .waitFor();
    } finally {
      await nativeContext.close();
    }

    await page.goto(origin, { waitUntil: "domcontentloaded" });
    const heroSearch = page.getByRole("searchbox", {
      name: "Search datasets and services",
    });
    await heroSearch.fill(searchTerm);
    await page
      .getByRole("region", { name: `Suggestions for ${searchTerm}` })
      .waitFor();
    await heroSearch.press("Enter");
    await page.waitForURL(
      (url) =>
        url.pathname === "/datasets" && url.searchParams.get("q") === searchTerm
    );
    await page
      .getByRole("heading", { name: `Results for “${searchTerm}”`, exact: true })
      .waitFor();
    console.log("PASS homepage search submits before and after hydration");

    const catalogueResponse = await fetch(origin + "/datasets?pageSize=100");
    assert.equal(catalogueResponse.status, 200);
    const catalogueHtml = (await catalogueResponse.text()).replace(
      /<script\b[^>]*>[\s\S]*?<\/script>/g,
      ""
    );
    assert(
      catalogueHtml.includes(oldCard.title) &&
        catalogueHtml.includes(sampleContent.item.title),
      "SSR renders both legacy and CONTENT listings"
    );
    await page.goto(origin + "/datasets?pageSize=100", {
      waitUntil: "domcontentloaded",
    });
    await page
      .locator(`[data-content-card="${sampleContent.item.id}"]`)
      .waitFor();
    await page
      .getByRole("heading", { name: oldCard.title, exact: true })
      .waitFor();
    assert(
      requests.some(
        (request) => request.path === "/api/v2/marketplace/datasets/listings"
      ),
      "Compiled catalog uses the public listing projection"
    );
    for (const item of [oldCard, sampleContent.item]) {
      const card = page.locator(`[data-dataset-listing="${item.id}"]`);
      const trigger = card.getByRole("button", { name: `Quick view of ${item.title}` });
      await trigger.focus();
      await page.keyboard.press("Enter");
      const preview = page.getByRole("dialog", { name: item.title });
      await preview.waitFor();
      assert.equal(
        await preview.getByRole("link", { name: "View dataset" }).getAttribute("href"),
        "/datasets/" + item.id
      );
      await page.keyboard.press("Escape");
      await preview.waitFor({ state: "hidden" });
      assert(await trigger.evaluate((element) => document.activeElement === element));
    }
    for (const [label, key, title] of [
      ["Kuinbee Free", "kuinbee-free", oldCard.title],
      ["Kuinbee Enterprise", "kuinbee-enterprise", sampleContent.item.title],
    ]) {
      await page.getByRole("link", { name: label, exact: true }).click();
      await page.waitForURL(url => url.searchParams.get("collection") === key);
      await page.getByRole("heading", { name: title, exact: true }).waitFor();
      assert.equal(await page.locator("[data-dataset-listing]").count(), 1);
      assert.equal(await page.getByRole("link", { name: label, exact: true }).getAttribute("aria-current"), "page");
    }
    await page
      .locator(`[data-dataset-listing="${sampleContent.item.id}"]`)
      .click({ position: { x: 20, y: 20 } });
    const samplePreview = page.getByRole("dialog", {
      name: sampleContent.item.title,
    });
    await samplePreview.waitFor();
    assert.equal(new URL(page.url()).pathname, "/datasets");
    await samplePreview.getByRole("link", { name: "View dataset" }).click();
    await page.waitForURL(`${origin}/datasets/${sampleContent.item.id}`);
    await page
      .getByRole("heading", { name: sampleContent.item.title, exact: true })
      .waitFor();
    assert.equal(
      await page
        .getByRole("button", {
          name: "Review full dataset access",
          exact: true,
        })
        .count(),
      0
    );
    console.log(
      "PASS compiled mixed catalogue SSR/hydration, bounded page size and display-only sample detail with actual shared layout"
    );
  }
  if (app === "buyer") {
    const retiredEnquiry = await fetch(
      origin + "/contact?source=supplier&requirement=REQ-000022",
      { redirect: "manual" }
    );
    assert.equal(retiredEnquiry.status, 307);
    const applicationUrl = new URL(retiredEnquiry.headers.get("location"));
    assert.equal(applicationUrl.pathname, "/apply");
    assert.equal(applicationUrl.searchParams.get("requirement"), "REQ-000022");
    assert.equal(applicationUrl.searchParams.get("source"), "supplier");
    assert.equal(applicationUrl.hostname, "supplier.kuinbee.com");
    const oldVerification = await fetch(
      origin +
        "/verify-email?email=test%2Bbuyer%40example.test&token=abc%2B123",
      { redirect: "manual" }
    );
    assert.equal(oldVerification.status, 308);
    const verificationUrl = new URL(
      oldVerification.headers.get("location"),
      origin
    );
    assert.equal(verificationUrl.pathname, "/auth/verify-email");
    assert.equal(
      verificationUrl.searchParams.get("email"),
      "test+buyer@example.test"
    );
    assert.equal(verificationUrl.searchParams.get("token"), "abc+123");
    for (const path of ["/analytics", "/strotas/animation?version=cinematic"]) {
      const response = await fetch(origin + path, { redirect: "manual" });
      assert.equal(response.status, 308);
      assert.equal(
        new URL(response.headers.get("location"), origin).pathname,
        "/strotas"
      );
    }
    await page.goto(origin + "/datasets?category=voice", {
      waitUntil: "domcontentloaded",
    });
    await page.waitForURL("**/datasets?q=voice");
    await page
      .getByRole("heading", { name: oldCard.title, exact: true })
      .waitFor();
    await page.goto(origin + "/contact", { waitUntil: "domcontentloaded" });
    assert.equal(
      await page
        .getByRole("link", {
          name: "Start your supplier application",
          exact: true,
        })
        .getAttribute("href"),
      "https://supplier.kuinbee.com/apply?source=supplier"
    );
    await page.goto(origin + "/supplier-resources", {
      waitUntil: "domcontentloaded",
    });
    for (const link of await page
      .locator('a[href*="supplier.kuinbee.com"]')
      .all()) {
      assert.equal(new URL(await link.getAttribute("href")).pathname, "/apply");
    }
    await page.goto(origin + "/community", { waitUntil: "domcontentloaded" });
    assert.equal(
      await page
        .locator('a[href*="discord.gg"],a[href="https://www.youtube.com"]')
        .count(),
      0
    );
    assert.equal(
      await page
        .getByRole("link", { name: "Kuinbee Community Hub", exact: true })
        .count(),
      1
    );
    assert.equal(
      await page
        .getByRole("button", { name: "Subscribe", exact: true })
        .count(),
      0
    );
    for (const section of ["preferences", "activity", "support"]) {
      const oldAccount = await fetch(origin + "/account?tab=" + section, {
        redirect: "manual",
      });
      assert.equal(oldAccount.status, 307);
      assert.equal(
        new URL(oldAccount.headers.get("location"), origin).pathname,
        "/account/" + section
      );
    }
    console.log(
      "PASS retired supplier enquiry, token-preserving verification, Strotas redirects and current application/community links"
    );
  }
  assert.deepEqual(wrongApi, []);
  assert.deepEqual(errors, []);
  console.log(
    `PASS ${app} compiled API routing and failed-login handling${app === "buyer" ? ", plus fixture-backed SSR" : ""}`
  );
  await browser.close();
  browser = undefined;
  if (app === "admin") {
    env.AUTH_TEST_BASE_URL = origin;
    env.CLARU_TEST_BASE_URL = origin;
    env.CLARU_CSP_TEST_BASE_URL = origin;
    await run("scripts/test-auth-browser.mjs");
    await run("scripts/test-claru-browser.mjs");
    await run("scripts/test-claru-bulk-browser.mjs");
    await run("scripts/test-claru-csp-browser.mjs");
  }
} finally {
  await browser?.close();
  for (const child of children) {
    const stopped = once(child, "exit");
    child.kill("SIGTERM");
    const timer = setTimeout(() => child.kill("SIGKILL"), 5000);
    await stopped;
    clearTimeout(timer);
  }
  fixture.closeAllConnections();
  await new Promise((resolve) => fixture.close(resolve));
}
