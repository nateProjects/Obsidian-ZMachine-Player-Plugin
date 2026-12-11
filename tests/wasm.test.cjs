// Runs the built-in WebAssembly engine (Bocfel) against Microsoft's MIT-licensed Zork I build.
const test = require("node:test");
globalThis.window ??= globalThis;
const assert = require("node:assert");
const { mkdtempSync, readdirSync, readFileSync, existsSync } = require("fs");
const { tmpdir } = require("os");
const { join } = require("path");
const { WasmSession } = require("./build/session.cjs");

const story = join(__dirname, "fixtures", "zork1.z3");

/** Drive a session: send each command at the next ">" prompt; `after` runs at the end. */
function play(commands, { saveDirectory } = {}) {
  return new Promise((resolve, reject) => {
    const events = [];
    const queue = [...commands];
    const saves = saveDirectory || mkdtempSync(join(tmpdir(), "zmp-wasm-"));
    const session = new WasmSession({
      story, saveDirectory: saves,
      onEvent: (e) => {
        events.push(e);
        if (e.t === "prompt") {
          if (queue.length) setTimeout(() => session.send(queue.shift()), 5);
          else session.stop();
        }
      },
      onExit: (code, error) => (error ? reject(new Error(error)) : resolve({ events, saves, session })),
    });
    session.start();
    setTimeout(() => { session.stop(); reject(new Error("timeout")); }, 15000);
  });
}

const allText = (events) => events.filter((e) => e.t === "text").flatMap((e) => e.lines).join("\n");

test("wasm: plays opening turns, with a real status line and '>' prompts", async () => {
  const { events, session } = await play(["open mailbox", "read leaflet"]);
  assert.equal(session.info.version, 3);
  assert.equal(session.info.catalogId, "zork1");
  const text = allText(events);
  assert.match(text, /West of House/);
  assert.match(text, /Opening the small mailbox reveals a leaflet/);
  assert.match(text, /WELCOME TO ZORK/);
  assert.doesNotMatch(text, /open mailbox/, "typed commands are echoed as echo events, not text");
  const prompts = events.filter((e) => e.t === "prompt");
  assert.equal(prompts.length, 3);
  assert.ok(prompts.every((p) => p.kind === "line" && p.text === ">"), JSON.stringify(prompts));
  assert.deepEqual(events.filter((e) => e.t === "echo").map((e) => e.text), ["open mailbox", "read leaflet"]);
  const status = events.filter((e) => e.t === "status");
  assert.ok(status.length >= 3);
  assert.match(status.at(-1).text, /^West of House\s+Score: 0\s+Moves: 2$/);
});

test("wasm: SAVE typed by the player asks for a name like dfrotz, and RESTORE brings it back", async () => {
  const first = await play(["open mailbox", "take leaflet", "save", "mine.qzl"]);
  const asked = first.events.filter((e) => e.t === "prompt").map((e) => e.text);
  assert.ok(asked.some((t) => /file ?name/i.test(t) && t.includes("[zork1.qzl]")), asked.join("|"));
  assert.ok(readdirSync(first.saves).includes("mine.qzl"));
  const second = await play(["restore", "mine.qzl", "inventory"], { saveDirectory: first.saves });
  assert.match(allText(second.events), /leaflet/);
});

test("wasm: hidden autosave and restore stay off screen and resume the game", async () => {
  const saves = mkdtempSync(join(tmpdir(), "zmp-wasm-"));
  const shown = [];
  const result = await new Promise((resolve, reject) => {
    const session = new WasmSession({
      story, saveDirectory: saves,
      onEvent: (e) => {
        shown.push(e);
        if (e.t !== "prompt") return;
        const n = shown.filter((x) => x.t === "prompt").length;
        if (n === 1) setTimeout(() => session.send("open mailbox"), 5);
        else if (n === 2) setTimeout(() => session.send("take leaflet"), 5);
        else if (n === 3) {
          const before = shown.length;
          session.quietSave().then(async (r) => {
            const second = await session.quietSave(); // overwrite must work too
            resolve({ r, second, session, leaked: shown.slice(before) });
          }, reject);
        }
      },
      onExit: () => {},
    });
    session.start();
    setTimeout(() => reject(new Error("timeout")), 15000);
  });
  assert.equal(result.r.ok, true);
  assert.equal(result.second.ok, true);
  assert.ok(existsSync(join(saves, "autosave.qzl")));
  const leaked = result.leaked.filter((e) => e.t === "text" || e.t === "echo");
  assert.deepEqual(leaked, [], "nothing from the save dialogue reaches the screen");
  result.session.stop();

  // Now restore it in a fresh session at the first prompt.
  const restored = await new Promise((resolve, reject) => {
    const events = [];
    const session = new WasmSession({
      story, saveDirectory: saves,
      onEvent: (e) => {
        events.push(e);
        if (e.t === "prompt" && !session.__done) {
          session.__done = true;
          session.quietRestore().then((r) => {
            setTimeout(() => { session.send("inventory"); }, 5);
            session.__r = r;
          }, reject);
        } else if (e.t === "prompt" && events.filter((x) => x.t === "prompt").length >= 2 && session.__r) {
          resolve({ events, r: session.__r });
          session.stop();
        }
      },
      onExit: () => {},
    });
    session.start();
    setTimeout(() => reject(new Error("timeout")), 15000);
  });
  assert.equal(restored.r.ok, true);
  const status = restored.events.filter((e) => e.t === "status").at(-1).text;
  assert.match(status, /Moves: 3/, status); // two turns before the save, then INVENTORY
});

