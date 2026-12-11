// A tab listing every story file in the vault, with title, author, cover, blurb, when it was last
// played and how many saves it has.

import { FileSystemAdapter, ItemView, TFile, WorkspaceLeaf, debounce } from "obsidian";
import { join } from "path";
import { StoryMetadata, readStoryMetadata } from "./blorb";
import { INFOCOM_DESCRIPTIONS, INFOCOM_TITLES } from "./data/infocom";
import { listSaves } from "./saves";
import { storyInfo } from "./session";
import type ZMachinePlayerPlugin from "./main";
import { STORY_EXTENSIONS } from "./view";
import { GameFiles } from "./gameFiles";
import { INFOCOM_CATALOG } from "./data/infocomCatalog";
import { HINT_FILES } from "./hints";
import { ifdbUrl } from "./identity";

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
		this.registerEvent(this.app.vault.on("rename", (f) => isStory(f) && this.refreshSoon()));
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
		if (!entries.length) {
			el.createDiv({
				cls: "zmp-library-empty",
				text:
					"No story files yet. Add .z3, .z5, .z8 or .zblorb files anywhere in your vault. With Obsidian Sync, " +
					"turn on “Sync all other types” so they reach this device.",
			});
			return;
		}
		const grid = el.createDiv({ cls: "zmp-library-grid" });
		for (const entry of entries) this.card(grid, entry);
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
				const files = new GameFiles(this.app, { root: this.plugin.settings.gameFolder, game: file.basename, map: false, roomNotes: false });
				const catalog = INFOCOM_CATALOG[gameId];
				return {
					file,
					catalogId,
					gameId,
					meta,
					title: meta.title ?? INFOCOM_TITLES[gameId] ?? prettify(file.basename),
					blurb: meta.headline ?? meta.description ?? INFOCOM_DESCRIPTIONS[gameId],
					lastPlayed: saves.length ? Math.max(...saves.map((s) => s.mtime)) : undefined,
					saves: saves.filter((s) => !s.auto).length,
					ifdb: ifdbUrl(catalog),
					gallery: catalog?.gallery,
					hints: files.hasHints() ? "note" : HINT_FILES[gameId] ? "available" : "none",
					feelies: files.feelies().length,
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
		} else {
			cover.addClass("zmp-library-cover-blank");
			cover.createSpan({ text: entry.title.charAt(0) });
		}

		const body = card.createDiv({ cls: "zmp-library-body" });
		body.createDiv({ cls: "zmp-library-title", text: entry.title });
		const byline = [entry.meta.author, entry.meta.firstPublished].filter(Boolean).join(", ");
		if (byline) body.createDiv({ cls: "zmp-library-author", text: byline });
		if (entry.blurb) body.createDiv({ cls: "zmp-library-blurb", text: entry.blurb });

		const facts: string[] = [];
		if (entry.meta.version) facts.push(`Z-machine v${entry.meta.version}`);
		if (entry.meta.release) facts.push(`release ${entry.meta.release}`);
		facts.push(entry.lastPlayed ? `played ${window.moment(entry.lastPlayed).fromNow()}` : "not played yet");
		if (entry.saves) facts.push(entry.saves === 1 ? "1 save" : `${entry.saves} saves`);
		if (entry.hints === "note") facts.push("hints");
		else if (entry.hints === "available") facts.push("hints available");
		if (entry.feelies) facts.push(entry.feelies === 1 ? "1 feelie" : `${entry.feelies} feelies`);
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
	}
}
