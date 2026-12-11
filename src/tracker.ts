// Follows the player through a game from its text: which room they are in, how they got there,
// and what they were carrying when they last looked. No Obsidian imports, so it is tested in Node.

export type Direction =
	| "north" | "south" | "east" | "west"
	| "northeast" | "northwest" | "southeast" | "southwest"
	| "up" | "down" | "in" | "out";

const DIRECTION_WORDS: Record<string, Direction> = {
	n: "north", north: "north",
	s: "south", south: "south",
	e: "east", east: "east",
	w: "west", west: "west",
	ne: "northeast", northeast: "northeast",
	nw: "northwest", northwest: "northwest",
	se: "southeast", southeast: "southeast",
	sw: "southwest", southwest: "southwest",
	u: "up", up: "up", upstairs: "up",
	d: "down", down: "down", downstairs: "down",
	in: "in", inside: "in", enter: "in",
	out: "out", outside: "out", exit: "out",
};

export const SHORT_DIRECTION: Record<Direction, string> = {
	north: "n", south: "s", east: "e", west: "w",
	northeast: "ne", northwest: "nw", southeast: "se", southwest: "sw",
	up: "up", down: "down", in: "in", out: "out",
};

// Players type more than a bare direction: "go north", "walk to the north", "north then look", "n. open door".
const CLAUSE_BREAK = /\s*(?:[.;,!]+|\band then\b|\bthen\b|\band\b)\s*/;
const MOVE_VERBS = new Set(["go", "walk", "run", "head", "move", "travel", "proceed", "climb", "step", "hurry", "sneak"]);
const FILLER = new Set(["to", "the", "toward", "towards", "back", "please", "now", "again", "quickly", "slowly", "carefully", "quietly"]);

const clauses = (command: string) => command.toLowerCase().split(CLAUSE_BREAK).map((c) => c.trim()).filter(Boolean);

function clauseDirection(clause: string): Direction | undefined {
	const words = clause.split(/\s+/);
	if (words.length > 1 && MOVE_VERBS.has(words[0])) words.shift();
	const rest = words.filter((w) => !FILLER.has(w));
	return rest.length === 1 ? DIRECTION_WORDS[rest[0]] : undefined;
}

/** "n", "go north", "walk to the north", "north then look" → the direction; anything else → undefined. */
export function directionOf(command: string): Direction | undefined {
	for (const clause of clauses(command)) {
		const direction = clauseDirection(clause);
		if (direction) return direction;
	}
	return undefined;
}

/** What to call a passage that is not a compass move: the first thing typed ("climb tree and look" → "climb tree"). */
export function moveLabel(command: string): string {
	return clauses(command)[0] ?? command.trim();
}

/**
 * A room heading as Infocom and Inform games print it: a short line in title style that starts
 * with a capital letter and has no closing punctuation, e.g. "West of House" or "Up a Tree".
 */