test("wasm: restoring a file that is not there reports failure", async () => {
  const saves = mkdtempSync(join(tmpdir(), "zmp-wasm-"));
  const r = await new Promise((resolve, reject) => {
    const session = new WasmSession({
      story, saveDirectory: saves,
      onEvent: (e) => { if (e.t === "prompt" && !session.__x) { session.__x = 1; session.quietRestore("nothing.qzl").then(resolve, reject); } },
      onExit: () => {},
    });
    session.start();
    setTimeout(() => reject(new Error("timeout")), 15000);
  });
  assert.equal(r.ok, false);
});

test("wasm: quitting the game ends the session", async () => {
  const { events, session } = await new Promise((resolve, reject) => {
    const events = [];
    const session = new WasmSession({
      story, saveDirectory: mkdtempSync(join(tmpdir(), "zmp-wasm-")),
      onEvent: (e) => { events.push(e); if (e.t === "prompt" && !session.__q) { session.__q = 1; session.send("quit"); } else if (e.t === "prompt") session.send("y"); },
      onExit: (code) => resolve({ events, session, code }),
    });
    session.start();
    setTimeout(() => { session.stop(); reject(new Error("timeout")); }, 15000);
  });
  assert.ok(allText(events).match(/score/i));
  assert.equal(session.running, false);
});

// Saves are Quetzal either way, so the two engines can pick up each other's games.
const { DfrotzSession, findDfrotz } = require("./build/session.cjs");
const dfrotzPath = process.env.DFROTZ || findDfrotz("");
const haveDfrotz = require("fs").existsSync(dfrotzPath);

test("wasm: restores a save made by dfrotz, and dfrotz restores one made by wasm", { skip: !haveDfrotz && "dfrotz not installed" }, async () => {
  const run = (Session, extra, commands, saveDirectory) =>
    new Promise((resolve, reject) => {
      const events = [];
      const queue = [...commands];
      const session = new Session({
        story, saveDirectory, ...extra,
        onEvent: (e) => {
          events.push(e);
          if (e.t === "prompt") {
            if (queue.length) setTimeout(() => session.send(queue.shift()), 5);
            else session.stop();
          }
        },
        onExit: (code, error) => (error ? reject(new Error(error)) : resolve(events)),
      });
      session.start();
      setTimeout(() => { session.stop(); reject(new Error("timeout")); }, 15000);
    });

  const dir = mkdtempSync(join(tmpdir(), "zmp-cross-"));
  await run(DfrotzSession, { dfrotz: dfrotzPath }, ["open mailbox", "take leaflet", "save", "from-dfrotz.qzl"], dir);
  const a = await run(WasmSession, {}, ["restore", "from-dfrotz.qzl", "inventory"], dir);
  assert.match(allText(a), /leaflet/, "wasm restored dfrotz's save");

  await run(WasmSession, {}, ["open mailbox", "take leaflet", "save", "from-wasm.qzl"], dir);
  const b = await run(DfrotzSession, { dfrotz: dfrotzPath }, ["restore", "from-wasm.qzl", "inventory"], dir);
  assert.match(allText(b), /leaflet/, "dfrotz restored wasm's save");
});

test("wasm: rows of the upper window below the status line are reported, and cleared when the window closes", () => {
  const events = [];
  const session = new WasmSession({ story, saveDirectory: mkdtempSync(join(tmpdir(), "zmp-wasm-")), onEvent: (e) => events.push(e), onExit: () => {} });
  const row = (n, text) => ({ line: n, content: [{ style: "normal", text }] });
  session.update({ type: "update", gen: 1,
    windows: [{ id: 2, type: "buffer" }, { id: 3, type: "grid", top: 0, gridheight: 4 }],
    content: [{ id: 3, clear: true, lines: [row(0, " Study    Score: 0 "), row(2, "      Let Rome in Tiber melt,"), row(3, "      -- Shakespeare")] }] });
  assert.deepEqual(events.filter((e) => e.t === "upper").at(-1).lines, ["", "      Let Rome in Tiber melt,", "      -- Shakespeare"]);
  assert.match(events.filter((e) => e.t === "status").at(-1).text, /^Study\s+Score: 0$/);
  // Window shrinks back to the status line: the box is gone.
  session.update({ type: "update", gen: 2, windows: [{ id: 2, type: "buffer" }, { id: 3, type: "grid", top: 0, gridheight: 1 }] });
  assert.deepEqual(events.filter((e) => e.t === "upper").at(-1).lines, []);
});
