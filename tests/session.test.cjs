// Runs the real dfrotz against Microsoft's MIT-licensed Zork I build.
const test = require("node:test");
// The plugin uses window timers (Obsidian's guideline); in Node, the global object stands in.
globalThis.window ??= globalThis;
const assert = require("node:assert");
const { mkdtempSync, readdirSync } = require("fs");
const { tmpdir } = require("os");
const { join } = require("path");
const { DfrotzSession, findDfrotz, storyInput, createStoryParser } = require("./build/session.cjs");

const story = join(__dirname, "fixtures", "zork1.z3");
const dfrotz = process.env.DFROTZ || findDfrotz("");

function play(commands, { saveDirectory } = {}) {
  return new Promise((resolve, reject) => {
    const events = [];
    const queue = [...commands];
    const saves = saveDirectory || mkdtempSync(join(tmpdir(), "zmp-"));
    const session = new DfrotzSession({
      dfrotz, story, saveDirectory: saves,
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
    setTimeout(() => { session.stop(); reject(new Error("timeout")); }, 10000);
  });
}

const allText = (events) => events.filter((e) => e.t === "text").flatMap((e) => e.lines).join("\n");

test("plays opening turns and parses prompts", async () => {
  const { events, session } = await play(["open mailbox", "read leaflet"]);
  assert.equal(session.info.version, 3);
  assert.equal(session.info.catalogId, "zork1");
  const text = allText(events);
  assert.match(text, /West of House/);
  assert.match(text, /Opening the small mailbox reveals a leaflet/);
  assert.match(text, /WELCOME TO ZORK/);
  assert.doesNotMatch(text, /^\d\d[ >]/m, "line markup leaked into text");
  const prompts = events.filter((e) => e.t === "prompt");
  assert.equal(prompts.length, 3);
  assert.deepEqual(prompts[0], { t: "prompt", kind: "line", text: ">" });
  assert.deepEqual(events.filter((e) => e.t === "echo").map((e) => e.text), ["open mailbox", "read leaflet"]);
});

test("save writes a Quetzal file and restore reads it back", async () => {
  const first = await play(["open mailbox", "take leaflet", "save", "mysave", "quit", "y"]);
  const files = readdirSync(first.saves);
  assert.ok(files.some((f) => /^mysave/.test(f)), `save files: ${files}`);
  const second = await play(["restore", "mysave", "inventory"], { saveDirectory: first.saves });
  assert.match(allText(second.events), /leaflet/i);
});

test("backslashes cannot reach dfrotz's runtime commands", () => {
  assert.equal(storyInput("\\help", "line").write, "\\\\help\n");
  assert.equal(storyInput("x\nsecond", "line").write, "x\n");
  assert.equal(storyInput("abc", "key").write, "a\n");
});

test("parser keeps blank-row gaps and reads the status row", async () => {
  const events = [];
  const p = createStoryParser((e) => events.push(e), { idle: 5 });
  p.push("01  West of House     Score: 0\n03  one\n06  two\n99> >");
  assert.deepEqual(events[0], { t: "status", text: "West of House     Score: 0" });
  assert.deepEqual(events[1], { t: "text", lines: ["one", "", "", "two"] });
  assert.equal(events.at(-1).t, "prompt");
});

test("quiet autosave and restore stay off screen and resume the game", async () => {
  const saves = mkdtempSync(join(tmpdir(), "zmp-"));
  const run = (script) => new Promise((resolve, reject) => {
    const events = [];
    let session;
    let prompts = 0;
    session = new DfrotzSession({
      dfrotz, story, saveDirectory: saves,
      onEvent: (e) => {
        events.push(e);
        if (e.t === "prompt" && !session.busy) {
          prompts++;
          Promise.resolve(script(session, prompts)).catch(reject);
        }
      },
      onExit: () => resolve(events),
    });
    session.start();
    setTimeout(() => { session.stop(); reject(new Error("timeout")); }, 10000);
  });

  const results = [];
  const first = await run(async (s, n) => {
    if (n === 1) s.send("north");
    else if (n === 2) {
      results.push(await s.quietSave());
      results.push(await s.quietSave()); // second save must answer the overwrite question
      s.stop();
    }
  });
  assert.deepEqual(results.map((r) => r.ok), [true, true]);
  assert.ok(readdirSync(saves).includes("autosave.qzl"));
  const shown = allText(first);
  assert.doesNotMatch(shown, /filename|Overwrite|Ok\./, "save exchange leaked to screen");
  assert.ok(!first.some((e) => e.t === "echo" && e.text === "save"));

  let restored;
  const second = await run(async (s, n) => {
    if (n === 1) restored = await s.quietRestore();
    else if (n === 2) s.send("score"); // the prompt after a restore is passed through
    else s.stop();
  });
  assert.equal(restored.ok, true);
  assert.match(allText(second), /in 1 move/);
});

test("quiet restore of a missing file reports failure", async () => {
  const saves = mkdtempSync(join(tmpdir(), "zmp-"));
  const result = await new Promise((resolve, reject) => {
    let session;
    session = new DfrotzSession({
      dfrotz, story, saveDirectory: saves,
      onEvent: (e) => {
        if (e.t === "prompt" && !session.busy) session.quietRestore("nothing.qzl").then((r) => { session.stop(); resolve(r); });
      },
      onExit: () => {},
    });
    session.start();
    setTimeout(() => reject(new Error("timeout")), 10000);
  });
  assert.equal(result.ok, false);
});

// ---- Games that take RESTORE at their first prompt (fake dfrotz, see tests/fixtures/fake-dfrotz.cjs)

const fake = join(__dirname, "fixtures", "fake-dfrotz.cjs");
function fakeStory(name) {
  const dir = mkdtempSync(join(tmpdir(), "zmp-fake-"));
  const file = join(dir, name);
  // Zork I's bytes with a serial no catalogue knows, so the game is identified by its file name.
  const bytes = require("fs").readFileSync(story);
  bytes.write("999999", 0x12, "latin1");
  require("fs").writeFileSync(file, bytes);
  return file;
}

test("a first-prompt game resumes at its '>>' question", async () => {
  process.env.FAKE_GATE = "1";
  const saves = mkdtempSync(join(tmpdir(), "zmp-"));
  require("fs").writeFileSync(join(saves, "autosave.qzl"), "Archive Room");
  const storyFile = fakeStory("bureaucracy.z4");
  const result = await new Promise((resolve, reject) => {
    let session, step = 0;
    const events = [];
    session = new DfrotzSession({
      dfrotz: fake, story: storyFile, saveDirectory: saves,
      onEvent: async (e) => {
        events.push(e);
        if (e.t !== "prompt" || session.busy) return;
        step++;
        if (step === 1) {
          assert.equal(session.info.restoresAtFirstPrompt, true);
          assert.equal(session.atCommandPrompt, false);
          assert.equal(session.canRestore, true);
          const r = await session.quietRestore();
          assert.equal(r.ok, true);
        } else if (step === 2) session.send("look");
        else { session.stop(); resolve(events); }
      },
      onExit: () => {},
    });
    session.start();
    setTimeout(() => reject(new Error("timeout")), 5000);
  });
  delete process.env.FAKE_GATE;
  assert.match(allText(result), /Archive Room/);
});

test("an ordinary game does not restore at a non-'>' first prompt", async () => {
  process.env.FAKE_GATE = "1";
  const storyFile = fakeStory("othergame.z5");
  const ok = await new Promise((resolve) => {
    let session;
    session = new DfrotzSession({
      dfrotz: fake, story: storyFile, saveDirectory: mkdtempSync(join(tmpdir(), "zmp-")),
      onEvent: (e) => { if (e.t === "prompt") { const c = session.canRestore; session.stop(); resolve(c); } },
      onExit: () => {},
    });
    session.start();
  });
  delete process.env.FAKE_GATE;
  assert.equal(ok, false);
});

test("rows wrapped at the screen width are joined; real line ends are kept", () => {
  const { rejoinWrapped } = require("./build/session.cjs");
  const long = "word ".repeat(49).trim() + " candy"; // 251 characters, as dfrotz wraps at 255
  assert.ok(long.length >= 240 && long.length <= 255);
  assert.deepEqual(rejoinWrapped([long, "apple whose fruit is rotten.", "", "Next paragraph."]), [`${long} apple whose fruit is rotten.`, "", "Next paragraph."]);
  assert.deepEqual(rejoinWrapped(["West of House", "You are here.", "There is a mailbox."]), ["West of House", "You are here.", "There is a mailbox."]);
});
