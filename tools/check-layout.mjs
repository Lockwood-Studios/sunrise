// Opens the built page in Chromium at phone and desktop widths and checks what a visitor would see:
// the page is no wider than the screen, no text is cut off, and every link lands on its section.
//
// Usage: npm run build
//        npm i --no-save playwright-core
//        npm run check:layout -- <browser address> [--widths 320,390] [--shots <folder>]
//                                [--dir <built site>] [--port 24000] [--skip-links]
// The address is a running Chromium's DevTools address (ws://... or http://...), such as the one a
// studio Mac gives each turn. Following every link takes about a minute; --skip-links takes seconds.
import { createServer } from "node:http";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const TYPES = { ".html": "text/html; charset=utf-8", ".woff2": "font/woff2", ".txt": "text/plain" };

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    widths: { type: "string", default: "320,360,390,430,901,1280" },
    shots: { type: "string" },
    dir: { type: "string", default: path.join(root, "dist") },
    port: { type: "string", default: "0" },
    "skip-links": { type: "boolean", default: false },
  },
});

function stop(message) {
  console.error(message);
  process.exit(2);
}

if (!positionals[0]) stop("Give the address of a running Chromium: npm run check:layout -- ws://127.0.0.1:...");
const { chromium } = await import("playwright-core").catch(() =>
  stop("playwright-core is not installed. Run npm i --no-save playwright-core, then try again."),
);
await readFile(path.join(values.dir, "index.html")).catch(() =>
  stop(`There is no index.html in ${values.dir}. Run npm run build, then try again.`),
);

const server = createServer(async (request, response) => {
  const name = path.basename(new URL(request.url, "http://localhost").pathname) || "index.html";
  try {
    const body = await readFile(path.join(values.dir, name));
    response.writeHead(200, { "content-type": TYPES[path.extname(name)] ?? "application/octet-stream" }).end(body);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((resolve, reject) => {
  server.once("error", reject);
  server.listen(Number(values.port), "127.0.0.1", resolve);
});
const address = `http://127.0.0.1:${server.address().port}/`;

// Runs in the page. Compare with clientWidth: on a phone innerWidth grows with the page and hides the fault.
function measure() {
  const width = document.documentElement.clientWidth;
  const cut = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent.trim().replace(/\s+/g, " ");
    const parent = node.parentElement;
    if (!text || parent.closest("script, .marquee-section") || !parent.getClientRects().length) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    // The text must stay inside the screen and inside every box around it.
    let left = 0;
    let right = width;
    for (let box = parent; box !== document.body; box = box.parentElement) {
      if (getComputedStyle(box).display === "inline") continue;
      const rect = box.getBoundingClientRect();
      left = Math.max(left, rect.left);
      right = Math.min(right, rect.right);
    }
    const over = Math.max(...[...range.getClientRects()].map((r) => Math.max(r.right - right, left - r.left)));
    if (over > 0.5) cut.push(`"${text.slice(0, 40)}" by ${over.toFixed(1)} px`);
  }
  return { width, page: document.documentElement.scrollWidth, cut };
}

// Runs in the page, which scrolls smoothly: waits until it has stood still for 450 ms and 15 frames, so
// slow frames are not taken for the end, then says how far from its target it stopped.
async function landing(hash) {
  let last = scrollY;
  let since = performance.now();
  let frames = 0;
  while (performance.now() - since < 450 || frames < 15) {
    await new Promise(requestAnimationFrame);
    frames += 1;
    if (scrollY !== last) [last, since, frames] = [scrollY, performance.now(), 0];
  }
  return hash === "#" ? scrollY : document.querySelector(hash).getBoundingClientRect().top;
}

// One width, in a browser profile of its own.
async function check(browser, width) {
  const phone = width <= 900;
  const context = await browser.newContext({
    viewport: { width, height: phone ? 844 : 800 },
    isMobile: phone,
    hasTouch: phone,
    deviceScaleFactor: phone ? 2 : 1,
  });
  const page = await context.newPage();
  await page.goto(address);
  await page.evaluate(() => document.fonts.ready);

  // Links first, on the page as a visitor gets it.
  const misses = [];
  let visible = 0;
  for (const link of values["skip-links"] ? [] : await page.$$('a[href^="#"]')) {
    if (!(await link.isVisible())) continue;
    visible += 1;
    await link.evaluate((a) => a.scrollIntoView({ block: "center", behavior: "instant" }));
    if (phone) await link.tap();
    else await link.click();
    const off = await page.evaluate(landing, await link.getAttribute("href"));
    if (Math.abs(off) > 1) misses.push(`"${(await link.textContent()).trim()}" by ${off.toFixed(1)} px`);
  }

  await page.addStyleTag({ content: ".reveal{opacity:1!important;transform:none!important;transition:none!important}" });
  const { width: screen, page: pageWidth, cut } = await page.evaluate(measure);
  if (values.shots) {
    await mkdir(values.shots, { recursive: true });
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    // In parts: Chromium repeats the top of the page in a picture more than 16,384 pixels tall.
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let top = 0, part = 1; top < height; top += 3400, part += 1) {
      const clip = { x: 0, y: top, width, height: Math.min(3400, height - top) };
      await page.screenshot({ path: path.join(values.shots, `${width}-${part}.png`), fullPage: true, clip });
    }
  }
  await context.close();

  const ok = pageWidth === screen && !cut.length && !misses.length;
  const links = values["skip-links"] ? "links not checked" : `${visible - misses.length} of ${visible} links on target`;
  const lines = [
    `${ok ? "ok  " : "FAIL"} ${width} px: page ${pageWidth} px wide on a ${screen} px screen, ${links}, ${cut.length} texts cut off`,
    ...misses.map((miss) => `     link misses: ${miss}`),
    ...cut.map((text) => `     cut off: ${text}`),
  ];
  return { width, ok, lines };
}

const browser = await chromium.connectOverCDP(positionals[0]);
try {
  // Six widths at a time: nearly all of the time is spent waiting for smooth scrolling.
  const widths = values.widths.split(",").map(Number);
  const results = [];
  const worker = async () => {
    while (widths.length) results.push(await check(browser, widths.shift()));
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  results.sort((a, b) => a.width - b.width);
  for (const { lines } of results) console.log(lines.join("\n"));
  process.exitCode = results.every(({ ok }) => ok) ? 0 : 1;
} finally {
  await browser.close();
  server.close();
}
