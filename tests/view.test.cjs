// Drives StoryView (with a mocked Obsidian API in jsdom) against the real dfrotz and Zork I.
const test = require("node:test");
const assert = require("node:assert");
const { JSDOM } = require("jsdom");
const { mkdtempSync, mkdirSync, copyFileSync, existsSync, readFileSync } = require("fs");
const { tmpdir } = require("os");
const { join } = require("path");

const dom = new JSDOM("<!doctype html><body></body>");
Object.assign(globalThis, { window: dom.window, document: dom.window.document, activeDocument: dom.window.document, activeWindow: dom.window, HTMLElement: dom.window.HTMLElement, KeyboardEvent: dom.window.KeyboardEvent });
dom.window.requestAnimationFrame = (cb) => setTimeout(cb, 0);
const { makeView } = require("./build/view.cjs");

const vault = mkdtempSync(join(tmpdir(), "zmp-vault-"));
mkdirSync(join(vault, "Games"));
copyFileSync(join(__dirname, "fixtures", "zork1.z3"), join(vault, "Games", "zork1.z3"));
const settings = { dfrotzPath: process.env.DFROTZ || "" };

const until = async (check, what, ms = 8000) => {
  const end = Date.now() + ms;
  const t0 = Date.now(); while (Date.now() < end) { if (check()) { if (process.env.TRACE) console.log("  waited", Date.now() - t0, "ms for", what); return; } await new Promise((r) => setTimeout(r, 20)); }
  throw new Error(`timed out (${ms}ms) waiting for ${what}: ${globalThis.__last?.() ?? ""}`);
};
const text = (v) => [...v.contentEl.querySelectorAll(".zmp-line")].map((e) => e.textContent).join("\n");
const ready = (v) => !v.inputEl.disabled && v.prompt && !v.session?.busy;
function type(v, command) {
  v.inputEl.value = command;
  v.inputEl.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Enter" }));
}
async function open() {
  const h = makeView(vault, settings);
  const file = h.file("Games/zork1.z3");
  await h.view.onOpen();
  h.view.file = file;
  globalThis.__last = () => text(h.view).slice(-400) + " | prompt=" + JSON.stringify(h.view.prompt) + " busy=" + h.view.session?.busy + " disabled=" + h.view.inputEl.disabled + " quiet=" + JSON.stringify(h.view.session?.quiet && {step: h.view.session.quiet.step, verb: h.view.session.quiet.verb, cap: h.view.session.quiet.captured});
  await h.view.onLoadFile(file);
  return h.view;
}

const saveDir = join(vault, "Interactive Fiction", "Saves", "zork1");

