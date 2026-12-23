#!/usr/bin/env node
/* 화면 회귀 점검: node scripts/smoke_test.js  (playwright + chromium 필요) */
"use strict";
const fs = require("fs");
const http = require("http");
const path = require("path");
const assert = require("assert");
const { chromium } = require("playwright");

const ROOT = path.join(__dirname, "..");
const json = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));
const factory = json("factory_data.json");
const catalog = json("data/tools_catalog.json");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/manifest+json" };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p.endsWith("/")) p += "index.html";
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
  res.end(fs.readFileSync(file));
});

async function open(browser, base, viewport, options = {}) {
  const context = await browser.newContext({ viewport, serviceWorkers: options.sw ? "allow" : "block" });
  const page = await context.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  if (options.route) await page.route("**/data/tools_catalog.json", options.route);
  await page.goto(base);
  await page.waitForSelector(".card");
  return { context, page, errors };
}

(async () => {
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const live = catalog.tools.filter((t) => t.status === "live");
  try {
    for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
      const { context, page, errors } = await open(browser, base, viewport);
      await page.waitForSelector(".tool");
      assert.strictEqual(await page.locator(".card").count(), factory.projects.length, "카드 수");
      assert.strictEqual(await page.locator(".sig-item").count(), factory.signals.items.length, "신호등 수");
      assert.strictEqual(await page.locator(".tool").count(), catalog.tools.length, "도구 수");
      assert.deepStrictEqual(await page.locator(".tool a").evaluateAll((a) => a.map((n) => n.href)),
        live.map((t) => t.url), "live 도구만 링크");
      assert.strictEqual(await page.locator(".tool.is-pending").count(), catalog.tools.length - live.length, "준비 중 수");
      assert.ok(await page.locator(".card").first().evaluate((n) => n.getBoundingClientRect().top < innerHeight)
        || viewport.width > 640, "모바일 첫 화면에 카드");
      await page.click("#tools-jump");
      await page.waitForFunction(() => document.querySelector("#tools").getBoundingClientRect().top < innerHeight);

      await page.fill("#search", "계산기");
      const found = await page.locator(".card").count();
      assert.ok(found > 0 && found < factory.projects.length, "검색");
      await page.fill("#search", "");
      await page.click('.tab-btn[data-cat="widget"]');
      assert.strictEqual(await page.locator(".card").count(),
        factory.projects.filter((p) => p.category === "widget").length, "탭 필터");
      await page.locator(".copy-btn").first().click();
      await page.waitForSelector("#toast:not([hidden])");
      await page.locator(".qr-btn").first().click();
      await page.waitForSelector("#qr-stage svg");
      await page.keyboard.press("Escape");
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "가로 오버플로");
      assert.deepStrictEqual(errors, [], "콘솔 에러");
      await context.close();
      console.log(`ok ${viewport.width}px`);
    }

    // 상태 플래그만 바꾸면 링크가 켜진다
    const flipped = { ...catalog, tools: catalog.tools.map((t) => ({ ...t, status: "live" })) };
    let r = await open(browser, base, { width: 390, height: 844 }, { route: (x) => x.fulfill({ json: flipped }) });
    await r.page.waitForSelector(".tool a");
    assert.strictEqual(await r.page.locator(".tool a").count(), catalog.tools.length);
    await r.context.close();
    console.log("ok 상태 플래그 전환");

    // 카탈로그가 없어도 본 화면은 동작한다
    r = await open(browser, base, { width: 390, height: 844 }, { route: (x) => x.fulfill({ status: 404 }) });
    assert.ok(await r.page.locator("#tools").isHidden() && await r.page.locator("#tools-jump").isHidden());
    await r.context.close();
    console.log("ok 카탈로그 누락");

    // 서비스 워커: 새 캐시 + 오프라인에서도 허브 표시
    r = await open(browser, base, { width: 390, height: 844 }, { sw: true });
    await r.page.evaluate(() => navigator.serviceWorker.ready);
    await r.page.waitForFunction(async () => !!(await caches.match("./data/tools_catalog.json")));
    assert.deepStrictEqual(await r.page.evaluate(() => caches.keys()), ["jojo-factory-v2.2"]);
    await r.context.setOffline(true);
    await r.page.reload();
    await r.page.waitForSelector(".tool");
    await r.context.close();
    console.log("ok 오프라인");
    console.log("PASS ✔");
  } finally {
    await browser.close();
    server.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
