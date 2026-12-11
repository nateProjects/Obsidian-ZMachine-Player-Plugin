// A short list of well-loved Z-machine games that their authors give away. Nothing here is bundled:
// the player picks one and the plugin downloads it from the IF Archive, the community's own archive.
// No Obsidian imports, so it is tested in Node.

import { readStoryMetadata } from "./blorb";

export interface FreeGame {
	title: string;
	author: string;
	year: number;
	/** File name on the IF Archive, which is also what it is saved as. */
	file: string;
	ifdb: string;
	blurb: string;
}

export const IF_ARCHIVE_ZCODE = "https://ifarchive.org/if-archive/games/zcode/";

export const FREE_GAMES: FreeGame[] = [
	{ title: "Photopia", author: "Adam Cadre", year: 1998, file: "photopia.z5", ifdb: "ju778uv5xaswnlpl", blurb: "A short, much-discussed story told in scenes, with almost no puzzles." },
	{ title: "Curses", author: "Graham Nelson", year: 1993, file: "curses.z5", ifdb: "plvzam05bmz3enh8", blurb: "A sprawling, witty hunt through a rambling family house and the pasts it holds." },
	{ title: "Jigsaw", author: "Graham Nelson", year: 1995, file: "Jigsaw.z8", ifdb: "28uhmejlntcbccqm", blurb: "Travel through the twentieth century on one New Year's Eve, gathering pieces of a puzzle." },
	{ title: "Spider and Web", author: "Andrew Plotkin", year: 1998, file: "Tangle.z5", ifdb: "2xyccw3pe0uovfad", blurb: "A spy is interrogated and tells a story you can't quite trust. A classic of clever design." },
	{ title: "Shade", author: "Andrew Plotkin", year: 2000, file: "shade.z5", ifdb: "hsfc7fnl40k4a30q", blurb: "A short, unsettling story that starts with a very ordinary apartment." },
	{ title: "Slouching Towards Bedlam", author: "Star C. Foster and Daniel Ravipinto", year: 2003, file: "bedlam.z5", ifdb: "032krqe6bjn5au78", blurb: "A gothic steampunk mystery where a curse of too many words has gripped a Victorian asylum town." },
	{ title: "Savoir-Faire", author: "Emily Short", year: 2002, file: "Savoir-Faire.zblorb", ifdb: "p0cizeb3kiwzlm2p", blurb: "A charming puzzle game about a magician's family, where objects are linked by sympathetic magic." },
	{ title: "Lost Pig", author: "Admiral Jota", year: 2007, file: "LostPig.z8", ifdb: "mohwfk47yjzii14w", blurb: "You are an orc looking for a runaway pig. Funny, warm and not at all hard." },
	{ title: "Endless, Nameless", author: "Adam Cadre", year: 2012, file: "nameless.z8", ifdb: "7vtm1rq16hh3xch", blurb: "A strange, self-aware game that keeps rewriting what it is." },
	{ title: "Weird City Interloper", author: "C.E.J. Pacian", year: 2014, file: "WeirdCityInterloper.zblorb", ifdb: "wrt29d4nlm71udll", blurb: "A comic puzzle game about sneaking around a peculiar city." },
];

export const freeGameUrl = (game: FreeGame) => IF_ARCHIVE_ZCODE + encodeURIComponent(game.file);
export const freeGameIfdbUrl = (game: FreeGame) => `https://ifdb.org/viewgame?id=${game.ifdb}`;

/** A free game by the file name it is saved under (the library's way of recognising one). */
export const freeGameForFile = (fileName: string) =>
	FREE_GAMES.find((g) => g.file.toLowerCase() === fileName.toLowerCase());

/** True if the bytes are a Z-machine story. An error page from the archive is not. */
export function looksLikeStory(bytes: Uint8Array) {
	try {
		const meta = readStoryMetadata(bytes);
		return meta.version >= 1 && meta.version <= 8;
	} catch {
		return false;
	}
}
