// Blorb metadata and covers; and that dfrotz plays a Blorb-wrapped story.
const test = require("node:test");
const assert = require("node:assert");
globalThis.window ??= globalThis;
const { writeFileSync, mkdtempSync } = require("fs");
const { tmpdir } = require("os");
const { join } = require("path");
const t = require("./build/session.cjs");

const { blorb, png, zcode } = require("./fixtures/make-blorb.cjs");

test("plain Z-code header", () => {
  const m = t.readStoryMetadata(new Uint8Array(zcode));
  assert.deepEqual([m.format, m.version, m.release, m.serial], ["zcode", 3, 119, "880429"]);
});

test("Blorb: metadata, cover, and the Z-code version inside", () => {
  const m = t.readStoryMetadata(new Uint8Array(blorb()));
  assert.equal(m.format, "blorb");
  assert.equal(m.version, 3);
  assert.equal(m.title, "Zork I");
  assert.equal(m.author, "Marc Blank & Dave Lebling");
  assert.equal(m.headline, "An Interactive Fantasy");
  assert.equal(m.firstPublished, "1980");
  assert.equal(m.description, "The Great Underground Empire.\nBeware the grue.");
  assert.equal(m.ifid, "ZCODE-119-880429");
  assert.equal(m.cover.mime, "image/png");
  assert.deepEqual(Buffer.from(m.cover.data), png);
});

test("not a story", () => {
  assert.equal(t.readStoryMetadata(new Uint8Array([1, 2, 3])).format, "unknown");
});

test("dfrotz plays the Blorb file, and storyInfo reads its version", async () => {
  const dir = mkdtempSync(join(tmpdir(), "zmp-blorb-"));
  const file = join(dir, "zork1.zblorb");
  writeFileSync(file, blorb());
  assert.equal(t.storyInfo(file).version, 3);
  const text = await new Promise((resolve, reject) => {
    const lines = [];
    let s;
    s = new t.DfrotzSession({
      dfrotz: process.env.DFROTZ || t.findDfrotz(""), story: file, saveDirectory: dir,
      onEvent: (e) => { if (e.t === "text") lines.push(...e.lines); if (e.t === "prompt") s.stop(); },
      onExit: (c, err) => (err ? reject(new Error(err)) : resolve(lines.join("\n"))),
    });
    s.start();
  });
  assert.match(text, /West of House/);
});

