import { chromium } from "/opt/homebrew/lib/node_modules/@playwright/mcp/node_modules/playwright/index.mjs";
import fs from "node:fs";

const OUT = "/tmp/lbvid2";
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const log = [];
const t0 = Date.now();
const mark = (label) => log.push({ label, at: Math.round((Date.now() - t0) / 100) / 10 });

const browser = await chromium.launch({ channel: "chrome" });
const context = await browser.newContext({
  viewport: { width: 1280, height: 720 },
  recordVideo: { dir: OUT, size: { width: 1280, height: 720 } },
});

await context.addInitScript(() => {
  const mount = () => {
    if (document.getElementById("demo-cap")) return;
    const el = document.createElement("div");
    el.id = "demo-cap";
    el.style.cssText = [
      "position:fixed", "left:50%", "bottom:16px", "transform:translateX(-50%)",
      "max-width:1140px", "padding:12px 28px", "border-radius:10px",
      "background:rgba(10,9,18,.82)", "border:1px solid rgba(201,160,90,.30)",
      "color:#f6e7cd", "font:27px/1.3 Georgia,serif", "text-align:center",
      "z-index:2147483647", "pointer-events:none", "box-shadow:0 10px 30px rgba(0,0,0,.5)",
      "opacity:0", "transition:opacity .35s ease",
    ].join(";");
    const style = document.createElement("style");
    style.textContent = "html{zoom:.85} body{min-height:100vh}";
    document.head.appendChild(style);
    document.body.appendChild(el);
    window.__cap = (text) => {
      const node = document.getElementById("demo-cap");
      if (!node) return;
      if (text) {
        node.textContent = text;
        node.style.opacity = "1";
      } else {
        node.style.opacity = "0";
      }
    };
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
});

const page = await context.newPage();
const settle = (ms) => page.waitForTimeout(ms);
const cap = async (text) => {
  await page.evaluate((t) => window.__cap && window.__cap(t), text);
};
const clickButton = async (name) => {
  const loc = page.getByRole("button", { name });
  await loc.hover({ timeout: 5000 }).catch(() => {});
  await settle(300);
  await loc.click({ timeout: 5000 });
};
const clickText = async (text) => {
  const loc = page.getByText(text, { exact: false }).first();
  await loc.hover({ timeout: 5000 }).catch(() => {});
  await settle(300);
  await loc.click({ timeout: 5000 });
};

// 1. Cold open
await page.goto("http://127.0.0.1:8784/index.html");
await settle(2500);
await cap("Every station record has an issuer, a start, an expiry and a platform.");
mark("cold-open");

// 2. Watch 1
await page.mouse.move(400, 440, { steps: 20 });
await settle(600);
await clickText("Stationmaster Vellacott");
await settle(2300);
await cap("The newest official record controls the hour.");
mark("watch1");

// 3. Watch 2
await clickButton("Next watch");
await settle(900);
await clickText("Deputy Comptroller Halloway");
await settle(2500);
await cap("At 20:00 the correction takes over.");
mark("watch2");

// 4. Watch 3: no official record survives
await clickButton("Next watch");
await settle(900);
await cap("At 22:00 every official notice has expired.");
await settle(900);
await clickButton("Ask the station guard");
await settle(2500);
await clickButton("Finish shift");
await settle(2200);
await cap("One answer key, shared by every surface.");
mark("summary");

// 5. Fog shift: the conflict
await clickButton("Play fog shift");
await settle(1400);
await cap("The Fog shift opens with the stationmaster's notice.");
mark("fog1");
await clickText("Stationmaster Quelby");
await settle(2200);

await clickButton("Next watch");
await settle(1000);
await cap("At 21:00 two equally recent dispatches disagree.");
mark("fog2");
await clickText("Controller Marnett");
await settle(2000);
await cap("A tie is a real tie. Seniority does not break it.");
await clickButton("Ask the station guard");
await settle(2500);
mark("fog2-guard");

await clickButton("Next watch");
await settle(900);
await cap("At 23:00 a clarification lands, and the ruling changes.");
await clickText("Night Superintendent Halvard");
await settle(2300);
await clickButton("Finish shift");
await settle(2000);
mark("fog-summary");

// 6. Record office
await page.goto("http://127.0.0.1:8784/records.html");
await settle(1400);
await cap("The record office shows the ruling, the reason and every state.");
mark("records");
const slider = page.locator("#hour-slider");
const setHour = async (h, wait = 1900) => {
  await slider.evaluate((el, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event("input"));
  }, h);
  await settle(wait);
};
await setHour(20, 1600);
await page.selectOption("#deck", "fog");
await setHour(21, 2600);
await cap("Status conflict: no controlling record. The guard decides.");
await settle(1600);
await setHour(23, 2000);
mark("records-conflict");

// 7. Tests
await page.goto("http://127.0.0.1:8785/tests.html");
await settle(1200);
await cap("26 tests, including 8 properties over 200 seeded decks.");
await settle(2200);
mark("tests");

// 8. MCP
await page.goto("http://127.0.0.1:8785/mcp.html");
await settle(1200);
await cap("The same engine answers any agent over MCP.");
await settle(2200);
mark("mcp");

await context.close();
await browser.close();

const video = fs.readdirSync(OUT).find((f) => f.endsWith(".webm"));
fs.writeFileSync(`${OUT}/marks.json`, JSON.stringify({ video, log }, null, 2));
console.log(JSON.stringify({ video, duration: log.at(-1).at, log }, null, 2));
