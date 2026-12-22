// Screenshots of the running web app through Chrome DevTools Protocol.
// Plain `chrome --screenshot` fires before Postgres in the browser is ready,
// so this waits for a selector or text before capturing.
//
//   node scripts/shoot.mjs <out-dir> <name>=<path>[|<wait text>][|<width>x<height>] ...
//
// Every run uses a fresh profile, which doubles as the "first load in an empty
// browser" check: console errors are printed and make the script exit 1.
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = process.env.BASE ?? "http://localhost:3200";
const [outDir, ...specs] = process.argv.slice(2);
if (!outDir || specs.length === 0) {
  console.error("usage: node scripts/shoot.mjs <out-dir> name=/path[|wait text][|1440x900] ...");
  process.exit(2);
}
mkdirSync(outDir, { recursive: true });

const profile = mkdtempSync(join(tmpdir(), "jajanin-shoot-"));
const port = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(CHROME, [
  "--headless=new",
  "--disable-gpu",
  "--hide-scrollbars",
  "--no-first-run",
  "--no-default-browser-check",
  `--user-data-dir=${profile}`,
  `--remote-debugging-port=${port}`,
  "about:blank",
]);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function json(path) {
  for (let i = 0; i < 50; i++) {
    try {
      return await (await fetch(`http://127.0.0.1:${port}${path}`)).json();
    } catch {
      await sleep(200);
    }
  }
  throw new Error("Chrome did not open the debugging port");
}

const targets = await json("/json/list");
const page = targets.find((t) => t.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let seq = 0;
const pending = new Map();
const errors = [];
ws.addEventListener("message", (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  } else if (msg.method === "Runtime.exceptionThrown") {
    errors.push(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
  } else if (msg.method === "Runtime.consoleAPICalled" && (msg.params.type === "error" || msg.params.type === "warning")) {
    errors.push(`${msg.params.type}: ${msg.params.args.map((a) => a.value ?? a.description).join(" ")}`);
  } else if (msg.method === "Log.entryAdded" && (msg.params.entry.level === "error" || msg.params.entry.level === "warning")) {
    errors.push(`${msg.params.entry.level}: ${msg.params.entry.text} ${msg.params.entry.url ?? ""}`);
  }
});
const send = (method, params = {}) =>
  new Promise((res, rej) => {
    const id = ++seq;
    pending.set(id, (m) => (m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result)));
    ws.send(JSON.stringify({ id, method, params }));
  });

await send("Page.enable");
await send("Runtime.enable");
await send("Log.enable");

let failed = false;
for (const spec of specs) {
  const [name, rest] = spec.split(/=(.*)/s);
  const [path, waitText = "", size = "1440x900"] = rest.split("|");
  const [width, height] = size.split("x").map(Number);
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  const before = errors.length;
  await send("Page.navigate", { url: BASE + path });
  const deadline = Date.now() + 45_000;
  for (;;) {
    const { result } = await send("Runtime.evaluate", {
      expression: `document.readyState === "complete" && !document.querySelector('[aria-busy="true"]') && ${JSON.stringify(waitText)} === "" ? true : document.body?.innerText.includes(${JSON.stringify(waitText)}) && !document.querySelector('[aria-busy="true"]')`,
      returnByValue: true,
    });
    if (result.value) break;
    if (Date.now() > deadline) {
      console.error(`${name}: timed out waiting for "${waitText}"`);
      failed = true;
      break;
    }
    await sleep(300);
  }
  // Let fonts, images and the last state update settle.
  await send("Runtime.evaluate", { expression: "document.fonts.ready.then(() => true)", awaitPromise: true });
  await sleep(900);
  const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  const file = resolve(outDir, `${name}.png`);
  writeFileSync(file, Buffer.from(shot.data, "base64"));
  const fresh = errors.slice(before);
  console.log(`${name}: ${file}${fresh.length ? `\n  console:\n  - ${fresh.join("\n  - ")}` : " (console clean)"}`);
  if (fresh.length) failed = true;
}

ws.close();
chrome.kill();
await sleep(500);
try {
  rmSync(profile, { recursive: true, force: true });
} catch {
  // Chrome may still hold a lock for a moment; the temp folder is harmless.
}
process.exit(failed ? 1 : 0);
