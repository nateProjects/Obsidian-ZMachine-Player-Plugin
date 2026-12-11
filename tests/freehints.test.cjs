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

test("an author's hint page is read into sections, questions and hints", () => {
  const { parseHintsHtml, REMOTE_HINTS } = require("./build/session.cjs");
  const html = `<h1>Hints</h1><ul><li>x</li></ul><hr><h2><a name="a">First area</a></h2>
    <p><b>I can't open it.</b></p><p><font color="WHITE">Look at the lock &amp; the key.</font></p>
    <p><font color="WHITE">Use the key.</font></p><p><b>Unanswered</b></p>
    <h2>Second</h2><p><b>Another?</b></p><p><font color="WHITE">Yes, do it now.</font></p>`;
  const book = parseHintsHtml(html, "Test", "Credit.");
  assert.deepEqual(book.sections.map((s) => s.title), ["First area", "Second"]);
  assert.deepEqual(book.sections[0].questions, [{ q: "I can't open it.", hints: ["Look at the lock & the key.", "Use the key."] }]);
  assert.ok(REMOTE_HINTS["savoir-faire"].url.startsWith("https://ifarchive.org/"));
  assert.equal(parseHintsMarkdown(bundledHintsToMarkdown(book)).length, 2);
});
