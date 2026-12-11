#!/usr/bin/env node
// A stand-in for dfrotz that prints the same line markup (-r lt -r ln -r cm), for games we
// cannot ship. FAKE_GATE=1 makes it open like Bureaucracy: a ">>" question that takes RESTORE
// before any ">" prompt exists. State is just the current room, saved as plain text.
const fs = require("fs");
const path = require("path");

const args = process.argv.slice(2);
const saves = args[args.indexOf("-R") + 1] || process.cwd();
const out = (s) => process.stdout.write(s);
let room = "Gate House";
let mode = process.env.FAKE_GATE ? "gate" : "play";
let pending; // { kind: 'save'|'restore'|'overwrite', file? }

function prompt() {
	out(mode === "gate" ? "99> >>" : "99> >");
}
function say(...lines) {
	out("\n");
	lines.forEach((l, i) => out(`${String(90 + i).padStart(2, "0")}  ${l}\n`));
}
function filePrompt(def) {
	out(`Please enter a filename [${def}]: `);
}

say("FAKE GAME", "A test fixture.");
if (mode === "gate") say("Please type your name to agree to the licence.");
else say(room, "You are in the " + room.toLowerCase() + ".");
prompt();

let buffer = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
	buffer += chunk;
	let nl;
	while ((nl = buffer.indexOf("\n")) >= 0) {
		const line = buffer.slice(0, nl).trim();
		buffer = buffer.slice(nl + 1);
		handle(line);
	}
});
process.stdin.on("end", () => process.exit(0));

function handle(line) {
	if (pending?.kind === "overwrite") {
		const file = pending.file;
		pending = undefined;
		if (/^y/i.test(line)) {
			fs.writeFileSync(path.join(saves, file), room);
			say("Ok.");
		} else say("Failed.");
		return prompt();
	}
	if (pending) {
		const { kind } = pending;
		pending = undefined;
		const file = line || "fake.qzl";
		const full = path.join(saves, file);
		if (kind === "save") {
			if (fs.existsSync(full)) {
				pending = { kind: "overwrite", file };
				return out("Overwrite existing file? ");
			}
			fs.writeFileSync(full, room);
			say("Ok.");
		} else if (fs.existsSync(full)) {
			room = fs.readFileSync(full, "utf8");
			mode = "play";
			say("Ok.");
		} else say("Failed.");
		return prompt();
	}
	const word = line.toLowerCase();
	if (word === "save" && mode === "play") {
		pending = { kind: "save" };
		return filePrompt("fake.qzl");
	}
	if (word === "restore") {
		pending = { kind: "restore" };
		return filePrompt("fake.qzl");
	}
	if (mode === "gate") {
		mode = "play";
		say(`Thank you, ${line}.`, room, "You are in the gate house.");
		return prompt();
	}
	if (word.startsWith("go ")) {
		room = line.slice(3).replace(/\b\w/g, (c) => c.toUpperCase());
		say(room, "You are in the " + room.toLowerCase() + ".");
	} else if (word === "look") {
		say(room);
	} else if (word === "quit") {
		process.exit(0);
	} else {
		say("I don't know the word \"" + line + "\".");
	}
	prompt();
}
