// The vault files that belong to one game besides its saves: the map canvas, room notes and the
// game's notes. Everything lives under "<game folder>/<game>/".

import { App, Notice, TFile, TFolder, normalizePath, requestUrl } from "obsidian";
import { CanvasData, addMove, ensureRoom, parseCanvas, stringifyCanvas } from "./mapLayout";
import { Move } from "./tracker";
import { HintQuestion, REMOTE_HINTS, bundledHintsToMarkdown, hintsToMarkdown, hintsUrl, parseHintsHtml, parseHintsMarkdown } from "./hints";
import { FREE_HINTS } from "./data/freeHints";
import { CatalogGame } from "./data/infocomCatalog";
import { ifdbUrl } from "./identity";
import { coverUrlFrom, ifdbRecordUrl, imageExtension } from "./covers";

export const FEELIES_SOURCES = [
	{ name: "IF Archive: Infocom shipped documentation", url: "https://www.ifarchive.org/indexes/if-archive/infocom/shipped-documentation/" },
	{ name: "Infocom Gallery: grey box contents", url: "http://infocom.elsewhere.org/gallery/greybox.html" },
];
const FEELIE_FILE = /\.(png|jpe?g|gif|webp|svg|bmp|pdf)$/i;
const FEELIES_MARKER = "%% Feelies below are listed by Z-Machine Player each time this note opens. %%";

export interface GameFilesOptions {
	root: string;
	game: string;
	map: boolean;
	roomNotes: boolean;
	/** Which game this is (for hints), and its catalogue entry (for links). */
	gameId?: string;
	catalog?: CatalogGame;
}