export function isRoomHeading(line: string): boolean {
	const t = line.trim();
	return (
		t.length > 0 &&
		t.length <= 40 &&
		/^[A-Z]/.test(t) &&
		!/[.!?:;,"')\]]$/.test(t) &&
		!/\d/.test(t) &&
		t.split(/\s+/).length <= 7
	);
}

/** The room a turn's output starts with, if it starts with one. */
export function roomFromTurn(lines: string[]): string | undefined {
	const first = lines.find((l) => l.trim());
	return first && isRoomHeading(first) ? first.trim() : undefined;
}

/** The room part of a real status line ("West of House      Score: 0  Moves: 1"). */
export function roomFromStatus(status: string): string | undefined {
	const room = status.trim().split(/\s{2,}/)[0];
	return room ? room : undefined;
}

const INVENTORY_COMMANDS = new Set(["i", "inv", "inventory", "take inventory", "take inv"]);
export const isInventoryCommand = (command: string) => INVENTORY_COMMANDS.has(command.trim().toLowerCase().replace(/[.!]+$/, ""));

/** The items in an INVENTORY answer, or [] for "You are empty-handed." and the like. */
export function parseInventory(lines: string[]): string[] {
	const text = lines.map((l) => l.trim()).filter(Boolean);
	if (!text.length) return [];
	if (/empty[- ]handed|carrying nothing|not carrying anything|have nothing/i.test(text.join(" "))) return [];
	const headIndex = text.findIndex((l) => /^(you are carrying|you have|you're carrying|you are holding)/i.test(l));
	const items = headIndex >= 0 ? text.slice(headIndex + 1) : text;
	// "You are carrying a leaflet and a lamp." on one line: split it.
	if (items.length === 0 && headIndex >= 0) {
		const rest = text[headIndex].replace(/^[^:]*?(carrying|have|holding)\s*:?\s*/i, "").replace(/\.$/, "");
		return rest ? rest.split(/,\s*|\s+and\s+/).map((s) => s.trim()).filter(Boolean) : [];
	}
	return items.map((l) => l.replace(/^[-*•]\s*/, ""));
}

export interface Move {
	from: string;
	to: string;
	/** Set for compass and up/down/in/out moves. */
	direction?: Direction;
	/** The command that made the move, e.g. "climb tree" or "n". */
	command: string;
}

export interface TurnResult {
	room?: string;
	move?: Move;
	/** Set when the turn was an INVENTORY: the items, possibly empty. */
	inventory?: string[];
	/** The room's description the first time it is seen with one. */
	description?: string[];
}

const OPPOSITE: Record<Direction, Direction> = {
	north: "south", south: "north", east: "west", west: "east",
	northeast: "southwest", southwest: "northeast", northwest: "southeast", southeast: "northwest",
	up: "down", down: "up", in: "out", out: "in",
};

/** How alike two room descriptions are, 0 to 1, by the words they share (state changes alter only a few words). */
function similarity(a: string, b: string) {
	const words = (t: string) => new Set(t.toLowerCase().match(/[a-z']+/g) ?? []);
	const x = words(a);
	const y = words(b);
	if (!x.size || !y.size) return 1;
	let shared = 0;
	for (const w of x) if (y.has(w)) shared++;
	return shared / (x.size + y.size - shared);
}

// Random background lines that games print under a room's name ("You hear in the distance the chirping of a
// song bird.") are not part of its description and must not make it look like another room.
const AMBIENT = /^(you (can )?(hear|feel|smell|notice|sense)\b|in the distance\b|somewhere\b|from (somewhere|afar|far)\b|a (distant|faint|soft|low)\b)/i;

/** True if the line reads like a room description we can compare, not a one-off message. */
const isDescription = (line: string | undefined): line is string =>
	Boolean(line) && !AMBIENT.test(line!.trim()) && line!.trim().split(/\s+/).length >= 6;

interface RoomInstance {
	label: string;
	/** The first line of the room's description, which rarely changes with the state of the game. */
	text?: string;
}

export const DARK_ROOM = "Dark room";

/**
 * Keeps the current room across turns and reports moves between rooms.
 *
 * Games reuse a name for different places (Zork's forests and mazes). Where the same name turns up
 * by a path not walked before, with a clearly different description, it is a new place and is
 * labelled "Forest (2)". Identical names and descriptions are taken to be one room: the game
 * gives nothing else to tell them apart.
 */
export class Tracker {
	/** The current room as drawn and linked: "Forest (2)". */
	label: string | undefined;
	/** The current room's name as the game prints it: "Forest". */
	raw: string | undefined;
	private instances = new Map<string, RoomInstance[]>();
	private edges = new Map<string, string>();

	constructor(room?: string) {
		this.room = room;
	}

	get room() {
		return this.label;
	}
	set room(name: string | undefined) {
		this.label = name;
		this.raw = name?.replace(/ \(\d+\)$/, "");
	}

	private resolve(raw: string, key: string | undefined, direction: Direction | undefined, description?: string): string {
		const from = this.label;
		const edge = from && key ? `${from}|${key}` : undefined;
		const known = edge ? this.edges.get(edge) : undefined;
		if (known && known.replace(/ \(\d+\)$/, "") === raw) return known;

		const list = this.instances.get(raw) ?? [];
		const text = isDescription(description) ? description : undefined;
		let chosen: RoomInstance | undefined;
		if (!list.length) {
			chosen = { label: raw, text };
			list.push(chosen);
		} else {
			const alike = text ? list.filter((i) => !i.text || similarity(i.text, text) >= 0.6) : list;
			if (!alike.length) {
				chosen = { label: `${raw} (${list.length + 1})`, text };
				list.push(chosen);
			} else if (alike.length === 1) {
				chosen = alike[0];
			} else {
				// Several rooms with this name and description: prefer the one whose way back is the room we came from.
				const back = direction ? OPPOSITE[direction] : undefined;
				chosen = alike.find((i) => from && back && this.edges.get(`${i.label}|${back}`) === from) ?? alike[0];
			}
			if (chosen && !chosen.text && text) chosen.text = text;
		}
		this.instances.set(raw, list);
		if (edge) this.edges.set(edge, chosen.label);
		return chosen.label;
	}

	/**
	 * One finished turn: the command typed (empty for the game's opening text), its output, and the
	 * status line if the interpreter shows a real one.
	 */
	turn(command: string, lines: string[], status?: string): TurnResult {
		const result: TurnResult = {};
		if (command && isInventoryCommand(command)) {
			result.inventory = parseInventory(lines);
			result.room = this.room;
			return result;
		}
		const direction = directionOf(command);
		const key = command ? (direction ?? moveLabel(command)) : undefined;
		const fromStatus = status ? roomFromStatus(status) : undefined;
		let fromText: string | undefined;
		if (!command) {
			// The opening text has a banner first; the room is the last heading followed by a description.
			fromText = [...lines].reverse().find((l, i, all) => isRoomHeading(l) && all[i - 1]?.trim())?.trim();
		} else {
			fromText = roomFromTurn(lines);
			// A heading after a non-movement command counts only with a description under it (or after LOOK),
			// so a short reply such as "Hello" is not taken for a room.
			if (fromText && !direction && !/^(l|look)$/i.test(command.trim())) {
				const at = lines.findIndex((l) => l.trim() === fromText);
				if (!lines[at + 1]?.trim()) fromText = undefined;
			}
		}
		const raw = fromStatus ?? fromText;
		let description: string[] | undefined;
		if (fromText) {
			const start = lines.findIndex((l) => l.trim() === fromText);
			const after = lines.slice(start + 1);
			const end = after.findIndex((l) => !l.trim());
			description = (end < 0 ? after : after.slice(0, end)).map((l) => l.trim()).filter(Boolean);
		}
		const first = description?.[0];
		if (raw) {
			// The same name again after a move needs the game to have printed the room: a refusal ("You can't go
			// that way.") leaves the status line unchanged and prints no heading.
			const sameName = raw === this.raw;
			const moved = !sameName || (Boolean(direction) && Boolean(fromText));
			const label = !moved && this.label ? this.label : this.resolve(raw, key, direction, first);
			if (this.label && label !== this.label && command) {
				result.move = { from: this.label, to: label, direction, command: moveLabel(command) };
			}
			if (description?.length) result.description = description;
			this.label = label;
			this.raw = raw;
		} else if (direction && lines.some((l) => /pitch black|too dark|dark place/i.test(l))) {
			// A move into the dark: no room name to draw, so it becomes a "Dark room" of its own.
			const label = this.resolve(DARK_ROOM, key, direction);
			if (this.label && label !== this.label) {
				result.move = { from: this.label, to: label, direction, command: moveLabel(command) };
			}
			this.label = label;
			this.raw = DARK_ROOM;
		}
		result.room = this.room;
		return result;
	}
}
