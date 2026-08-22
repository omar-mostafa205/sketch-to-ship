// CDP driver for sketch-to-ship verify stage (Tasklight progress panel).
// Node 22 stdlib only: child_process + global WebSocket + global fetch.
// Drives REAL headless Chrome via DevTools protocol: real Input events,
// Page.captureScreenshot for evidence PNGs, Emulation for the 375px viewport
// (macOS headless Chrome clamps OS windows to ~500px wide — documented caveat).
import { spawn } from "node:child_process";
import { writeFileSync, appendFileSync, mkdirSync, readFileSync, existsSync, rmSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const BASE = "http://localhost:4517";
const EV = "/Users/omarmostafa/Desktop/ai/sketch-to-ship/.runs/20260822-001811-progress-panel/evidence";
const PROFILE = "/private/tmp/claude-501/-Users-omarmostafa-Desktop-ai/834cd632-6bfa-492c-be2c-585d20d14970/scratchpad/chrome-profile";
const SEED3 = "%5B%5B%22Buy%20milk%22%2C1%5D%2C%5B%22Walk%20dog%22%2C1%5D%2C%5B%22Ship%20the%20repo%22%2C0%5D%5D"; // [["Buy milk",1],["Walk dog",1],["Ship the repo",0]]

mkdirSync(EV, { recursive: true });

// ---------- tiny CDP client ----------
class Browser {
  constructor(proc, ws) { this.proc = proc; this.ws = ws; this.id = 0; this.pending = new Map(); this.handlers = new Map(); }
  static async launch() {
    if (existsSync(PROFILE)) rmSync(PROFILE, { recursive: true, force: true });
    const proc = spawn(CHROME, [
      "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${PROFILE}`,
      "--no-first-run", "--no-default-browser-check", "--disable-gpu",
      "--hide-scrollbars", "--window-size=1280,900", "about:blank",
    ], { stdio: ["ignore", "ignore", "pipe"] });
    proc.stderr.resume();
    // Chrome writes the chosen port to DevToolsActivePort in the profile dir.
    let port = null;
    for (let i = 0; i < 100 && port === null; i++) {
      await sleep(100);
      try {
        const [p] = readFileSync(`${PROFILE}/DevToolsActivePort`, "utf8").split("\n");
        if (p && Number(p) > 0) port = Number(p);
      } catch { /* not yet */ }
    }
    if (!port) { proc.kill("SIGKILL"); throw new Error("Chrome DevTools port never appeared"); }
    const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const page = list.find(t => t.type === "page");
    if (!page) throw new Error("no page target");
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = e => rej(new Error("ws error")); });
    const b = new Browser(proc, ws);
    ws.onmessage = ev => {
      const msg = JSON.parse(typeof ev.data === "string" ? ev.data : ev.data.toString());
      if (msg.id !== undefined && b.pending.has(msg.id)) {
        const { res, rej } = b.pending.get(msg.id); b.pending.delete(msg.id);
        msg.error ? rej(new Error(`${msg.error.message} (${JSON.stringify(msg.error)})`)) : res(msg.result);
      } else if (msg.method && b.handlers.has(msg.method)) {
        for (const fn of b.handlers.get(msg.method)) fn(msg.params);
      }
    };
    await b.send("Page.enable");
    return b;
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((res, rej) => {
      this.pending.set(id, { res, rej });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(method, fn) {
    if (!this.handlers.has(method)) this.handlers.set(method, []);
    this.handlers.get(method).push(fn);
  }
  async navigate(url) {
    const loaded = new Promise(res => this.on("Page.loadEventFired", res));
    await this.send("Page.navigate", { url });
    await loaded;
    await sleep(150); // settle
    // drop the one-shot handler list to avoid stale resolves piling up
    this.handlers.set("Page.loadEventFired", []);
  }
  async eval(expression) {
    const r = await this.send("Runtime.evaluate", { expression, returnByValue: true });
    if (r.exceptionDetails) throw new Error("eval failed: " + JSON.stringify(r.exceptionDetails));
    return r.result.value;
  }
  async center(selectorExpr) {
    // selectorExpr: JS expression yielding an element
    return this.eval(`(() => { const el = ${selectorExpr}; if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  }
  async click(selectorExpr) {
    const c = await this.center(selectorExpr);
    if (!c) throw new Error("element not found: " + selectorExpr);
    await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: c.x, y: c.y });
    await this.send("Input.dispatchMouseEvent", { type: "mousePressed", x: c.x, y: c.y, button: "left", buttons: 1, clickCount: 1 });
    await this.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: c.x, y: c.y, button: "left", buttons: 0, clickCount: 1 });
    await sleep(100);
    return c;
  }
  async tab() { // real keyboard Tab
    await this.send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9 });
    await this.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9 });
    await sleep(60);
  }
  async enter() { // correctly-formed Enter: keyDown WITH char text, as a physical keyboard produces
    await this.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, text: "\r", unmodifiedText: "\r" });
    await this.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
    await sleep(120);
  }
  async shot(path) {
    const r = await this.send("Page.captureScreenshot", { format: "png" });
    writeFileSync(path, Buffer.from(r.data, "base64"));
  }
  async close() { try { this.ws.close(); } catch {} try { this.proc.kill("SIGKILL"); } catch {} }
}

// ---------- transcript helper ----------
function logger(file) {
  const path = `${EV}/${file}`;
  writeFileSync(path, "");
  return (line) => { console.log(line); appendFileSync(path, line + "\n"); };
}
const state = () => `(() => ({
  rows: [...document.querySelectorAll("#task-list .task")].map(li => ({
    title: li.querySelector(".title").textContent, done: li.classList.contains("is-done") })),
  pct: document.getElementById("progress-pct").textContent,
  panelHidden: document.getElementById("progress-panel").hidden,
  panelDisplay: getComputedStyle(document.getElementById("progress-panel")).display,
  emptyHidden: document.getElementById("empty-state").hidden,
  emptyText: document.getElementById("empty-state").textContent,
  footer: document.getElementById("count-label").textContent,
  clearDisabled: document.getElementById("clear-done").disabled,
  activeChip: document.querySelector(".chip.is-active")?.dataset.filter,
  activeElement: document.activeElement ? (document.activeElement.id || document.activeElement.tagName) : null,
}))()`;

let failures = [];
function check(log, name, cond, detail) {
  const ok = !!cond;
  log(`  ${ok ? "PASS" : "FAIL"}  ${name}${detail !== undefined ? "  [" + detail + "]" : ""}`);
  if (!ok) failures.push(name);
  return ok;
}

// ---------- the ACs ----------
const b = await Browser.launch();
let dialogs = [];
b.on("Page.javascriptDialogOpening", p => { dialogs.push(p); b.send("Page.handleJavaScriptDialog", { accept: false }); });

try {
  // ===== AC5: filter "Done" active, 1 of 2 done -> ring still 50% =====
  {
    const log = logger("ac05-filter-done-ring-50pct.txt");
    log("== AC5: ring ignores the active filter ==");
    log(`navigate ${BASE}/?seed=[["A",1],["B",0]]  (1 of 2 done)`);
    await b.navigate(`${BASE}/?seed=%5B%5B%22A%22%2C1%5D%2C%5B%22B%22%2C0%5D%5D`);
    let s = await b.eval(state());
    log(`before click: pct=${s.pct} activeChip=${s.activeChip} rows=${JSON.stringify(s.rows)}`);
    log('click chip [data-filter="done"] (real CDP mouse event)');
    await b.click(`document.querySelector('.chip[data-filter="done"]')`);
    s = await b.eval(state());
    log(`after click: pct=${s.pct} activeChip=${s.activeChip} rows=${JSON.stringify(s.rows)}`);
    check(log, "AC5 filter 'done' is active", s.activeChip === "done", s.activeChip);
    check(log, "AC5 list shows only the 1 done row", s.rows.length === 1 && s.rows[0].done, JSON.stringify(s.rows));
    check(log, "AC5 ring still reads 50%", s.pct === "50%", s.pct);
    await b.shot(`${EV}/ac05-filter-done-ring-50pct.png`);
    log("screenshot -> ac05-filter-done-ring-50pct.png");
  }

  // ===== AC6: Clear done removes exactly the done rows, no confirm, footer "1 task" =====
  {
    const log = logger("ac06-clear-done-removes-done-rows.txt");
    log("== AC6: Clear done removes exactly the 2 done rows, no confirmation ==");
    dialogs = [];
    log(`navigate ${BASE}/?seed=[["Buy milk",1],["Walk dog",1],["Ship the repo",0]]`);
    await b.navigate(`${BASE}/?seed=${SEED3}`);
    let s = await b.eval(state());
    log(`before: rows=${JSON.stringify(s.rows)} footer="${s.footer}" pct=${s.pct}`);
    log("click #clear-done (real CDP mouse event); Page.javascriptDialogOpening watcher armed");
    await b.click(`document.getElementById("clear-done")`);
    s = await b.eval(state());
    log(`after: rows=${JSON.stringify(s.rows)} footer="${s.footer}" pct=${s.pct} clearDisabled=${s.clearDisabled}`);
    log(`javascript dialogs opened during click: ${dialogs.length}`);
    check(log, "AC6 exactly the 2 done rows removed, active row remains", s.rows.length === 1 && s.rows[0].title === "Ship the repo" && !s.rows[0].done, JSON.stringify(s.rows));
    check(log, "AC6 footer reads '1 task'", s.footer === "1 task", s.footer);
    check(log, "AC6 no confirmation dialog appeared", dialogs.length === 0, `${dialogs.length} dialogs`);
    await b.shot(`${EV}/ac06-clear-done-removes-done-rows.png`);
    log("screenshot -> ac06-clear-done-removes-done-rows.png");
  }

  // ===== AC7: reload WITHOUT seed -> the 1 task persisted =====
  {
    const log = logger("ac07-reload-persists.txt");
    log("== AC7: state persists across reload (no ?seed=) ==");
    log(`navigate ${BASE}/  (no seed; same browser profile as AC6)`);
    await b.navigate(`${BASE}/`);
    const s = await b.eval(state());
    const stored = await b.eval(`localStorage.getItem("tasklight.tasks.v1")`);
    log(`rows=${JSON.stringify(s.rows)} footer="${s.footer}"`);
    log(`localStorage["tasklight.tasks.v1"] = ${stored}`);
    check(log, "AC7 only 'Ship the repo' survived the reload", s.rows.length === 1 && s.rows[0].title === "Ship the repo", JSON.stringify(s.rows));
    check(log, "AC7 footer reads '1 task'", s.footer === "1 task", s.footer);
    check(log, "AC7 localStorage holds exactly that task", (JSON.parse(stored) || []).length === 1 && JSON.parse(stored)[0].title === "Ship the repo", stored);
    await b.shot(`${EV}/ac07-reload-persists.png`);
    log("screenshot -> ac07-reload-persists.png");
  }

  // ===== AC8: clear when ALL done -> list empty, panel hidden, empty-state shown =====
  {
    const log = logger("ac08-clear-all-empty-state.txt");
    log("== AC8: clearing when everything is done empties list, hides panel, shows empty state ==");
    dialogs = [];
    log(`navigate ${BASE}/?seed=[["A",1],["B",1]]  (2 of 2 done)`);
    await b.navigate(`${BASE}/?seed=%5B%5B%22A%22%2C1%5D%2C%5B%22B%22%2C1%5D%5D`);
    let s = await b.eval(state());
    log(`before: rows=${JSON.stringify(s.rows)} pct=${s.pct} panelDisplay=${s.panelDisplay}`);
    log("click #clear-done (real CDP mouse event)");
    await b.click(`document.getElementById("clear-done")`);
    s = await b.eval(state());
    log(`after: rows=${JSON.stringify(s.rows)} panelHidden=${s.panelHidden} panelDisplay=${s.panelDisplay} emptyHidden=${s.emptyHidden} footer="${s.footer}" activeElement=${s.activeElement} dialogs=${dialogs.length}`);
    check(log, "AC8 list is empty", s.rows.length === 0, JSON.stringify(s.rows));
    check(log, "AC8 panel hidden (computed display none)", s.panelHidden === true && s.panelDisplay === "none", `hidden=${s.panelHidden} display=${s.panelDisplay}`);
    check(log, "AC8 empty-state text shown", s.emptyHidden === false && s.emptyText.includes("Nothing here yet"), s.emptyText);
    check(log, "AC8 focus landed on composer input (sane focus target)", s.activeElement === "task-input", s.activeElement);
    await b.shot(`${EV}/ac08-clear-all-empty-state.png`);
    log("screenshot -> ac08-clear-all-empty-state.png");
  }

  // ===== AC9: checkbox toggle updates ring in place, no reload =====
  {
    const log = logger("ac09-toggle-updates-ring-in-place.txt");
    log("== AC9: toggling a checkbox recomputes the ring in place (no reload) ==");
    log(`navigate ${BASE}/?seed=[["Buy milk",1],["Walk dog",1],["Ship the repo",0]]  (67%)`);
    await b.navigate(`${BASE}/?seed=${SEED3}`);
    await b.eval(`window.__verifyNoReloadMarker = "marker-set-before-toggle"`);
    let s = await b.eval(state());
    log(`before: pct=${s.pct}; window marker set = "marker-set-before-toggle"`);
    log('click the checkbox of done row "Buy milk" (real CDP mouse event)');
    await b.click(`[...document.querySelectorAll("#task-list .task")].find(li => li.querySelector(".title").textContent === "Buy milk").querySelector("input[type=checkbox]")`);
    s = await b.eval(state());
    const marker = await b.eval(`window.__verifyNoReloadMarker ?? null`);
    log(`after: pct=${s.pct} rows=${JSON.stringify(s.rows)}`);
    log(`window marker after toggle: ${JSON.stringify(marker)} (a reload would have wiped it)`);
    check(log, "AC9 ring updated 67% -> 33%", s.pct === "33%", s.pct);
    check(log, "AC9 'Buy milk' is now not-done", s.rows.find(r => r.title === "Buy milk")?.done === false);
    check(log, "AC9 no page reload happened (marker survived)", marker === "marker-set-before-toggle", JSON.stringify(marker));
    await b.shot(`${EV}/ac09-toggle-updates-ring-in-place.png`);
    log("screenshot -> ac09-toggle-updates-ring-in-place.png");
  }

  // ===== AC10: Tab reaches Clear done; Enter activates it =====
  {
    const log = logger("ac10-keyboard-tab-enter.txt");
    log("== AC10: 'Clear done' reachable with Tab, activates with Enter (CDP key events) ==");
    log(`navigate ${BASE}/?seed=[["Buy milk",1],["Walk dog",1],["Ship the repo",0]]`);
    await b.navigate(`${BASE}/?seed=${SEED3}`);
    await b.eval(`document.body.focus()`); // start from the document, like a fresh keyboard user
    let reached = false;
    for (let i = 1; i <= 10; i++) {
      await b.tab();
      const a = await b.eval(`document.activeElement ? (document.activeElement.id || document.activeElement.textContent.trim() || document.activeElement.tagName) : null`);
      log(`Tab #${i} -> focus: ${a}`);
      if (a === "clear-done") { reached = true; break; }
    }
    const fv = await b.eval(`document.activeElement.id === "clear-done" && document.activeElement.matches(":focus-visible")`);
    log(`:focus-visible on #clear-done: ${fv}`);
    check(log, "AC10 Tab reaches #clear-done", reached);
    check(log, "AC10 focus is visible (:focus-visible matches)", fv === true, String(fv));
    await b.shot(`${EV}/ac10-keyboard-focus-on-clear-done.png`);
    log("screenshot (focus outline) -> ac10-keyboard-focus-on-clear-done.png");
    log("press Enter (keyDown with char text \\r + keyUp — what a physical keyboard produces)");
    await b.enter();
    const s = await b.eval(state());
    log(`after Enter: rows=${JSON.stringify(s.rows)} footer="${s.footer}" activeElement=${s.activeElement}`);
    check(log, "AC10 Enter activated the button (done rows cleared)", s.rows.length === 1 && s.rows[0].title === "Ship the repo", JSON.stringify(s.rows));
    check(log, "AC10 footer reads '1 task'", s.footer === "1 task", s.footer);
    await b.shot(`${EV}/ac10-keyboard-after-enter.png`);
    log("screenshot (after Enter) -> ac10-keyboard-after-enter.png");
  }

  // ===== AC11: 375px viewport, light + dark, no horizontal overflow, card styling =====
  {
    const log = logger("ac11-overflow-check.txt");
    log("== AC11: 375px-wide viewport, light and dark, no horizontal overflow ==");
    log("macOS headless Chrome clamps OS windows to ~500px wide, so the viewport is set");
    log("with CDP Emulation.setDeviceMetricsOverride {width:375, height:812, mobile:true,");
    log("deviceScaleFactor:2} — a true 375px CSS viewport (the caveat-documented approach).");
    await b.send("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 2, mobile: true });
    log(`navigate ${BASE}/?seed=[["Buy milk",1],["Walk dog",1],["Ship the repo",0]]`);
    await b.navigate(`${BASE}/?seed=${SEED3}`);

    const measure = `(() => { const p = document.getElementById("progress-panel"); const cs = getComputedStyle(p);
      return { innerWidth: window.innerWidth, scrollWidth: document.scrollingElement.scrollWidth,
        docScrollWidth: document.documentElement.scrollWidth,
        panelRight: Math.round(p.getBoundingClientRect().right), panelWidth: Math.round(p.getBoundingClientRect().width),
        colorScheme: matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light",
        bodyBg: getComputedStyle(document.body).backgroundColor,
        panelBg: cs.backgroundColor, panelBorder: cs.borderColor, panelRadius: cs.borderRadius, panelShadow: cs.boxShadow.slice(0, 60),
        taskBg: getComputedStyle(document.querySelector(".task")).backgroundColor }; })()`;

    let m = await b.eval(measure);
    log(`LIGHT: ${JSON.stringify(m, null, 1)}`);
    check(log, "AC11 light: viewport is really 375px", m.innerWidth === 375, m.innerWidth);
    check(log, "AC11 light: no horizontal overflow (scrollWidth == 375)", m.scrollWidth === 375 && m.docScrollWidth === 375, `${m.scrollWidth}/${m.docScrollWidth}`);
    check(log, "AC11 light: panel fits inside viewport", m.panelRight <= 375, m.panelRight);
    check(log, "AC11 light: panel uses the card surface (same bg as .task card)", m.panelBg === m.taskBg, `${m.panelBg} vs ${m.taskBg}`);
    await b.shot(`${EV}/ac11-mobile-375-light.png`);
    log("screenshot -> ac11-mobile-375-light.png");

    log("switch color scheme: Emulation.setEmulatedMedia prefers-color-scheme=dark, re-render");
    await b.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] });
    await sleep(200);
    m = await b.eval(measure);
    log(`DARK: ${JSON.stringify(m, null, 1)}`);
    check(log, "AC11 dark: prefers-color-scheme is dark", m.colorScheme === "dark", m.colorScheme);
    check(log, "AC11 dark: dark tokens active (body bg #191b20)", m.bodyBg === "rgb(25, 27, 32)", m.bodyBg);
    check(log, "AC11 dark: card token on panel (#22252c)", m.panelBg === "rgb(34, 37, 44)", m.panelBg);
    check(log, "AC11 dark: no horizontal overflow (scrollWidth == 375)", m.scrollWidth === 375 && m.docScrollWidth === 375, `${m.scrollWidth}/${m.docScrollWidth}`);
    check(log, "AC11 dark: panel fits inside viewport", m.panelRight <= 375, m.panelRight);
    await b.shot(`${EV}/ac11-mobile-375-dark.png`);
    log("screenshot -> ac11-mobile-375-dark.png");
    await b.send("Emulation.setEmulatedMedia", { features: [] });
    await b.send("Emulation.clearDeviceMetricsOverride");
  }
} finally {
  await b.close();
}

console.log("\n==== RESULT ====");
if (failures.length) { console.log("FAILED CHECKS:"); for (const f of failures) console.log(" - " + f); process.exit(1); }
console.log("all scripted checks passed");
