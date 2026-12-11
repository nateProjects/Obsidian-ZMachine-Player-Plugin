// Map, room notes, transcript headings and modes, game notes, story panel state — through the view.
const test = require("node:test");
const assert = require("node:assert");
const { JSDOM } = require("jsdom");
const { mkdtempSync, mkdirSync, copyFileSync, existsSync, readFileSync, readdirSync } = require("fs");
const { tmpdir } = require("os");
const { join } = require("path");

const dom = new JSDOM("<!doctype html><body></body>");
Object.assign(globalThis, { window: dom.window, document: dom.window.document, activeDocument: dom.window.document, activeWindow: dom.window, HTMLElement: dom.window.HTMLElement, KeyboardEvent: dom.window.KeyboardEvent });
dom.window.requestAnimationFrame = (cb) => setTimeout(cb, 0);
const { makeView } = require("./build/view.cjs");

const until = async (check, what, ms = 8000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (check()) return; await new Promise((r) => setTimeout(r, 20)); }
  throw new Error(`timed out waiting for ${what}`);
};
const ready = (v) => !v.inputEl.disabled && v.prompt && !v.session?.busy;
async function play(v, commands) {
  for (const c of commands) {
    await until(() => ready(v), `prompt before ${c}`);
    const before = v.turnIndex;
    v.inputEl.value = c;
    v.inputEl.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Enter" }));
    await until(() => v.turnIndex > before && ready(v), `turn "${c}"`);
  }
}
function newVault() {
  const vault = mkdtempSync(join(tmpdir(), "zmp-notes-"));
  mkdirSync(join(vault, "Games"));
  copyFileSync(join(__dirname, "fixtures", "zork1.z3"), join(vault, "Games", "zork1.z3"));
  return vault;
}
async function open(vault, settings) {
  const h = makeView(vault, { dfrotzPath: process.env.DFROTZ || "", autosave: "off", autoResume: false, ...settings });
  const file = h.file("Games/zork1.z3");
  await h.view.onOpen();
  h.view.file = file;
  await h.view.onLoadFile(file);
  await until(() => ready(h.view) && h.view.turnIndex === 1, "opening");
  return h;
}

test("map, room notes and room headings follow the player", async () => {
  const vault = newVault();
  const { view } = await open(vault, { roomNotes: true });
  await play(view, ["n", "n", "climb tree", "d", "s"]);
  await view.gameFiles.settled();
  await view.onClose();
  await view.transcript.settled();

  const map = JSON.parse(readFileSync(join(vault, "Interactive Fiction/zork1/zork1 map.canvas"), "utf8"));
  const rooms = map.nodes.map((n) => /\|([^\]]+)\]\]/.exec(n.text)[1]).sort();
  assert.ok(map.nodes.every((n) => n.type === "text" && n.text.includes("[[Interactive Fiction/zork1/Rooms/")));
  assert.match(map.nodes.find((n) => n.text.includes("|Up a Tree]]")).text, /\n\nYou are about 10 feet above the ground/);
  assert.deepEqual(rooms, ["Forest Path", "North of House", "Up a Tree", "West of House"]);
  const labels = map.edges.map((e) => e.label).sort();
  assert.deepEqual(labels, ["climb tree ↔ down", "n", "n ↔ s"]);

  const note = readFileSync(join(vault, "Interactive Fiction/zork1/Rooms/Up a Tree.md"), "utf8");
  assert.match(note, /^> You are about 10 feet above the ground/);
  assert.match(note, /Game: \[\[Interactive Fiction\/zork1\/zork1 notes\|zork1\]\]/);

  const transcript = readFileSync(join(vault, "Interactive Fiction/Transcripts/zork1 transcript.md"), "utf8");
  assert.match(transcript, /### \[\[Interactive Fiction\/zork1\/Rooms\/West of House\|West of House\]\]/);
  assert.match(transcript, /\*\*> climb tree\*\*\n\n### \[\[Interactive Fiction\/zork1\/Rooms\/Up a Tree\|Up a Tree\]\]/);
  assert.match(transcript, /Release 119 \/ Serial number 880429\n\n### \[\[Interactive Fiction\/zork1\/Rooms\/West of House\|West of House\]\]\nYou are standing/, "opening heading replaces the room line, after the banner");
  assert.doesNotMatch(transcript, /\|Up a Tree\]\]\n+Up a Tree\n/, "room name not repeated under its heading");
});

