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

/** "n", "go north", "walk ne", "North." → the direction; anything else → undefined. */
export function directionOf(command: string): Direction | undefined {
	const words = command.toLowerCase().replace(/[.!]+$/, "").trim().split(/\s+/);
	if (words.length > 1 && ["go", "walk", "run", "head", "climb", "move"].includes(words[0])) words.shift();
	if (words.length !== 1) return undefined;
	return DIRECTION_WORDS[words[0]];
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

/** Keeps the current room across turns and reports moves between rooms. */
export class Tracker {
	room: string | undefined;

	constructor(room?: string) {
		this.room = room;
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
		const room = fromStatus ?? fromText;
		if (room) {
			if (this.room && room !== this.room && command) {
				result.move = { from: this.room, to: room, direction, command: command.trim() };
			}
			if (fromText) {
				const start = lines.findIndex((l) => l.trim() === room);
				const after = lines.slice(start + 1);
				const end = after.findIndex((l) => !l.trim());
				const description = (end < 0 ? after : after.slice(0, end)).map((l) => l.trim()).filter(Boolean);
				if (description.length) result.description = description;
			}
			this.room = room;
		} else if (direction) {
			// Moved somewhere with no heading (a dark room, a death, a refusal we cannot tell apart).
			// Forget the room rather than draw a wrong passage.
			if (lines.some((l) => /pitch black|too dark/i.test(l))) this.room = undefined;
		}
		result.room = this.room;
		return result;
	}
}
