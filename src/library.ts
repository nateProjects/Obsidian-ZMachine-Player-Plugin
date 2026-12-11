// A tab listing every story file in the vault, with title, author, cover, blurb, when it was last
// played and how many saves it has.

import { FileSystemAdapter, ItemView, Notice, TFile, TFolder, WorkspaceLeaf, debounce } from "obsidian";
import { join } from "path";
import { StoryMetadata, readStoryMetadata } from "./blorb";
import { INFOCOM_DESCRIPTIONS, INFOCOM_TITLES } from "./data/infocom";
import { listSaves } from "./saves";
import { storyInfo } from "./session";
import type ZMachinePlayerPlugin from "./main";
import { STORY_EXTENSIONS } from "./view";
import { GameFiles } from "./gameFiles";
import { INFOCOM_CATALOG } from "./data/infocomCatalog";
import { HINT_FILES, REMOTE_HINTS } from "./hints";
import { FREE_HINTS } from "./data/freeHints";
import { ifdbUrl } from "./identity";
import { freeGameForFile } from "./freeGames";

export const VIEW_TYPE_LIBRARY = "z-machine-library";

interface LibraryEntry {
	file: TFile;
	catalogId: string;
	meta: StoryMetadata;
	title: string;
	blurb?: string;
	lastPlayed?: number;
	saves: number;
	gameId: string;
	ifdb?: string;
	gallery?: string;
	hints: "note" | "available" | "none";
	feelies: number;
	/** A cover saved in the game's folder (downloaded from IFDB), when the story file has none of its own. */
	cover?: TFile;
	ifdbId?: string;
	author?: string;
	files: GameFiles;
}