test("without room notes: text cards and plain headings; maps can be off", async () => {
  const vault = newVault();
  const { view } = await open(vault, { roomNotes: false });
  await play(view, ["n"]);
  await view.gameFiles.settled();
  await view.onClose();
  await view.transcript.settled();
  const map = JSON.parse(readFileSync(join(vault, "Interactive Fiction/zork1/zork1 map.canvas"), "utf8"));
  assert.deepEqual(map.nodes.map((n) => n.text.split("\n")[0]).sort(), ["**North of House**", "**West of House**"]);
  assert.ok(!existsSync(join(vault, "Interactive Fiction/zork1/Rooms")));
  assert.match(readFileSync(join(vault, "Interactive Fiction/Transcripts/zork1 transcript.md"), "utf8"), /### North of House/);

  const vault2 = newVault();
  const { view: v2 } = await open(vault2, { autoMap: false });
  await play(v2, ["n"]);
  await v2.gameFiles.settled();
  await v2.onClose();
  assert.ok(!existsSync(join(vault2, "Interactive Fiction/zork1/zork1 map.canvas")));
});

test("story panel state: room, inventory, links", async () => {
  const vault = newVault();
  const { view } = await open(vault, { roomNotes: true });
  assert.equal(view.storyState().inventory, undefined);
  await play(view, ["open mailbox", "take leaflet", "i"]);
  const state = view.storyState();
  assert.equal(state.room, "West of House");
  assert.deepEqual(state.inventory.items, ["A leaflet"]);
  assert.equal(state.mapPath, "Interactive Fiction/zork1/zork1 map.canvas");
  assert.equal(state.roomNotePath, "Interactive Fiction/zork1/Rooms/West of House.md");
  assert.ok(view.statusEl.textContent.startsWith("West of House"), "status shows the room: " + view.statusEl.textContent);
  await view.onClose();
});

test("game notes note is created from a template", async () => {
  const vault = newVault();
  const h = await open(vault, {});
  await h.view.gameFiles.openNotes();
  const notes = readFileSync(join(vault, "Interactive Fiction/zork1/zork1 notes.md"), "utf8");
  assert.match(notes, /^Map: \[\[/);
  assert.match(notes, /> \[!tip\]- /);
  assert.deepEqual(h.opened, ["Interactive Fiction/zork1/zork1 notes.md"]);
  await h.view.onClose();
});

test("transcript per session, and daily notes falling back when the plugin is off", async () => {
  const vault = newVault();
  const { view } = await open(vault, { transcriptMode: "session" });
  await play(view, ["n"]);
  await view.onClose();
  await view.transcript.settled();
  const files = readdirSync(join(vault, "Interactive Fiction/Transcripts"));
  assert.equal(files.length, 1);
  assert.match(files[0], /^zork1 \d{4}-\d\d-\d\d \d\d\.\d\d\.md$/);

  const vault2 = newVault();
  const { view: v2 } = await open(vault2, { transcriptMode: "daily" });
  assert.match([...v2.contentEl.querySelectorAll(".zmp-notice")].map((e) => e.textContent).join(), /Daily notes core plugin is off/);
  await v2.onClose();
});

test("map cards are laid out in the direction travelled", async () => {
  const vault = newVault();
  const { view } = await open(vault, {});
  await play(view, ["n", "e"]);
  await view.gameFiles.settled();
  await view.onClose();
  const map = JSON.parse(readFileSync(join(vault, "Interactive Fiction/zork1/zork1 map.canvas"), "utf8"));
  const at = (room) => map.nodes.find((n) => n.text.startsWith(`**${room}**`));
  const w = at("West of House"), n = at("North of House"), b = at("Behind House");
  assert.ok(n.y < w.y && n.x === w.x, `north of house should be above: ${JSON.stringify([w, n])}`);
  assert.ok(b.x > n.x && b.y === n.y, "behind house should be to the right of north of house");
});

const { setRequestUrl, Notice } = require("./build/view.cjs");
const book = JSON.parse(readFileSync(join(__dirname, "fixtures", "hints", "testgame.json"), "utf8"));

test("hints: downloaded on request, then matched to what the player carries", async () => {
  const vault = newVault();
  const asked = [];
  setRequestUrl((url) => { asked.push(url); return book; });
  const h = await open(vault, {});
  assert.equal(h.view.storyState().hasHints, false);
  assert.deepEqual(asked, [], "nothing is downloaded until asked");
  await h.view.gameFiles.downloadHints();
  assert.deepEqual(asked, ["https://raw.githubusercontent.com/dfabulich/infocom-hints-html/main/scraped-json/zork1.json"]);
  const md = readFileSync(join(vault, "Interactive Fiction/zork1/zork1 hints.md"), "utf8");
  assert.match(md, /> \[!question\]- What does the leaflet say\?/);
  assert.equal(h.view.storyState().hasHints, true);
  assert.deepEqual(await h.view.hintsHere(), []);
  await play(h.view, ["open mailbox", "take leaflet", "i"]);
  assert.deepEqual((await h.view.hintsHere()).map((q) => q.question), ["What does the leaflet say?"]);
  await h.view.onClose();
});

test("hints: a free game's hints come with the plugin, with no download", async () => {
  const vault = newVault();
  const asked = [];
  setRequestUrl((url) => { asked.push(url); return {}; });
  const h = await open(vault, {});
  h.view.gameFiles.options.gameId = "tangle"; // as if the file were Spider and Web's Tangle.z5
  assert.equal(await h.view.gameFiles.downloadHints(), true);
  assert.deepEqual(asked, [], "nothing was fetched");
  const md = readFileSync(join(vault, "Interactive Fiction/zork1/zork1 hints.md"), "utf8");
  assert.match(md, /Hints for Spider and Web/);
  assert.match(md, /> \[!question\]- How do I get through the door at the end of the alley\?/);
  assert.equal(h.view.storyState().hasHints, true);
  await h.view.onClose();
});

test("hints: a renamed story file is still recognised, and a bad download says why", async () => {
  const vault = newVault();
  copyFileSync(join(vault, "Games", "zork1.z3"), join(vault, "Games", "MYGAME.z3"));
  const asked = [];
  setRequestUrl((url) => { asked.push(url); return { nonsense: true }; });
  const h = makeView(vault, { dfrotzPath: process.env.DFROTZ || "", autosave: "off", autoResume: false });
  const file = h.file("Games/MYGAME.z3");
  await h.view.onOpen(); h.view.file = file; await h.view.onLoadFile(file);
  assert.equal(await h.view.gameFiles.downloadHints(), false);
  assert.match(asked[0], /zork1\.json$/, "identified as Zork I by release and serial");
  assert.match(Notice.last, /not a hint book/);
  await h.view.onClose();
});

test("hints: imported from a JSON file in the vault", async () => {
  const vault = newVault();
  require("fs").writeFileSync(join(vault, "book.json"), JSON.stringify(book));
  const h = await open(vault, {});
  assert.equal(await h.view.gameFiles.importHints(h.file("book.json")), true);
  assert.match(readFileSync(join(vault, "Interactive Fiction/zork1/zork1 hints.md"), "utf8"), /imported from book\.json/);
  await h.view.onClose();
});

test("feelies: folder, gallery note refreshed on open, sources and the player's text kept", async () => {
  const vault = newVault();
  const h = await open(vault, {});
  await h.view.gameFiles.openFeelies();
  const path = join(vault, "Interactive Fiction/zork1/zork1 feelies.md");
  let note = readFileSync(path, "utf8");
  assert.match(note, /\*No feelies yet\.\*/);
  assert.match(note, /\[IF Archive: Infocom shipped documentation\]\(https:\/\/www\.ifarchive\.org/);
  assert.match(note, /\[This game on IFDB\]\(https:\/\/ifdb\.org\/viewgame\?id=/);
  // The player adds a scan and writes a line of their own above the list.
  require("fs").writeFileSync(join(vault, "Interactive Fiction/zork1/Feelies/map.png"), "png");
  require("fs").writeFileSync(join(vault, "Interactive Fiction/zork1/Feelies/notes.txt"), "not a feelie");
  require("fs").writeFileSync(path, "My own notes.\n\n" + note);
  await h.view.gameFiles.openFeelies();
  note = readFileSync(path, "utf8");
  assert.match(note, /^My own notes\./);
  assert.match(note, /!\[\[Interactive Fiction\/zork1\/Feelies\/map\.png\]\]/);
  assert.doesNotMatch(note, /notes\.txt|No feelies yet/);
  assert.equal(h.view.storyState().feelies, 1);
  await h.view.gameFiles.openNotes();
  assert.match(readFileSync(join(vault, "Interactive Fiction/zork1/zork1 notes.md"), "utf8"), /Hints: \[\[.*zork1 hints\]\] · Feelies: \[\[.*zork1 feelies\]\]/);
  await h.view.onClose();
});

test("a stand-in 'already open' tab does not count as playing, and closes when used", async () => {
  const vault = newVault();
  const h = makeView(vault, { dfrotzPath: process.env.DFROTZ || "" });
  const other = {};
  h.plugin.leafPlaying = () => other;
  let detached = false;
  h.view.leaf.detach = () => { detached = true; };
  const file = h.file("Games/zork1.z3");
  await h.view.onOpen(); h.view.file = file; await h.view.onLoadFile(file);
  assert.equal(h.view.isPlaying, false);
  assert.equal(h.view.session, undefined, "no second dfrotz");
  h.view.contentEl.querySelector("button").click();
  assert.equal(detached, true);
});
