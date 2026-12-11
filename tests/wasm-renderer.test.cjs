// Obsidian's window is an Electron renderer, where Emscripten takes its browser code path
// (no Node require, no file reads) instead of its Node one. Pretend to be one.
const test = require("node:test");
const assert = require("node:assert");
globalThis.window ??= globalThis;
const original = process.type;
process.type = "renderer";
const { mkdtempSync } = require("fs");
const { tmpdir } = require("os");
const { join } = require("path");
const { WasmSession } = require("./build/session.cjs");

test("wasm: plays in the renderer-style environment", async () => {
  const events = await new Promise((resolve, reject) => {
    const events = [];
    const session = new WasmSession({
      story: join(__dirname, "fixtures", "zork1.z3"),
      saveDirectory: mkdtempSync(join(tmpdir(), "zmp-wasm-")),
      onEvent: (e) => { events.push(e); if (e.t === "prompt") { session.stop(); resolve(events); } },
      onExit: (code, error) => error && reject(new Error(error)),
    });
    session.start();
    setTimeout(() => reject(new Error("timeout")), 15000);
  });
  assert.match(events.filter((e) => e.t === "text").flatMap((e) => e.lines).join("\n"), /West of House/);
  process.type = original;
});