/** "zork1" → "Zork1", "the_lurking-horror" → "The Lurking Horror". */
const prettify = (name: string) => name.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export class LibraryView extends ItemView {
	private coverUrls: string[] = [];
	private refreshSoon = debounce(() => void this.refresh(), 500, true);

	constructor(
		leaf: WorkspaceLeaf,
		private plugin: ZMachinePlayerPlugin,
	) {
		super(leaf);
	}

	getViewType() {
		return VIEW_TYPE_LIBRARY;
	}

	getDisplayText() {
		return "Story library";
	}

	getIcon() {
		return "library";
	}

	async onOpen() {
		this.contentEl.addClass("zmp-library");
		const isStory = (f: unknown) => f instanceof TFile && STORY_EXTENSIONS.includes(f.extension.toLowerCase());
		this.registerEvent(this.app.vault.on("create", (f) => isStory(f) && this.refreshSoon()));
		this.registerEvent(this.app.vault.on("delete", (f) => isStory(f) && this.refreshSoon()));
		this.registerEvent(this.app.vault.on("rename", (f) => (isStory(f) || f instanceof TFolder) && this.refreshSoon()));
		const isGamesFolder = (f: unknown) => f instanceof TFolder && f.path.toLowerCase() === this.plugin.settings.storyFolder.toLowerCase();
		this.registerEvent(this.app.vault.on("create", (f) => isGamesFolder(f) && this.refreshSoon()));
		this.registerEvent(this.app.vault.on("delete", (f) => isGamesFolder(f) && this.refreshSoon()));
		await this.refresh();
	}

	async onClose() {
		this.revokeCovers();
	}

	private revokeCovers() {
		for (const url of this.coverUrls) URL.revokeObjectURL(url);
		this.coverUrls = [];
	}

	async refresh() {
		const entries = await this.loadEntries();
		this.revokeCovers();
		const el = this.contentEl;
		el.empty();
		const header = el.createDiv({ cls: "zmp-library-header" });
		header.createEl("h2", { text: "Story library" });
		header.createDiv({
			cls: "zmp-library-count",
			text: entries.length === 1 ? "1 story in this vault" : `${entries.length} stories in this vault`,
		});
		const folder = this.plugin.settings.storyFolder;
		const folderMissing = !this.storyFolderExists(folder);
		const tools = header.createDiv({ cls: "zmp-library-tools" });
		if (folderMissing) {
			const create = tools.createEl("button", { text: "Create games folder" });
			create.onclick = () => void this.plugin.createStoryFolder().then(() => this.refresh());
		}
		const free = tools.createEl("button", { text: "Add free games…" });
		free.onclick = () => this.plugin.openFreeGames();
		const missing = entries.filter((e) => !e.meta.cover && !e.cover && e.ifdbId);
		if (missing.length) {
			const covers = tools.createEl("button", {
				text: missing.length === 1 ? "Get 1 missing cover" : `Get ${missing.length} missing covers`,
			});
			covers.onclick = () => void this.getCovers(missing, covers);
		}
		if (!entries.length) {
			el.createDiv({
				cls: "zmp-library-empty",
				text:
					`No story files yet. Put .z3, .z5, .z8 or .zblorb files in “${folder}” (or anywhere in your vault)` +
					(folderMissing ? ", and use Create games folder to make that folder" : "") +
					". With Obsidian Sync, turn on “Sync all other types” so they reach this device.",
			});
			return;
		}
		const grid = el.createDiv({ cls: "zmp-library-grid" });
		for (const entry of entries) this.card(grid, entry);
	}

	/** True if the games folder is there, however its capitals were typed. */
	private storyFolderExists(folder: string) {
		const want = folder.toLowerCase();
		return this.app.vault.getAllLoadedFiles().some((f) => f instanceof TFolder && f.path.toLowerCase() === want);
	}

	private async loadEntries(): Promise<LibraryEntry[]> {
		const adapter = this.app.vault.adapter;
		const base = adapter instanceof FileSystemAdapter ? adapter.getBasePath() : undefined;
		const files = this.app.vault.getFiles().filter((f) => STORY_EXTENSIONS.includes(f.extension.toLowerCase()));
		const entries = await Promise.all(
			files.map(async (file): Promise<LibraryEntry> => {
				let meta: StoryMetadata = { format: "unknown", version: 0 };
				try {
					meta = readStoryMetadata(new Uint8Array(await this.app.vault.readBinary(file)));
				} catch {
					// Unreadable file: still listed, so it can be played or removed.
				}
				const info = base ? storyInfo(join(base, file.path)) : undefined;
				const catalogId = info?.catalogId ?? file.basename.toLowerCase();
				const gameId = info?.gameId ?? catalogId;
				const saves = base ? listSaves(join(base, this.plugin.settings.savesFolder, catalogId || "story")) : [];
				const catalog = INFOCOM_CATALOG[gameId];
				const files = new GameFiles(this.app, { root: this.plugin.settings.gameFolder, game: file.basename, map: false, roomNotes: false, gameId, catalog });
				const free = freeGameForFile(file.name);
				return {
					file,
					catalogId,
					gameId,
					meta,
					title: meta.title ?? INFOCOM_TITLES[gameId] ?? free?.title ?? prettify(file.basename),
					author: meta.author ?? free?.author,
					blurb: meta.headline ?? meta.description ?? INFOCOM_DESCRIPTIONS[gameId],
					lastPlayed: saves.length ? Math.max(...saves.map((s) => s.mtime)) : undefined,
					saves: saves.filter((s) => !s.auto).length,
					ifdb: ifdbUrl(catalog),
					gallery: catalog?.gallery,
					hints: files.hasHints() ? "note" : HINT_FILES[gameId] || FREE_HINTS[gameId] || REMOTE_HINTS[gameId] ? "available" : "none",
					feelies: files.feelies().length,
					cover: files.coverFile(),
					ifdbId: catalog?.ifdb ?? free?.ifdb,
					files,
				};
			}),
		);
		return entries.sort((a, b) => (b.lastPlayed ?? 0) - (a.lastPlayed ?? 0) || a.title.localeCompare(b.title));
	}

	private card(grid: HTMLElement, entry: LibraryEntry) {
		const card = grid.createDiv({ cls: "zmp-library-card" });
		const cover = card.createDiv({ cls: "zmp-library-cover" });
		if (entry.meta.cover) {
			const url = URL.createObjectURL(new Blob([entry.meta.cover.data], { type: entry.meta.cover.mime }));
			this.coverUrls.push(url);
			cover.createEl("img", { attr: { src: url, alt: `Cover of ${entry.title}` } });
		} else if (entry.cover) {
			cover.createEl("img", { attr: { src: this.app.vault.getResourcePath(entry.cover), alt: `Cover of ${entry.title}` } });
		} else {
			cover.addClass("zmp-library-cover-blank");
			cover.createSpan({ text: entry.title.charAt(0) });
		}

		const body = card.createDiv({ cls: "zmp-library-body" });
		body.createDiv({ cls: "zmp-library-title", text: entry.title });
		if (entry.hints !== "none" || entry.feelies) {
			const badges = body.createDiv({ cls: "zmp-library-badges" });
			if (entry.hints === "note") badges.createSpan({ cls: "zmp-badge zmp-badge-on", text: "Hints saved" });
			else if (entry.hints === "available") badges.createSpan({ cls: "zmp-badge", text: "Hints available" });
			if (entry.feelies) badges.createSpan({ cls: "zmp-badge zmp-badge-on", text: entry.feelies === 1 ? "1 feelie" : `${entry.feelies} feelies` });
		}
		const byline = [entry.author, entry.meta.firstPublished].filter(Boolean).join(", ");
		if (byline) body.createDiv({ cls: "zmp-library-author", text: byline });
		if (entry.blurb) body.createDiv({ cls: "zmp-library-blurb", text: entry.blurb });

		const facts: string[] = [];
		if (entry.meta.version) facts.push(`Z-machine v${entry.meta.version}`);
		if (entry.meta.release) facts.push(`release ${entry.meta.release}`);
		facts.push(entry.lastPlayed ? `played ${window.moment(entry.lastPlayed).fromNow()}` : "not played yet");
		if (entry.saves) facts.push(entry.saves === 1 ? "1 save" : `${entry.saves} saves`);
		body.createDiv({ cls: "zmp-library-facts", text: facts.join(" · ") });
		if (entry.ifdb || entry.gallery) {
			const links = body.createDiv({ cls: "zmp-library-links" });
			if (entry.ifdb) links.createEl("a", { text: "IFDB", href: entry.ifdb, cls: "external-link" });
			if (entry.gallery) links.createEl("a", { text: "Infocom Gallery", href: entry.gallery, cls: "external-link" });
		}
		body.createDiv({ cls: "zmp-library-path", text: entry.file.path });

		const actions = body.createDiv({ cls: "zmp-library-actions" });
		const play = actions.createEl("button", { text: entry.lastPlayed ? "Continue" : "Play", cls: "mod-cta" });
		play.onclick = () => void this.plugin.playStory(entry.file);
		if (entry.hints !== "none") {
			const hints = actions.createEl("button", { text: entry.hints === "note" ? "Open hints" : "Get hints" });
			hints.onclick = () => {
				hints.disabled = true;
				void entry.files.openHints().then(() => this.refresh());
			};
		}
		if (!entry.meta.cover && !entry.cover && entry.ifdbId) {
			const get = actions.createEl("button", { text: "Get cover" });
			get.onclick = () => {
				get.disabled = true;
				get.setText("Getting…");
				void entry.files.downloadCover(entry.ifdbId).then((file) => (file ? this.refresh() : this.refreshButton(get)));
			};
		}
	}

	private refreshButton(button: HTMLButtonElement) {
		button.disabled = false;
		button.setText("Get cover");
	}

	/** One game at a time, so IFDB is not hit in a burst. */
	private async getCovers(entries: LibraryEntry[], button: HTMLButtonElement) {
		button.disabled = true;
		let got = 0;
		for (const [i, entry] of entries.entries()) {
			button.setText(`Getting covers… ${i + 1}/${entries.length}`);
			if (await entry.files.downloadCover(entry.ifdbId, true)) got++;
		}
		new Notice(`Got ${got} of ${entries.length} covers from IFDB.`);
		await this.refresh();
	}
}
