// The room tracker against real Zork I text, and against a live dfrotz game.
const test = require("node:test");
const assert = require("node:assert");
globalThis.window ??= globalThis;
const { mkdtempSync } = require("fs");
const { tmpdir } = require("os");
const { join } = require("path");
const t = require("./build/session.cjs");

test("directions from commands", () => {
  assert.equal(t.directionOf("n"), "north");
  assert.equal(t.directionOf("go North."), "north");
  assert.equal(t.directionOf("walk ne"), "northeast");
  assert.equal(t.directionOf("d"), "down");
  assert.equal(t.directionOf("climb tree"), undefined);
  assert.equal(t.directionOf("open mailbox"), undefined);
});

test("room headings", () => {
  for (const h of ["West of House", "Up a Tree", "Forest Path", "Behind House"]) assert.ok(t.isRoomHeading(h), h);
  for (const h of ["Taken.", "You are empty-handed.", "(Taken)", "\"WELCOME TO ZORK!", "Release 119 / Serial number 880429", "Your score is 0 (total of 350 points), in 2 moves."])
    assert.ok(!t.isRoomHeading(h), h);
});

test("inventory answers", () => {
  assert.deepEqual(t.parseInventory(["You are empty-handed."]), []);
  assert.deepEqual(t.parseInventory(["You are carrying:", "  A leaflet", "  A brass lantern"]), ["A leaflet", "A brass lantern"]);
  assert.deepEqual(t.parseInventory(["You have a leaflet and a lamp."]), ["a leaflet", "a lamp"]);
});

test("tracker turns: opening, moves, brief revisit, non-moves, inventory", () => {
  const tr = new t.Tracker();
  const opening = tr.turn("", ["ZORK I: The Great Underground Empire", "Infocom interactive fiction - a fantasy story", "Release 119 / Serial number 880429", "", "West of House", "You are standing in an open field west of a white house, with a boarded front door.", "There is a small mailbox here.", ""]);
  assert.equal(opening.room, "West of House");
  assert.equal(opening.move, undefined);
  assert.deepEqual(opening.description, ["You are standing in an open field west of a white house, with a boarded front door.", "There is a small mailbox here."]);
  assert.equal(tr.turn("open mailbox", ["Opening the small mailbox reveals a leaflet.", ""]).move, undefined);
  const n = tr.turn("n", ["North of House", "You are facing the north side of a white house.", ""]);
  assert.deepEqual(n.move, { from: "West of House", to: "North of House", direction: "north", command: "n" });
  tr.turn("n", ["Forest Path", "This is a path winding through a dimly lit forest.", ""]);
  const climb = tr.turn("climb tree", ["Up a Tree", "You are about 10 feet above the ground.", ""]);
  assert.deepEqual(climb.move, { from: "Forest Path", to: "Up a Tree", direction: undefined, command: "climb tree" });
  const down = tr.turn("d", ["Forest Path", ""]);
  assert.equal(down.move.direction, "down");
  assert.equal(down.description, undefined);
  assert.equal(tr.turn("say hello", ["Hello", ""]).move, undefined, "a lone short reply is not a room");
  assert.deepEqual(tr.turn("i", ["You are carrying:", "  A leaflet"]).inventory, ["A leaflet"]);
  assert.equal(tr.room, "Forest Path");
});

test("a real status line wins over text", () => {
  const tr = new t.Tracker("Kitchen");
  const r = tr.turn("w", ["Living Room", "You are in the living room."], "Living Room      Score: 10   Moves: 30");
  assert.equal(r.move.to, "Living Room");
});

test("tracker follows a live game of Zork I", async () => {
  const commands = ["n", "n", "climb tree", "d", "s", "e", "open window", "w", "inventory"];
  const moves = [];
  let inventory;
  await new Promise((resolve, reject) => {
    const tr = new t.Tracker();
    let pending = [], last = "", queue = [...commands], s;
    s = new t.DfrotzSession({
      dfrotz: process.env.DFROTZ || t.findDfrotz(""), story: join(__dirname, "fixtures", "zork1.z3"),
      saveDirectory: mkdtempSync(join(tmpdir(), "zmp-")),
      onEvent: (e) => {
        if (e.t === "text") pending.push(...e.lines);
        if (e.t === "echo") last = e.text;
        if (e.t === "prompt") {
          const r = tr.turn(last, pending);
          if (r.move) moves.push(`${r.move.from} -${r.move.direction ?? r.move.command}-> ${r.move.to}`);
          if (r.inventory) inventory = r.inventory;
          pending = [];
          if (queue.length) s.send(queue.shift()); else s.stop();
        }
      },
      onExit: (code, err) => (err ? reject(new Error(err)) : resolve()),
    });
    s.start();
  });
  assert.deepEqual(moves, [
    "West of House -north-> North of House",
    "North of House -north-> Forest Path",
    "Forest Path -climb tree-> Up a Tree",
    "Up a Tree -down-> Forest Path",
    "Forest Path -south-> North of House",
    "North of House -east-> Behind House",
    "Behind House -west-> Kitchen",
  ]);
  assert.deepEqual(inventory, []);
});

