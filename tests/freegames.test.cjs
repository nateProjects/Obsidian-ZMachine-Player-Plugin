const test = require("node:test");
const assert = require("node:assert");
const { readFileSync } = require("fs");
const { join } = require("path");
const { FREE_GAMES, freeGameUrl, freeGameForFile, looksLikeStory } = require("./build/session.cjs");

test("the free games list is well formed", () => {
  assert.equal(FREE_GAMES.length, 10);
  assert.equal(new Set(FREE_GAMES.map((g) => g.file.toLowerCase())).size, FREE_GAMES.length, "file names are unique");
  for (const g of FREE_GAMES) {
    assert.match(g.file, /\.(z[1-8]|zblorb)$/);
    assert.match(g.ifdb, /^[a-z0-9]{12,16}$/);
    assert.match(freeGameUrl(g), /^https:\/\/ifarchive\.org\/if-archive\/games\/zcode\/[^/]+$/);
    assert.ok(g.title && g.author && g.blurb);
  }
  assert.equal(freeGameForFile("tangle.z5").title, "Spider and Web", "matched regardless of case");
  assert.equal(freeGameForFile("zork1.z3"), undefined);
});

test("a story file is accepted and an error page is not", () => {
  assert.equal(looksLikeStory(new Uint8Array(readFileSync(join(__dirname, "fixtures", "zork1.z3")))), true);
  assert.equal(looksLikeStory(new TextEncoder().encode("<!DOCTYPE html><html><title>Access restricted</title>")), false);
  assert.equal(looksLikeStory(new Uint8Array(0)), false);
});
