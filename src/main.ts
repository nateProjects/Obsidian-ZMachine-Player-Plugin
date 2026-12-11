import { FuzzySuggestModal, Notice, Plugin, TFile, TFolder, WorkspaceLeaf } from "obsidian";
import { DEFAULT_SETTINGS, ZMachineSettingTab, ZMachineSettings, cleanSettings } from "./settings";
import { STORY_EXTENSIONS, StoryView, VIEW_TYPE_ZMACHINE } from "./view";
import { StoryPanel, VIEW_TYPE_PANEL } from "./panel";
import { LibraryView, VIEW_TYPE_LIBRARY } from "./library";
import { FreeGamesModal } from "./freeGamesModal";

export default class ZMachinePlayerPlugin extends Plugin {
	settings: ZMachineSettings = DEFAULT_SETTINGS;

	async onload() {
		await this.loadSettings();
		this.registerView(VIEW_TYPE_ZMACHINE, (leaf) => new StoryView(leaf, this));
		this.registerView(VIEW_TYPE_PANEL, (leaf) => new StoryPanel(leaf, this));
		this.registerView(VIEW_TYPE_LIBRARY, (leaf) => new LibraryView(leaf, this));
		this.registerEvent(this.app.workspace.on("active-leaf-change", () => this.updatePanels()));

		try {
			this.registerExtensions(STORY_EXTENSIONS, VIEW_TYPE_ZMACHINE);
		} catch (error) {
			// Another plugin already claims one of these extensions; the command below still works.
			console.warn("Z-Machine Player: could not register story file extensions", error);
		}

		this.addCommand({
			id: "open-story",
			name: "Play a story file…",
			callback: () => new StoryPicker(this).open(),
		});

		this.addCommand({
			id: "save-game",
			name: "Save game…",
			checkCallback: (checking) => this.withActiveStory(checking, (view) => view.saveAs()),
		});

		this.addCommand({
			id: "restore-save",
			name: "Restore a save…",
			checkCallback: (checking) => this.withActiveStory(checking, (view) => view.openRestoreList()),
		});

		this.addCommand({
			id: "open-map",
			name: "Open map",
			checkCallback: (checking) => this.withActiveStory(checking, (view) => view.openMap()),
		});

		this.addCommand({
			id: "open-notes",
			name: "Open game notes",
			checkCallback: (checking) => this.withActiveStory(checking, (view) => view.openNotes()),
		});

		this.addCommand({
			id: "get-hints",
			name: "Get hints for this game",
			checkCallback: (checking) => this.withActiveStory(checking, (view) => view.downloadHints()),
		});

		this.addCommand({
			id: "import-hints",
			name: "Import hints from a file…",
			checkCallback: (checking) =>
				this.withActiveStory(checking, (view) => new JsonPicker(this, (file) => view.importHints(file)).open()),
		});

		this.addCommand({
			id: "open-feelies",
			name: "Open feelies",
			checkCallback: (checking) => this.withActiveStory(checking, (view) => view.openFeelies()),
		});

		this.addCommand({ id: "open-panel", name: "Open story panel", callback: () => void this.openPanel() });
		this.addCommand({ id: "add-free-games", name: "Add free games…", callback: () => this.openFreeGames() });
		this.addCommand({ id: "create-story-folder", name: "Create games folder", callback: () => void this.createStoryFolder() });
		this.addCommand({ id: "open-library", name: "Open story library", callback: () => void this.openLibrary() });

		this.addRibbonIcon("library", "Open story library", () => void this.openLibrary());
		this.addSettingTab(new ZMachineSettingTab(this.app, this));
	}

	async loadSettings() {
		this.settings = cleanSettings((await this.loadData()) as unknown);
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}

	openSettings() {
		// The settings API is not in the public typings, but is stable and widely used.
		const setting = (this.app as unknown as { setting?: { open(): void; openTabById(id: string): void } }).setting;
		setting?.open();
		setting?.openTabById(this.manifest.id);
	}

	/** The game the story panel follows: the active game tab, or the last one that was active. */
	private lastStory: StoryView | undefined;

	currentStory(): StoryView | undefined {
		const active = this.app.workspace.getActiveViewOfType(StoryView);
		if (active) this.lastStory = active;
		else if (this.lastStory && !this.app.workspace.getLeavesOfType(VIEW_TYPE_ZMACHINE).some((l) => l.view === this.lastStory)) {
			this.lastStory = undefined;
		}
		return this.lastStory;
	}

	/** A game's turn finished or its state changed. */
	storyChanged(view: StoryView) {
		if (this.currentStory() === view || !this.lastStory) this.updatePanels();
	}

