const test = require("node:test");
const assert = require("node:assert");
const { FREE_HINTS, FREE_GAMES, fileGameId, bundledHintsToMarkdown, parseHintsMarkdown } = require("./build/session.cjs");

test("every bundled hint book belongs to a free game, by the id the plugin gives its file", () => {
  const ids = new Set(FREE_GAMES.map((g) => fileGameId(g.file.replace(/\.[^.]+$/, ""))));
  for (const id of Object.keys(FREE_HINTS)) assert.ok(ids.has(id), `${id} matches a free game's file`);
});

test("bundled hint books are complete, and read back the way the panel reads a note", () => {
  for (const [id, book] of Object.entries(FREE_HINTS)) {
    const asked = book.sections.flatMap((s) => s.questions);
    assert.ok(asked.length >= 10, `${id} has a useful number of questions`);
    for (const q of asked) {
      assert.ok(q.q.trim() && q.hints.length >= 1, `${id}: "${q.q}" has hints`);
      assert.ok(q.hints.every((h) => h.trim().length > 10), `${id}: "${q.q}" has no empty hint`);
    }
    const back = parseHintsMarkdown(bundledHintsToMarkdown(book));
    assert.equal(back.length, asked.length, `${id}: all questions come back`);
    assert.deepEqual(back[0].hints, asked[0].hints);
    assert.equal(back[0].section, book.sections[0].title);
  }
});
