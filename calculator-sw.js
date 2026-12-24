"use strict";

// Keep BUILD equal to offline-shell.js. The release helper hashes the full shell.
// Only this independent calculator's public files enter Cache Storage.
const BUILD = "standalone-v2-1ec53e092fb97845";
const BASE = new URL("./", self.location.href);
const CACHE_PREFIX = "svokna-calculator-standalone-public-shell:" + encodeURIComponent(BASE.pathname) + ":";
const CACHE_NAME = CACHE_PREFIX + BUILD;
const SHELL_URL = new URL("index.html", BASE).href;
const ASSETS = [
  "css/app.css?v=46", "css/calculator.css?v=green15", "css/geologica.ttf", "site-config.js", "js/theme.js?v=green2",
  "js/calculator/prices.js?v=14", "js/calculator/price-data.js?v=server-v1",
  "js/calculator/colors.js", "js/calculator/engine.js?v=server-v1", "js/calculator/server-pricing.js?v=green5", "js/calculator/ui.js?v=green12",
  "js/calculator/dimension-inputs.js?v=green11", "js/calculator/brand-assets.js",
  "js/calculator/messenger-assets.js", "js/calculator/proposal-drawing.js?v=10",
  "js/calculator/messenger-png-assets.js?v=3", "js/calculator/proposal-canvas.js?v=10",
  "js/calculator/export-png.js?v=4", "js/calculator/price-gate.js?v=green11",
  "js/calculator/browser-adapter.js?v=green14", "js/calculator/storage-transfer.js",
  "js/calculator/transfer-receiver.js", "js/calculator/bootstrap.js", "js/calculator/app.js?v=green15",
  "js/calculator/offline-shell.js?v=green15", "img/bg_windows.jpg", "img/calculator-eb7617da3f06-256.png",
  "img/calculator-eb7617da3f06-180.png", "img/calculator-eb7617da3f06-192.png", "img/calculator-eb7617da3f06-512.png", "manifest.webmanifest?v=icon-eb7617da3f06"
].map(path => new URL(path, BASE).href);
const PUBLIC_URLS = new Set(ASSETS);
const CALCULATOR_PATHS = new Set(["./", "index", "index.html", "calculator", "calculator.html", "calculator/"]
  .map(path => new URL(path, BASE).pathname));
const API_PATH = new URL("api", BASE).pathname;

function calculatorUrl(url) {
  return url.origin === BASE.origin && CALCULATOR_PATHS.has(url.pathname);
}

function validResponse(response, url, html = false) {
  if (!response.ok || response.type === "opaque") throw Error("Public shell resource unavailable.");
  const actual = new URL(response.url || url);
  const expected = new URL(url);
  if (actual.origin !== BASE.origin || (html ? !calculatorUrl(actual) : actual.pathname !== expected.pathname)) {
    throw Error("Unexpected public resource redirect.");
  }
  const mime = response.headers.get("Content-Type") || "";
  if (html ? !/text\/html/i.test(mime) : /\.js$/.test(expected.pathname) ? !/(?:javascript|ecmascript)/i.test(mime)
    : /\.css$/.test(expected.pathname) ? !/text\/css/i.test(mime)
    : /\.(?:png|jpg)$/.test(expected.pathname) ? !/image\//i.test(mime) : /[.]ttf$/.test(expected.pathname) ? !/(font|octet-stream)/i.test(mime) : !/json/i.test(mime)) {
    throw Error("Unexpected public resource format.");
  }
}

function validateDocument(html) {
  const seen = new Set();
  for (const match of html.matchAll(/<(script|link)\b[^>]*>/gi)) {
    if (match[1].toLowerCase() === "link" && !/\brel\s*=\s*["'](?:stylesheet|icon|apple-touch-icon|manifest)["']/i.test(match[0])) continue;
    const source = /\b(?:src|href)\s*=\s*(["'])(.*?)\1/i.exec(match[0]);
    if (!source) continue;
    const url = new URL(source[2].replace(/&amp;/gi, "&"), SHELL_URL);
    // The optional Telegram bridge is never downloaded into the public shell.
    if (url.href === "https://telegram.org/js/telegram-web-app.js") continue;
    if (!PUBLIC_URLS.has(url.href)) throw Error("Calculator snapshot revision mismatch.");
    seen.add(url.href);
  }
  for (const url of ASSETS) {
    if (/\.(?:js|css)$/.test(new URL(url).pathname) && !seen.has(url)) throw Error("Incomplete calculator document.");
  }
}

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const options = {cache:"no-store", credentials:"omit", signal:controller.signal};
      const shell = await fetch(SHELL_URL, options);
      validResponse(shell, SHELL_URL, true);
      const html = await shell.text();
      validateDocument(html);
      // Rebuild HTML as a nonredirected response for offline browser navigation.
      const cachedShell = new Response(html, {status:200, headers:{"Content-Type":"text/html; charset=utf-8"}});
      const responses = await Promise.all(ASSETS.map(async url => {
        const response = await fetch(url, options);
        validResponse(response, url);
        // Include each complete body in the installation deadline and release
        // its network connection before requesting more resources.
        await response.clone().arrayBuffer();
        return response;
      }));
      const cache = await caches.open(CACHE_NAME);
      await Promise.all([cache.put(SHELL_URL, cachedShell), ...ASSETS.map((url, index) => cache.put(url, responses[index]))]);
      await self.skipWaiting();
    } catch (error) {
      await caches.delete(CACHE_NAME);
      throw error;
    } finally {
      clearTimeout(timer);
      controller.abort();
    }
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    if ((await Promise.all([SHELL_URL, ...ASSETS].map(url => cache.match(url)))).some(response => !response)) {
      throw Error("Calculator snapshot is incomplete.");
    }
    // Never touch the warehouse's caches or any unrelated application's data.
    await Promise.all((await caches.keys()).filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function calculatorNavigation(request) {
  const controller = new AbortController();
  let delivered = false;
  const timer = setTimeout(() => controller.abort(), 2000);
  try {
    const response = await fetch(request, {cache:"no-store", signal:controller.signal});
    validResponse(response, request.url, true);
    // Header arrival is not enough: a stalled HTML body must also fall back.
    await response.clone().arrayBuffer();
    delivered = true;
    return response;
  } catch {
    return await (await caches.open(CACHE_NAME)).match(SHELL_URL)
      || new Response("Калькулятор пока недоступен офлайн. Откройте его один раз с интернетом.",
        {status:503, headers:{"Content-Type":"text/plain; charset=utf-8"}});
  } finally {
    clearTimeout(timer);
    if (!delivered) controller.abort();
  }
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== BASE.origin || url.pathname === API_PATH || url.pathname.startsWith(API_PATH + "/")) return;
  if (request.mode === "navigate") {
    if (!calculatorUrl(url)) return;
    // /calculator/ would resolve relative script paths inside that directory.
    const aliasDirectory = url.pathname.endsWith("/") && url.pathname !== BASE.pathname;
    event.respondWith(aliasDirectory ? Response.redirect(BASE.href + url.search, 302) : calculatorNavigation(request));
    return;
  }
  if (PUBLIC_URLS.has(url.href)) {
    event.respondWith((async () => await (await caches.open(CACHE_NAME)).match(url.href) || fetch(request))());
  }
});