	private updatePanels() {
		const story = this.currentStory();
		for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_PANEL)) {
			if (leaf.view instanceof StoryPanel) leaf.view.show(story);
		}
	}

	async openPanel() {
		const existing = this.app.workspace.getLeavesOfType(VIEW_TYPE_PANEL)[0];
		const leaf = existing ?? this.app.workspace.getRightLeaf(false);
		if (!leaf) return;
		if (!existing) await leaf.setViewState({ type: VIEW_TYPE_PANEL, active: true });
		await this.app.workspace.revealLeaf(leaf);
	}

	/** Makes the games folder (and any parents) so there is somewhere obvious to drop story files. */
	async createStoryFolder(quiet = false) {
		const parts = this.settings.storyFolder.split("/").filter(Boolean);
		let path = "";
		for (const part of parts) {
			path = path ? `${path}/${part}` : part;
			if (!(this.app.vault.getAbstractFileByPath(path) instanceof TFolder)) await this.app.vault.createFolder(path);
		}
		if (!quiet) new Notice(`Created “${this.settings.storyFolder}”. Put story files in it and they will show in the library.`);
	}

	/** Offers the free games list; what is already in the vault is marked, and the library refreshes after each add. */
	openFreeGames() {
		const have = (game: { file: string }) =>
			this.app.vault.getFiles().some((f) => f.name.toLowerCase() === game.file.toLowerCase());
		new FreeGamesModal(
			this.app,
			this.settings.storyFolder,
			have,
			async () => {
				await this.createStoryFolder(true);
			},
			() => {
				const library = this.app.workspace.getLeavesOfType(VIEW_TYPE_LIBRARY)[0]?.view;
				if (library instanceof LibraryView) void library.refresh();
			},
		).open();
	}

	async openLibrary() {
		const existing = this.app.workspace.getLeavesOfType(VIEW_TYPE_LIBRARY)[0];
		if (existing) {
			this.app.workspace.setActiveLeaf(existing, { focus: true });
			if (existing.view instanceof LibraryView) await existing.view.refresh();
			return;
		}
		await this.app.workspace.getLeaf("tab").setViewState({ type: VIEW_TYPE_LIBRARY, active: true });
	}

	private withActiveStory(checking: boolean, run: (view: StoryView) => void) {
		const view = this.app.workspace.getActiveViewOfType(StoryView);
		if (!view) return false;
		if (!checking) run(view);
		return true;
	}

	/**
	 * The tab already playing this story, if any. A background tab Obsidian has not loaded yet
	 * counts (it will play when shown); a tab that only says "already open" does not.
	 */
	leafPlaying(file: TFile, except?: WorkspaceLeaf): WorkspaceLeaf | undefined {
		return this.app.workspace
			.getLeavesOfType(VIEW_TYPE_ZMACHINE)
			.find(
				(leaf) =>
					leaf !== except &&
					leaf.getViewState().state?.file === file.path &&
					(!(leaf.view instanceof StoryView) || leaf.view.isPlaying),
			);
	}

	async playStory(file: TFile) {
		const open = this.leafPlaying(file);
		if (open) {
			this.app.workspace.setActiveLeaf(open, { focus: true });
			return;
		}
		const leaf = this.app.workspace.getLeaf("tab");
		await leaf.setViewState({ type: VIEW_TYPE_ZMACHINE, state: { file: file.path }, active: true });
	}
}

class JsonPicker extends FuzzySuggestModal<TFile> {
	constructor(
		plugin: ZMachinePlayerPlugin,
		private onPick: (file: TFile) => void,
	) {
		super(plugin.app);
		this.setPlaceholder("Choose a hint-book JSON file (from github.com/dfabulich/infocom-hints-html)");
		this.emptyStateText = "No .json files in this vault. Add one, then try again.";
	}

	getItems() {
		return this.app.vault.getFiles().filter((f) => f.extension.toLowerCase() === "json");
	}

	getItemText(file: TFile) {
		return file.path;
	}

	onChooseItem(file: TFile) {
		this.onPick(file);
	}
}

class StoryPicker extends FuzzySuggestModal<TFile> {
	constructor(private plugin: ZMachinePlayerPlugin) {
		super(plugin.app);
		this.setPlaceholder("Choose a story file (.z3, .z5, .z8, .zblorb…)");
	}

	getItems() {
		const files = this.app.vault.getFiles().filter((f) => STORY_EXTENSIONS.includes(f.extension.toLowerCase()));
		if (!files.length) {
			new Notice(
				"No story files found. Add .z3, .z5 or .z8 files to your vault. If you use Obsidian Sync, " +
					"turn on \"Sync all other types\" so they reach this device.",
				10000,
			);
		}
		return files;
	}

	getItemText(file: TFile) {
		return file.path;
	}

	onChooseItem(file: TFile) {
		void this.plugin.playStory(file);
	}
}