/** A file name Obsidian accepts on every platform: no \ / : * ? " < > | # ^ [ ] characters. */
export function safeFileName(name: string) {
	return name.replace(/[\\/:*?"<>|#^[\]]/g, "").replace(/\s+/g, " ").trim().slice(0, 100) || "Untitled";
}

export class GameFiles {
	private queue: Promise<unknown> = Promise.resolve();
	private seenRooms = new Set<string>();

	constructor(
		private app: App,
		private options: GameFilesOptions,
	) {}

	get folder() {
		return normalizePath(`${this.options.root}/${safeFileName(this.options.game)}`);
	}
	get mapPath() {
		return normalizePath(`${this.folder}/${safeFileName(this.options.game)} map.canvas`);
	}
	get notesPath() {
		return normalizePath(`${this.folder}/${safeFileName(this.options.game)} notes.md`);
	}
	get hintsPath() {
		return normalizePath(`${this.folder}/${safeFileName(this.options.game)} hints.md`);
	}
	get feeliesFolder() {
		return normalizePath(`${this.folder}/Feelies`);
	}
	get feeliesPath() {
		return normalizePath(`${this.folder}/${safeFileName(this.options.game)} feelies.md`);
	}
	roomNotePath(room: string) {
		return normalizePath(`${this.folder}/Rooms/${safeFileName(room)}.md`);
	}

	/** Link text for a room: a wikilink to its note when room notes are on, else plain text. */
	roomLink(room: string) {
		if (!this.options.roomNotes) return room;
		return `[[${this.roomNotePath(room).replace(/\.md$/, "")}|${room}]]`;
	}

	/** Called for every room the player is in; first sight creates its note and its card. */
	seeRoom(room: string, description?: string[]) {
		const first = !this.seenRooms.has(room);
		this.seenRooms.add(room);
		if (!first && !description) return this.queue;
		return this.enqueue(async () => {
			if (this.options.roomNotes) await this.writeRoomNote(room, description);
			if (this.options.map && first) {
				await this.updateMap((data) => {
					const before = data.nodes.length;
					ensureRoom(data, room, this.card(room, description));
					return data.nodes.length !== before;
				});
			}
		});
	}

	/** `description` is the room just entered, if this turn showed it. */
	recordMove(move: Move, description?: string[]) {
		if (!this.options.map) return this.queue;
		return this.enqueue(() =>
			this.updateMap((data) => addMove(data, move, { from: this.card(move.from), to: this.card(move.to, description) })),
		);
	}

	/** Waits for pending writes (used before closing and in tests). */
	settled() {
		return this.queue;
	}

	async openMap() {
		await this.enqueue(() => this.updateMap(() => false));
		await this.openInSplit(this.mapPath);
	}

	async openNotes() {
		await this.enqueue(async () => {
			if (this.app.vault.getAbstractFileByPath(this.notesPath)) return;
			await this.ensureFolder(this.folder);
			const game = this.options.game;
			const links = [
				this.options.map ? `Map: [[${this.mapPath}|${game} map]]` : "",
				`Hints: [[${this.hintsPath.replace(/\.md$/, "")}|${game} hints]]`,
				`Feelies: [[${this.feeliesPath.replace(/\.md$/, "")}|${game} feelies]]`,
				ifdbUrl(this.options.catalog) ? `[IFDB](${ifdbUrl(this.options.catalog)})` : "",
			]
				.filter(Boolean)
				.join(" · ");
			await this.app.vault.create(
				this.notesPath,
				[
					links,
					"",
					"## Puzzles",
					"",
					"- ",
					"",
					"## Hints",
					"",
					"Hints written as folded callouts stay hidden until you click them:",
					"",
					"> [!tip]- A hint for the mailbox",
					"> Try opening it.",
					"",
				].join("\n"),
			);
		});
		await this.openInSplit(this.notesPath);
	}

	// ---- Hints ------------------------------------------------------------------------------

	private hintsCache: { mtime: number; questions: HintQuestion[] } | undefined;

	/** The hints note's questions, or [] if there is no hints note yet. */
	async readHints(): Promise<HintQuestion[]> {
		const file = this.app.vault.getAbstractFileByPath(this.hintsPath);
		if (!(file instanceof TFile)) return [];
		if (this.hintsCache?.mtime !== file.stat.mtime) {
			this.hintsCache = { mtime: file.stat.mtime, questions: parseHintsMarkdown(await this.app.vault.read(file)) };
		}
		return this.hintsCache.questions;
	}

	hasHints() {
		return this.app.vault.getAbstractFileByPath(this.hintsPath) instanceof TFile;
	}

	/** Downloads this game's hint book from GitHub (only when the player asks) and opens it. */
	async downloadHints(): Promise<boolean> {
		// Hints written for the free games ship with the plugin: no download.
		const bundled = this.options.gameId ? FREE_HINTS[this.options.gameId] : undefined;
		if (bundled) return this.saveHintsMarkdown(bundledHintsToMarkdown(bundled));
		const remote = this.options.gameId ? REMOTE_HINTS[this.options.gameId] : undefined;
		if (remote) {
			try {
				const book = parseHintsHtml((await requestUrl({ url: remote.url })).text, remote.title, remote.credit);
				if (!book.sections.length) throw new Error("the page was not in the expected format");
				return this.saveHintsMarkdown(bundledHintsToMarkdown(book));
			} catch (e) {
				new Notice(`Could not download the hints: ${(e as Error).message}`);
				return false;
			}
		}
		const url = this.options.gameId ? hintsUrl(this.options.gameId) : undefined;
		if (!url) {
			new Notice("There is no hint book for this game in infocom-hints-html. You can import one from a JSON file.");
			return false;
		}
		let book: unknown;
		try {
			book = (await requestUrl({ url })).json;
		} catch (e) {
			new Notice(`Could not download the hints: ${(e as Error).message}`);
			return false;
		}
		return this.saveHints(book, `downloaded ${window.moment().format("YYYY-MM-DD")}`);
	}

	/** Converts a hint-book JSON file from the vault. */
	async importHints(file: TFile): Promise<boolean> {
		let book: unknown;
		try {
			book = JSON.parse(await this.app.vault.read(file));
		} catch {
			new Notice(`${file.name} is not valid JSON.`);
			return false;
		}
		return this.saveHints(book, `imported from ${file.name}`);
	}

	private async saveHints(book: unknown, source: string) {
		let markdown: string;
		try {
			markdown = hintsToMarkdown(book as Parameters<typeof hintsToMarkdown>[0], source);
		} catch (e) {
			new Notice((e as Error).message);
			return false;
		}
		return this.saveHintsMarkdown(markdown);
	}

	private async saveHintsMarkdown(markdown: string) {
		await this.enqueue(async () => {
			await this.ensureFolder(this.folder);
			const existing = this.app.vault.getAbstractFileByPath(this.hintsPath);
			if (existing instanceof TFile) await this.app.vault.modify(existing, markdown);
			else await this.app.vault.create(this.hintsPath, markdown);
		});
		await this.openInSplit(this.hintsPath);
		return true;
	}

	async openHints() {
		if (this.hasHints()) await this.openInSplit(this.hintsPath);
		else await this.downloadHints();
	}

	// ---- Cover art ---------------------------------------------------------------------------

	/** The cover image saved in the game's folder, if there is one. */
	coverFile(): TFile | undefined {
		for (const ext of ["jpg", "png", "gif", "webp"]) {
			const file = this.app.vault.getAbstractFileByPath(normalizePath(`${this.folder}/cover.${ext}`));
			if (file instanceof TFile) return file;
		}
		return undefined;
	}

	/** Downloads the game's cover from IFDB (only when the player asks) and saves it as cover.<ext>. */
	async downloadCover(ifdbId: string | undefined, quiet = false): Promise<TFile | undefined> {
		const say = (text: string) => !quiet && new Notice(text);
		if (!ifdbId) {
			say("This game is not in the Infocom catalogue, so there is no IFDB page to take a cover from.");
			return undefined;
		}
		try {
			const coverUrl = coverUrlFrom((await requestUrl({ url: ifdbRecordUrl(ifdbId) })).json);
			if (!coverUrl) {
				say("IFDB has no cover for this game.");
				return undefined;
			}
			const bytes = new Uint8Array((await requestUrl({ url: coverUrl })).arrayBuffer);
			const ext = imageExtension(bytes);
			if (!ext || bytes.length > 8_000_000) {
				say("IFDB sent something that is not a usable picture.");
				return undefined;
			}
			return await this.enqueue(async () => {
				await this.ensureFolder(this.folder);
				const existing = this.coverFile();
				if (existing) await this.app.fileManager.trashFile(existing);
				return this.app.vault.createBinary(normalizePath(`${this.folder}/cover.${ext}`), bytes.buffer);
			});
		} catch (e) {
			say(`Could not download the cover: ${(e as Error).message}`);
			return undefined;
		}
	}

	// ---- Feelies -----------------------------------------------------------------------------

	/** The images and PDFs in the game's Feelies folder. */
	feelies(): TFile[] {
		const folder = this.app.vault.getAbstractFileByPath(this.feeliesFolder);
		if (!(folder instanceof TFolder)) return [];
		const files: TFile[] = [];
		const walk = (f: TFolder) => {
			for (const c of f.children) {
				if (c instanceof TFolder) walk(c);
				else if (c instanceof TFile && FEELIE_FILE.test(c.name)) files.push(c);
			}
		};
		walk(folder);
		return files.sort((a, b) => a.path.localeCompare(b.path));
	}

	/** Writes the feelies note (its list of files is refreshed each time) and opens it. */
	async openFeelies() {
		await this.enqueue(async () => {
			await this.ensureFolder(this.feeliesFolder);
			const list = this.feelies().map((f) => `![[${f.path}]]`).join("\n\n") || "*No feelies yet.*";
			const existing = this.app.vault.getAbstractFileByPath(this.feeliesPath);
			if (existing instanceof TFile) {
				await this.app.vault.process(existing, (text) => {
					const at = text.indexOf(FEELIES_MARKER);
					return at < 0 ? `${text.trimEnd()}\n\n${FEELIES_MARKER}\n\n${list}\n` : `${text.slice(0, at)}${FEELIES_MARKER}\n\n${list}\n`;
				});
				return;
			}
			const gallery = this.options.catalog?.gallery;
			const ifdb = ifdbUrl(this.options.catalog);
			const sources = [
				...FEELIES_SOURCES.map((s) => `- [${s.name}](${s.url})`),
				gallery ? `- [This game on the Infocom Gallery](${gallery})` : "",
				ifdb ? `- [This game on IFDB](${ifdb})` : "",
			].filter(Boolean);
			await this.app.vault.create(
				this.feeliesPath,
				[
					`Put scans, photos or PDFs of the game's feelies, box and manual in the \`${this.feeliesFolder}\` folder; they appear below. Some games ask copy-protection questions whose answers are in the feelies.`,
					"",
					"Where to find them:",
					"",
					...sources,
					"",
					FEELIES_MARKER,
					"",
					list,
					"",
				].join("\n"),
			);
		});
		await this.openInSplit(this.feeliesPath);
	}

	private card(room: string, description?: string[]) {
		return { note: this.options.roomNotes ? this.roomNotePath(room) : undefined, description };
	}

	private enqueue<T>(task: () => Promise<T>): Promise<T> {
		const next = this.queue.then(task, task);
		this.queue = next.catch((e) => console.error("Z-Machine Player:", e));
		return next;
	}

	private async ensureFolder(path: string) {
		const parts = normalizePath(path).split("/");
		for (let i = 1; i <= parts.length; i++) {
			const p = parts.slice(0, i).join("/");
			if (!this.app.vault.getAbstractFileByPath(p)) await this.app.vault.createFolder(p).catch(() => {});
		}
	}

	private async writeRoomNote(room: string, description?: string[]) {
		const path = this.roomNotePath(room);
		const existing = this.app.vault.getAbstractFileByPath(path);
		if (existing instanceof TFile) {
			// Add the description once, if the note was made before it was seen (e.g. a dark room).
			if (description?.length) {
				await this.app.vault.process(existing, (text) =>
					/^> /m.test(text) ? text : `${description.map((l) => `> ${l}`).join("\n")}\n\n${text}`,
				);
			}
			return;
		}
		await this.ensureFolder(`${this.folder}/Rooms`);
		// No "# Room" heading: Obsidian already shows the file name as the note's title.
		const body: string[] = [];
		if (description?.length) body.push(...description.map((l) => `> ${l}`), "");
		body.push(`Game: [[${this.notesPath.replace(/\.md$/, "")}|${this.options.game}]]`, "", "## Notes", "", "");
		await this.app.vault.create(path, body.join("\n"));
	}

	private async updateMap(change: (data: CanvasData) => boolean) {
		const existing = this.app.vault.getAbstractFileByPath(this.mapPath);
		if (existing instanceof TFile) {
			await this.app.vault.process(existing, (text) => {
				const data = parseCanvas(text);
				const changed = change(data);
				return changed || !text.trim() ? stringifyCanvas(data) : text;
			});
			return;
		}
		await this.ensureFolder(this.folder);
		const data = parseCanvas("");
		change(data);
		await this.app.vault.create(this.mapPath, stringifyCanvas(data));
	}

	private async openInSplit(path: string) {
		const file = this.app.vault.getAbstractFileByPath(path);
		if (!(file instanceof TFile)) return;
		const open = this.app.workspace.getLeavesOfType(file.extension === "canvas" ? "canvas" : "markdown").find(
			(l) => l.getViewState().state?.file === path,
		);
		if (open) {
			this.app.workspace.setActiveLeaf(open, { focus: true });
			return;
		}
		await this.app.workspace.getLeaf("split").openFile(file);
	}
}