test("plays, autosaves each turn, writes a transcript", async () => {
  const v = await open();
  await until(() => ready(v) && /West of House/.test(text(v)), "opening");
  type(v, "north");
  await until(() => existsSync(join(saveDir, "autosave.qzl.json")) && ready(v), "autosave");
  const shown = text(v);
  assert.match(shown, />north/);
  assert.match(shown, /North of House/);
  assert.doesNotMatch(shown, /filename|Overwrite|^Ok\.$/m);
  // dfrotz 2.54 leaves the v3 status line blank (room guess shown); 2.55+ gives the real one.
  assert.ok(v.statusEl.textContent.startsWith("North of House"), "status shows the room: " + v.statusEl.textContent);
  await v.onClose();
  const md = readFileSync(join(vault, "Interactive Fiction", "Transcripts", "zork1 transcript.md"), "utf8");
  assert.match(md, /^## Session/);
  assert.match(md, /\*\*> north\*\*/);
  assert.match(md, /North of House/);
});

test("reopening resumes from the autosave", async () => {
  const v = await open();
  await until(() => ready(v) && v.contentEl.querySelector(".zmp-resumed"), "resume");
  assert.match(text(v), /North of House/);
  const banners = [...v.contentEl.querySelectorAll(".zmp-line")].filter((e) => /ZORK I: The Great/.test(e.textContent));
  assert.equal(banners.length, 1, "the new start-up banner is held back behind the snapshot");
  assert.ok(banners[0].classList.contains("zmp-earlier"));
  type(v, "score");
  await until(() => /in 1 move/.test(text(v)), "score after restore");
  await v.restart(true);
  await until(() => ready(v) && /West of House/.test(text(v)), "fresh start");
  assert.ok(!v.contentEl.querySelector(".zmp-resumed"));
  assert.match(text(v), /New game/);
  await v.onClose();
});

test("autosave on close only, when per-turn is off", async () => {
  settings.autosave = "close";
  const v = await open();
  await until(() => ready(v), "prompt");
  const before = readFileSync(join(saveDir, "autosave.qzl"));
  type(v, "east");
  await until(() => /Behind House/.test(text(v)) && ready(v), "east");
  assert.deepEqual(readFileSync(join(saveDir, "autosave.qzl")), before, "should not save per turn");
  await v.onClose();
  assert.notDeepEqual(readFileSync(join(saveDir, "autosave.qzl")), before, "should save on close");
  delete settings.autosave;
});

test("a missing dfrotz gives a clear error", async () => {
  settings.engine = "dfrotz";
  settings.dfrotzPath = "/nonexistent/dfrotz";
  const v = await open();
  await until(() => v.contentEl.querySelector(".zmp-error"), "error");
  assert.match(text(v), /Could not find dfrotz/);
  settings.dfrotzPath = process.env.DFROTZ || "";
  delete settings.engine;
});

test("restarting mid-autosave leaks nothing into the new game", async () => {
  const v = await open();
  await until(() => ready(v), "prompt");
  type(v, "inventory");
  await until(() => v.session?.busy, "autosave to begin", 3000).catch(() => {});
  await v.restart(true);
  await until(() => ready(v) && /West of House/.test(text(v)), "fresh start");
  await new Promise((r) => setTimeout(r, 300));
  assert.doesNotMatch(text(v), /filename|Autosave isn't working|dfrotz stopped/);
  await v.onClose();
});

const { listSaves, saveFileName } = require("./build/view.cjs");

test("save names are cleaned and never replace the autosave", () => {
  assert.equal(saveFileName("West of House 2026-12-11 10.30"), "West of House 2026-12-11 10.30.qzl");
  assert.equal(saveFileName("../../etc/passwd"), "etcpasswd.qzl");
  assert.equal(saveFileName("  Autosave "), undefined);
  assert.equal(saveFileName("???"), undefined);
});

test("named save, then restore it from the list", async () => {
  const v = await open();
  await until(() => ready(v), "prompt");
  // Resumes Behind House, where the previous test left the autosave.
  type(v, "south");
  await until(() => /South of House/.test(text(v)) && ready(v), "south");
  v.request({ kind: "save", file: "South side.qzl" });
  await until(() => /Saved “South side”/.test(text(v)) && ready(v), "named save");
  const saves = listSaves(saveDir);
  const named = saves.find((s) => s.name === "South side");
  assert.ok(named, `saves: ${saves.map((s) => s.name)}`);
  assert.ok(named.snapshot.lines.some((l) => /South of House/.test(l.text)), "named save has a screen snapshot");
  assert.ok(saves.some((s) => s.auto && s.name === "Autosave"));

  type(v, "east");
  await until(() => /Behind House/.test(text(v).split(">east").pop()) && ready(v), "back east");
  v.request({ kind: "restore", entry: named });
  await until(() => /Restored “South side”/.test(text(v)) && ready(v), "restore");
  type(v, "look");
  await until(() => /South of House/.test(text(v).split(">look").pop() || "") && ready(v), "look after restore");
  await v.onClose();
});

test("a bare Enter at SAVE's filename prompt does not overwrite the autosave", async () => {
  const v = await open();
  await until(() => ready(v), "prompt");
  type(v, "look");
  await until(() => existsSync(join(saveDir, "autosave.qzl")) && ready(v) && v.turnsSinceSave === 0, "autosave");
  const before = readFileSync(join(saveDir, "autosave.qzl"));
  type(v, "save");
  await until(() => /autosave\.qzl/.test(v.prompt?.text || ""), "filename prompt offering autosave.qzl");
  type(v, "");
  await until(() => existsSync(join(saveDir, "zork1.qzl")), "save under the game's own name");
  await until(() => ready(v), "prompt after save");
  await v.onClose();
});
