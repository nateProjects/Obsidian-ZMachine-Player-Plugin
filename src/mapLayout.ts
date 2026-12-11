// Builds a game map in Obsidian's Canvas format (JSON Canvas 1.0): a card per room, an arrow per
// passage. Only adds; never moves or deletes what is already there, so the player's own layout
// and notes on the canvas survive. No Obsidian imports, so it is tested in Node.

import { Direction, Move, SHORT_DIRECTION } from "./tracker";

export interface CanvasNode {
	id: string;
	type: string;
	x: number;
	y: number;
	width: number;
	height: number;
	text?: string;
	file?: string;
	[key: string]: unknown;
}

export interface CanvasEdge {
	id: string;
	fromNode: string;
	toNode: string;
	fromSide?: Side;
	toSide?: Side;
	fromEnd?: "none" | "arrow";
	toEnd?: "none" | "arrow";
	label?: string;
	[key: string]: unknown;
}

export interface CanvasData {
	nodes: CanvasNode[];
	edges: CanvasEdge[];
	[key: string]: unknown;
}

type Side = "top" | "bottom" | "left" | "right";

export const ROOM_WIDTH = 240;
export const ROOM_HEIGHT = 60;
const STEP_X = 360;
const STEP_Y = 220;
const GAP = 24;

const VECTORS: Record<Direction, [number, number]> = {
	north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0],
	northeast: [1, -1], northwest: [-1, -1], southeast: [1, 1], southwest: [-1, 1],
	up: [0.5, -1], down: [-0.5, 1], in: [1, 0.5], out: [-1, -0.5],
};