test("directions are found in longer commands, and passages are labelled by the first thing typed", () => {
  const { directionOf, moveLabel } = require("./build/session.cjs");
  for (const [cmd, dir] of [["go north", "north"], ["walk to the north", "north"], ["North please", "north"], ["n then look", "north"],
    ["n. open door", "north"], ["head back south quickly", "south"], ["open door and go west", "west"], ["climb up", "up"]]) {
    assert.equal(directionOf(cmd), dir, cmd);
  }
  for (const cmd of ["climb tree", "take lamp", "go to sleep", "look north", "open the north door"]) assert.equal(directionOf(cmd), undefined, cmd);
  assert.equal(moveLabel("climb tree and look"), "climb tree");
  assert.equal(moveLabel("enter window"), "enter window");
});

test("rooms that share a name are told apart by description and by the way you came", () => {
  const { Tracker } = require("./build/session.cjs");
  const one = ["Forest", "This is a forest, with trees in all directions. To the east, there appears to be sunlight.", ""];
  const two = ["Forest", "This is a dimly lit forest, with large trees all around.", ""];
  const t = new Tracker("Forest Path");
  assert.equal(t.turn("e", one).room, "Forest");
  const m = t.turn("n", two);
  assert.equal(m.room, "Forest (2)");
  assert.deepEqual([m.move.from, m.move.to], ["Forest", "Forest (2)"]);
  assert.equal(t.raw, "Forest");
  assert.equal(t.turn("s", one).room, "Forest", "back to the first");
  assert.equal(t.turn("n", ["Forest"]).room, "Forest (2)", "a path walked before leads to the same place, even in brief mode");
  // A refusal prints no heading, so the status line staying put is not a move.
  const refused = t.turn("w", ["You can't go that way."], "Forest        Score: 0  Moves: 9");
  assert.equal(refused.move, undefined);
  assert.equal(refused.room, "Forest (2)");
  // Same room, description changed a little by the game's state: still one room.
  const k = new Tracker("Living Room");
  const kitchen = (w) => ["Kitchen", `You are in the kitchen of the white house. A passage leads west and a dark staircase leads up. The window is ${w}.`, ""];
  assert.equal(k.turn("e", kitchen("slightly ajar")).room, "Kitchen");
  k.turn("w", ["Living Room", "You are in the living room.", ""]);
  assert.equal(k.turn("e", kitchen("open")).room, "Kitchen");
});

test("a move into the dark is drawn as a Dark room, and the way out leaves from it", () => {
  const { Tracker } = require("./build/session.cjs");
  const t = new Tracker("Cellar");
  const into = t.turn("n", ["It is pitch black. You are likely to be eaten by a grue."]);
  assert.equal(into.room, "Dark room");
  assert.deepEqual([into.move.from, into.move.to, into.move.direction], ["Cellar", "Dark room", "north"]);
  const out = t.turn("n", ["Troll Room", "This is a small room with passages to the east and south.", ""]);
  assert.deepEqual([out.move.from, out.move.to], ["Dark room", "Troll Room"]);
  assert.equal(t.turn("look", ["Troll Room", "This is a small room with passages to the east and south.", ""]).move, undefined);
});

test("a random ambient line under a room's name does not make it a different room", () => {
  const { Tracker } = require("./build/session.cjs");
  const t = new Tracker("North of House");
  const path = ["Forest Path", "This is a path winding through a dimly lit forest. The path heads north-south here.", ""];
  assert.equal(t.turn("n", path).room, "Forest Path");
  t.turn("climb tree", ["Up a Tree", "You are about 10 feet above the ground nestled among some large branches.", ""]);
  const back = t.turn("d", ["Forest Path", "You hear in the distance the chirping of a song bird.", ""]);
  assert.equal(back.room, "Forest Path");
  assert.deepEqual([back.move.from, back.move.to], ["Up a Tree", "Forest Path"]);
});
