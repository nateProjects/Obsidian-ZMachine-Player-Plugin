// Hint books: conversion to callouts, reading them back, matching hints to where the player is.
const test = require("node:test");
const assert = require("node:assert");
globalThis.window ??= globalThis;
const { readFileSync } = require("fs");
const { join } = require("path");
const h = require("./build/session.cjs");

const book = JSON.parse(readFileSync(join(__dirname, "fixtures", "hints", "testgame.json"), "utf8"));

test("hint book → folded callouts, one hint at a time", () => {
  const md = h.hintsToMarkdown(book, "imported");
  assert.match(md, /^Hints from the PRIZM InvisiClues for Test Game/);
  assert.doesNotMatch(md, /About text/, "the About page is left out");
  assert.match(md, /> \[!info\]- Credits\n> Written by \*\*Test Author\*\*/);
  assert.match(md, /## Around the House/);
  assert.match(md, /> \[!question\]- How do I open the mailbox\?\n>\n> > \[!tip\]- Hint 1\n> > Have you tried \*\*OPEN\*\*\?\n>\n> > \[!tip\]- Hint 2 \(answer\)\n> > OPEN MAILBOX > then read\./);
  assert.match(md, /> \[!tip\]- Hint 1\n> > Behind the house/, "a single hint is not labelled answer");
  assert.match(md, /> \[!abstract\]- For Your Amusement\n> - tried swearing\?/);
  assert.throws(() => h.hintsToMarkdown({ foo: 1 }, "x"), /not a hint book/);
});

test("reading questions back from the note", () => {
  const qs = h.parseHintsMarkdown(h.hintsToMarkdown(book, "imported"));
  assert.equal(qs.length, 4);
  assert.deepEqual(qs[1], { section: "Around the House", question: "What is the lantern for?", hints: ["Dark places.", "Turn it on in the *Cellar*."] });
});

test("hints for where the player is and what they carry", () => {
  const qs = h.parseHintsMarkdown(h.hintsToMarkdown(book, "imported"));
  assert.equal(h.itemNoun("A brass lantern (providing light)"), "lantern");
  assert.equal(h.itemNoun("A leaflet"), "leaflet");
  assert.deepEqual(h.hintsForHere(qs, "Kitchen", []).map((q) => q.question), ["Where is the Kitchen?"]);
  assert.deepEqual(h.hintsForHere(qs, "West of House", ["A brass lantern"]).map((q) => q.question), ["What is the lantern for?"]);
  assert.deepEqual(h.hintsForHere(qs, undefined, []), []);
});

test("hint file names for our game ids", () => {
  assert.equal(h.hintsUrl("hitchhikersguide"), "https://raw.githubusercontent.com/dfabulich/infocom-hints-html/main/scraped-json/hhgg.json");
  assert.equal(h.hintsUrl("nosuchgame"), undefined);
});

test("game identity from release and serial, not the file name", () => {
  const zork = h.readStoryMetadata(new Uint8Array(readFileSync(join(__dirname, "fixtures", "zork1.z3"))));
  assert.deepEqual(h.identifyStory(zork, "ZORK1.DAT").id, "zork1");
  assert.equal(h.identifyStory(zork, "renamed").by, "release");
  assert.equal(h.identifyStory({ release: 1, serial: "000000" }, "Border Zone").id, "borderzone");
  assert.equal(h.identifyStory({}, "Border Zone").by, "file");
  assert.match(h.ifdbUrl(h.identifyStory(zork, "x").catalog), /^https:\/\/ifdb\.org\/viewgame\?id=[a-z0-9]+$/);
});

test("the real Zork I hint book converts (fetched from GitHub when online)", { skip: !process.env.ONLINE }, async () => {
  const res = await fetch(h.hintsUrl("zork1"));
  const md = h.hintsToMarkdown(await res.json(), "downloaded");
  const qs = h.parseHintsMarkdown(md);
  assert.ok(qs.length > 80, `${qs.length} questions`);
  assert.ok(qs.some((q) => /platinum bar/.test(q.question) && q.hints.length === 10));
});