/** Stable node id for a room name: the same room always maps to the same card. */
export function roomNodeId(room: string) {
	return "zmp-room-" + room.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function parseCanvas(text: string): CanvasData {
	try {
		const data = JSON.parse(text || "{}") as Partial<CanvasData>;
		return { ...data, nodes: Array.isArray(data.nodes) ? data.nodes : [], edges: Array.isArray(data.edges) ? data.edges : [] };
	} catch {
		return { nodes: [], edges: [] };
	}
}

export function stringifyCanvas(data: CanvasData) {
	return JSON.stringify(data, null, "\t");
}

const overlaps = (a: { x: number; y: number; width: number; height: number }, b: CanvasNode) =>
	a.x < b.x + b.width + GAP && b.x < a.x + a.width + GAP && a.y < b.y + b.height + GAP && b.y < a.y + a.height + GAP;

function freeSpot(data: CanvasData, origin: CanvasNode | undefined, vector: [number, number]) {
	const base = origin ?? { x: 0, y: 0 };
	const fits = (x: number, y: number) => !data.nodes.some((n) => overlaps({ x, y, width: ROOM_WIDTH, height: ROOM_HEIGHT }, n));
	if (!origin && fits(0, 0) && !data.nodes.length) return { x: 0, y: 0 };
	// Straight on first, then a step to either side, before going further out: a card further out
	// along the line would put its arrow through the card in between.
	const [px, py] = [-vector[1], vector[0]];
	for (let k = 1; k <= 8; k++) {
		for (const side of [0, 1, -1]) {
			const x = Math.round(base.x + (vector[0] * k + px * side) * STEP_X);
			const y = Math.round(base.y + (vector[1] * k + py * side) * STEP_Y);
			if (fits(x, y)) return { x, y };
		}
	}
	// Crowded: walk outward in rings until a gap turns up.
	for (let ring = 1; ring < 50; ring++) {
		for (let i = -ring; i <= ring; i++) {
			for (const [dx, dy] of [[i, -ring], [i, ring], [-ring, i], [ring, i]]) {
				const x = base.x + dx * STEP_X;
				const y = base.y + dy * STEP_Y;
				if (fits(x, y)) return { x, y };
			}
		}
	}
	return { x: base.x, y: base.y + STEP_Y * 50 };
}

export interface RoomCard {
	/** The room's note (room notes on): the card's title links to it. */
	note?: string;
	/** The room's description, from which the card shows the first sentence. */
	description?: string[];
}

/** The first sentence of a description, cut to fit a card. */
export function cardSummary(description?: string[]) {
	const text = (description ?? []).join(" ").trim();
	if (!text) return "";
	const sentence = /^.*?[.!?](?=\s|$)/.exec(text)?.[0] ?? text;
	return sentence.length > 110 ? sentence.slice(0, 107).replace(/\s+\S*$/, "") + "…" : sentence;
}

function cardText(room: string, card: RoomCard) {
	const title = card.note ? `**[[${card.note.replace(/\.md$/, "")}|${room}]]**` : `**${room}**`;
	const summary = cardSummary(card.description);
	return summary ? `${title}\n\n${summary}` : title;
}

/** The room's card, added beside `near` (in `direction`) if it is not on the map yet. */
export function ensureRoom(
	data: CanvasData,
	room: string,
	card: RoomCard = {},
	near?: { room: string; direction?: Direction },
): CanvasNode {
	const id = roomNodeId(room);
	const existing = data.nodes.find((n) => n.id === id);
	if (existing) return existing;
	const origin = near ? data.nodes.find((n) => n.id === roomNodeId(near.room)) : undefined;
	const vector = near?.direction ? VECTORS[near.direction] : [1, 1];
	const { x, y } = freeSpot(data, origin, vector as [number, number]);
	// A text card, not a file card: a file card shows the note's name twice (the canvas label above
	// it and Obsidian's inline title inside it), while a text card holds the name once, as a link.
	const text = cardText(room, card);
	const node: CanvasNode = { id, type: "text", text, x, y, width: ROOM_WIDTH, height: text.includes("\n") ? ROOM_HEIGHT * 2 : ROOM_HEIGHT };
	data.nodes.push(node);
	return node;
}

function sides(from: CanvasNode, to: CanvasNode): [Side, Side] {
	const dx = to.x + to.width / 2 - (from.x + from.width / 2);
	const dy = to.y + to.height / 2 - (from.y + from.height / 2);
	if (Math.abs(dx) / STEP_X > Math.abs(dy) / STEP_Y) return dx > 0 ? ["right", "left"] : ["left", "right"];
	return dy > 0 ? ["bottom", "top"] : ["top", "bottom"];
}

/**
 * Records a passage. The first move between two rooms draws an arrow labelled with the direction
 * ("n") or the command ("climb tree"); coming back the other way makes it two-headed, labelled
 * "n ↔ s". Returns true if the map changed.
 */
export function addMove(data: CanvasData, move: Move, cards: { from?: RoomCard; to?: RoomCard } = {}): boolean {
	const before = stringifyCanvas(data);
	const from = ensureRoom(data, move.from, cards.from);
	const to = ensureRoom(data, move.to, cards.to, { room: move.from, direction: move.direction });
	const label = move.direction ? SHORT_DIRECTION[move.direction] : move.command;
	const forward = data.edges.find((e) => e.fromNode === from.id && e.toNode === to.id);
	const backward = data.edges.find((e) => e.fromNode === to.id && e.toNode === from.id);
	if (forward) {
		const labels = (forward.label ?? "").split(" ↔ ");
		if (!labels[0]) forward.label = label;
	} else if (backward) {
		backward.fromEnd = "arrow";
		const [there] = (backward.label ?? "").split(" ↔ ");
		backward.label = there ? `${there} ↔ ${label}` : label;
	} else {
		const [fromSide, toSide] = sides(from, to);
		data.edges.push({
			id: `zmp-edge-${from.id.slice(9)}--${to.id.slice(9)}`,
			fromNode: from.id,
			fromSide,
			toNode: to.id,
			toSide,
			toEnd: "arrow",
			label,
		});
	}
	return stringifyCanvas(data) !== before;
}
