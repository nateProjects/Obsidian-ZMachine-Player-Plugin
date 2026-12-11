// Canvas map building: placement by direction, two-way passages, never moving the player's cards.
const test = require("node:test");
const assert = require("node:assert");
globalThis.window ??= globalThis;
const m = require("./build/session.cjs");

const move = (from, to, direction, command = direction ? direction[0] : "") => ({ from, to, direction, command });
const node = (d, room) => d.nodes.find((n) => n.id === m.roomNodeId(room));

test("rooms are placed in the direction travelled", () => {
  const d = m.parseCanvas("");
  m.ensureRoom(d, "West of House");
  m.addMove(d, move("West of House", "North of House", "north"));
  m.addMove(d, move("North of House", "Behind House", "east"));
  const w = node(d, "West of House"), n = node(d, "North of House"), b = node(d, "Behind House");
  assert.equal(n.x, w.x); assert.ok(n.y < w.y, "north is up");
  assert.ok(b.x > n.x, "east is right"); assert.equal(b.y, n.y);
  const e1 = d.edges[0];
  assert.deepEqual([e1.fromSide, e1.toSide, e1.label, e1.toEnd], ["top", "bottom", "n", "arrow"]);
});

test("going back makes a two-way passage; repeats change nothing", () => {
  const d = m.parseCanvas("");
  m.addMove(d, move("A Room", "B Room", "north"));
  assert.equal(m.addMove(d, move("B Room", "A Room", "south")), true);
  assert.equal(d.edges.length, 1);
  assert.equal(d.edges[0].label, "n ↔ s");
  assert.equal(d.edges[0].fromEnd, "arrow");
  assert.equal(m.addMove(d, move("A Room", "B Room", "north")), false);
  assert.equal(m.addMove(d, move("B Room", "A Room", "south")), false);
});

test("non-compass moves are labelled with the command", () => {
  const d = m.parseCanvas("");
  m.addMove(d, { from: "Forest Path", to: "Up a Tree", command: "climb tree" });
  assert.equal(d.edges[0].label, "climb tree");
});

test("crowded spots are avoided and the player's layout is kept", () => {
  const d = m.parseCanvas(JSON.stringify({ nodes: [{ id: "mine", type: "text", text: "my note", x: 0, y: -160, width: 240, height: 60 }], edges: [], extra: 1 }));
  m.ensureRoom(d, "Hub");
  node(d, "Hub").x = 1000; // the player dragged it
  m.addMove(d, move("Hub", "North Room", "north"));
  assert.equal(node(d, "Hub").x, 1000, "existing card not moved");
  const nr = node(d, "North Room");
  assert.ok(!(nr.x === 0 && nr.y === -160));
  assert.equal(d.extra, 1, "unknown keys preserved");
  assert.ok(d.nodes.find((n) => n.id === "mine"));
  // A second room to the north of the same place does not land on the first.
  m.addMove(d, move("Hub", "Other North", "north"));
  const on = node(d, "Other North");
  assert.ok(on.y !== nr.y || on.x !== nr.x);
});

test("room cards: the name once, as a link to the note, with the first sentence", () => {
  const d = m.parseCanvas("");
  m.ensureRoom(d, "Kitchen", { note: "Interactive Fiction/zork1/Rooms/Kitchen.md", description: ["You are in the kitchen of the white house. A table seems to have been used recently.", "A bottle is sitting on the table."] });
  assert.equal(d.nodes[0].type, "text");
  assert.equal(d.nodes[0].text, "**[[Interactive Fiction/zork1/Rooms/Kitchen|Kitchen]]**\n\nYou are in the kitchen of the white house.");
  m.ensureRoom(d, "Attic");
  assert.equal(d.nodes[1].text, "**Attic**");
  assert.equal(m.cardSummary(["x ".repeat(80)]).endsWith("…"), true);
});

test("existing file cards from 0.3.0 are left alone", () => {
  const d = m.parseCanvas(JSON.stringify({ nodes: [{ id: m.roomNodeId("Kitchen"), type: "file", file: "Rooms/Kitchen.md", x: 0, y: 0, width: 240, height: 120 }], edges: [] }));
  m.addMove(d, { from: "Kitchen", to: "Attic", direction: "up", command: "u" });
  assert.equal(d.nodes[0].type, "file");
  assert.equal(d.nodes[1].type, "text");
});

test("bad canvas files start empty", () => {
  assert.deepEqual(m.parseCanvas("{not json"), { nodes: [], edges: [] });
});

test("a taken spot is sidestepped rather than jumped over", () => {
  const d = m.parseCanvas("");
  m.ensureRoom(d, "West of House");
  m.addMove(d, move("West of House", "North of House", "north"));
  m.addMove(d, move("North of House", "Behind House", "east"));
  m.addMove(d, move("Behind House", "Kitchen", "west"));
  const n = node(d, "North of House"), b = node(d, "Behind House"), k = node(d, "Kitchen");
  assert.equal(k.x, n.x, "one step west of Behind House, beside North of House");
  assert.notEqual(k.y, n.y);
  assert.ok(Math.abs(k.x - b.x) <= 360, "not jumped two columns over");
});
