import { FileSystemAdapter, FileView, Menu, Notice, TFile, WorkspaceLeaf } from "obsidian";
import { existsSync, writeFileSync } from "fs";
import { join } from "path";
import { AUTOSAVE_FILE, DfrotzSession, Prompt, StoryEvent, StorySession, WasmSession, findDfrotz, storyInfo } from "./session";
import { TranscriptWriter } from "./transcript";
import { RestoreModal, SaveEntry, SaveNameModal, Snapshot, listSaves, readSnapshot } from "./saves";
import { Tracker, roomFromStatus } from "./tracker";
import { GameFiles } from "./gameFiles";
import { HintQuestion, hintsForHere } from "./hints";
import { INFOCOM_CATALOG } from "./data/infocomCatalog";

/** What the story panel shows for the active game. */
export interface StoryState {
	game: string;
	running: boolean;
	status: string;
	room?: string;
	inventory?: { items: string[]; at: number };
	mapPath?: string;
	notesPath: string;
	roomNotePath?: string;
	transcriptPath?: string;
	hasHints: boolean;
	feelies: number;
}
import type ZMachinePlayerPlugin from "./main";

export const VIEW_TYPE_ZMACHINE = "z-machine-story";
export const STORY_EXTENSIONS = ["z1", "z2", "z3", "z4", "z5", "z6", "z7", "z8", "zblorb", "zlb"];

const MAX_LINES = 4000;
const SNAPSHOT_LINES = 200;
const CLOSE_SAVE_TIMEOUT = 2500;

interface ShownLine {
	cls: string;
	text: string;
}

/** Lines of a named save's screen shown above "Restored …". */
const RESTORE_CONTEXT_LINES = 40;

type PendingAction = { kind: "save"; file: string } | { kind: "restore"; entry: SaveEntry };

export class StoryView extends FileView {
	private session: StorySession | undefined;
	private transcript: TranscriptWriter | undefined;
	private saveDirectory = "";
	private statusEl!: HTMLElement;
	private upperEl!: HTMLElement;
	private engineName = "";
	private scrollEl!: HTMLElement;
	private logEl!: HTMLElement;
	private promptEl!: HTMLElement;
	private inputEl!: HTMLInputElement;
	private shown: ShownLine[] = [];
	private statusText = "";
	private realStatus = false;
	private prompt: Prompt | undefined;
	private history: string[] = [];
	private historyIndex = 0;
	private turnsSinceSave = 0;
	private autosaveWorks = true;
	private pendingResume = false;
	/** Start-up text held back while a resume might replace it. */
	private heldText: string[][] | undefined;
	private freshStart = false;
	private closing: Promise<void> | undefined;
	private pendingAction: PendingAction | undefined;
	private lastCommand = "";
	private standIn = false;
	private tracker = new Tracker();
	private gameFiles: GameFiles | undefined;
	/** Output since the last prompt, and the command that produced it. */
	private turnLines: string[] = [];
	private turnCommand = "";
	private turnIndex = 0;
	private inventory: StoryState["inventory"];

	constructor(leaf: WorkspaceLeaf, private plugin: ZMachinePlayerPlugin) {
		super(leaf);
		this.allowNoFile = false;
	}

	getViewType() {
		return VIEW_TYPE_ZMACHINE;
	}

	getDisplayText() {
		return this.file?.basename ?? "Story";
	}

	getIcon() {
		return "gamepad-2";
	}

	canAcceptExtension(extension: string) {
		return STORY_EXTENSIONS.includes(extension.toLowerCase());
	}

	async onOpen() {
		this.contentEl.empty();
		this.contentEl.addClass("zmp-view");
		this.statusEl = this.contentEl.createDiv({ cls: "zmp-status" });
		this.statusEl.hide();
		this.upperEl = this.contentEl.createDiv({ cls: "zmp-upper" });
		this.upperEl.hide();
		this.scrollEl = this.contentEl.createDiv({ cls: "zmp-scroll" });
		this.scrollEl.setAttr("role", "log");
		this.scrollEl.setAttr("aria-live", "polite");
		this.logEl = this.scrollEl.createDiv({ cls: "zmp-log" });
		const inputRow = this.contentEl.createDiv({ cls: "zmp-input-row" });
		this.promptEl = inputRow.createSpan({ cls: "zmp-prompt" });
		this.inputEl = inputRow.createEl("input", {
			cls: "zmp-input",
			attr: { type: "text", autocomplete: "off", autocapitalize: "off", spellcheck: "false", "aria-label": "Command" },
		});
		this.registerDomEvent(this.inputEl, "keydown", (e) => this.onKey(e));
		this.registerDomEvent(this.scrollEl, "mouseup", () => {
			if (!window.getSelection()?.toString()) this.inputEl.focus();
		});

		this.addAction("rotate-ccw", "Start over", () => this.restart(true));
		this.addAction("file-text", "Open transcript", () => this.openTranscript());
		this.addAction("notebook-pen", "Open game notes", () => void this.gameFiles?.openNotes());
		this.addAction("map", "Open map", () => this.openMap());
		this.addAction("history", "Restore a save…", () => this.openRestoreList());
		this.addAction("save", "Save game…", () => this.saveAs());
	}

	async onLoadFile(file: TFile) {
		await this.shutdown();
		this.closing = undefined;
		this.standIn = false;
		const other = this.plugin.leafPlaying(file, this.leaf);
		if (other) {
			this.showAlreadyOpen(other);
			return;
		}
		this.startGame(file);
	}

	/** Two tabs on one game would share its autosave and transcript, so only one plays it. */
	private showAlreadyOpen(other: WorkspaceLeaf) {
		this.resetScreen();
		this.standIn = true;
		this.inputEl.disabled = true;
		this.addLine("zmp-notice", "This game is already open in another tab.");
		const button = this.logEl.createEl("button", { text: "Go to that tab", cls: "zmp-button mod-cta" });
		button.onclick = () => {
			this.app.workspace.setActiveLeaf(other, { focus: true });
			this.leaf.detach();
		};
	}

	async onUnloadFile(_file: TFile) {
		await this.shutdown();
	}

	async onClose() {
		await this.shutdown();
	}

	onPaneMenu(menu: Menu, source: string) {
		super.onPaneMenu(menu, source);
		menu.addItem((item) => item.setTitle(`Interpreter: ${this.engineName}`).setIcon("cpu").setDisabled(true));
		menu.addItem((item) => item.setTitle("Start over").setIcon("rotate-ccw").onClick(() => this.restart(true)));
		menu.addItem((item) => item.setTitle("Save game…").setIcon("save").onClick(() => this.saveAs()));
		menu.addItem((item) => item.setTitle("Restore a save…").setIcon("history").onClick(() => this.openRestoreList()));
		menu.addItem((item) => item.setTitle("Open transcript").setIcon("file-text").onClick(() => this.openTranscript()));
		menu.addItem((item) => item.setTitle("Open map").setIcon("map").onClick(() => this.openMap()));
		menu.addItem((item) => item.setTitle("Open game notes").setIcon("notebook-pen").onClick(() => void this.gameFiles?.openNotes()));
		menu.addItem((item) => item.setTitle("Hints").setIcon("lightbulb").onClick(() => this.openHints()));
		menu.addItem((item) => item.setTitle("Feelies").setIcon("package-open").onClick(() => this.openFeelies()));
	}

	openMap() {
		if (!this.plugin.settings.autoMap) {
			new Notice("Maps are turned off in the Z-Machine Player settings.");
			return;
		}
		void this.gameFiles?.openMap();
	}

	openNotes() {
		void this.gameFiles?.openNotes();
	}

	/** False while the tab only says "already open in another tab". */
	get isPlaying() {
		return Boolean(this.session) || !this.standIn;
	}

	/** For the story panel. */
	storyState(): StoryState | undefined {
		if (!this.file || !this.gameFiles) return undefined;
		const room = this.tracker.room;
		return {
			game: this.file.basename,
			running: Boolean(this.session?.running),
			status: this.statusText,
			room,
			inventory: this.inventory,
			mapPath: this.plugin.settings.autoMap ? this.gameFiles.mapPath : undefined,
			notesPath: this.gameFiles.notesPath,
			roomNotePath: room && this.plugin.settings.roomNotes ? this.gameFiles.roomNotePath(room) : undefined,
			transcriptPath: this.transcript?.path,
			hasHints: this.gameFiles.hasHints(),
			feelies: this.gameFiles.feelies().length,
		};
	}

	/** Hint questions about the current room or what the player carries ([] without a hints note). */
	async hintsHere(): Promise<HintQuestion[]> {
		const questions = (await this.gameFiles?.readHints()) ?? [];
		return hintsForHere(questions, this.tracker.raw, this.inventory?.items ?? []);
	}

	openHints() {
		void this.gameFiles?.openHints().then(() => this.plugin.storyChanged(this));
	}

	downloadHints() {
		void this.gameFiles?.downloadHints().then(() => this.plugin.storyChanged(this));
	}

	importHints(file: TFile) {
		void this.gameFiles?.importHints(file).then(() => this.plugin.storyChanged(this));
	}

	openFeelies() {
		void this.gameFiles?.openFeelies().then(() => this.plugin.storyChanged(this));
	}

	// ---- Game lifecycle -------------------------------------------------------------------

	private startGame(file: TFile) {
		const settings = this.plugin.settings;
		const adapter = this.app.vault.adapter;
		this.resetScreen();
		if (!(adapter instanceof FileSystemAdapter)) {
			this.addLine("zmp-error", "This plugin needs a desktop vault (a folder on disk).");
			return;
		}
		const story = adapter.getFullPath(file.path);
		const info = storyInfo(story);
		this.saveDirectory = join(adapter.getBasePath(), settings.savesFolder, info.catalogId || "story");
		// Events from a session that has since been stopped or replaced are ignored.
		const events = {
			onEvent: (e: StoryEvent) => this.session === session && this.onEvent(e),
			onExit: (code: number | null, error?: string) => this.session === session && this.onExit(code, error),
		};
		const session: StorySession =
			settings.engine === "dfrotz"
				? new DfrotzSession({
						dfrotz: findDfrotz(settings.dfrotzPath),
						story,
						saveDirectory: this.saveDirectory,
						warnings: settings.showWarnings,
						...events,
					})
				: new WasmSession({ story, saveDirectory: this.saveDirectory, ...events });
		this.session = session;
		this.engineName = settings.engine === "dfrotz" ? "dfrotz" : "built-in (Bocfel)";
		this.statusEl.title = `Interpreter: ${this.engineName}`;
		this.addLine("zmp-notice", `Interpreter: ${this.engineName}`);
		this.transcript = settings.transcripts
			? new TranscriptWriter(this.app, settings.transcriptFolder, file.basename, settings.transcriptMode)
			: undefined;
		if (this.transcript?.fellBack) {
			this.addLine("zmp-notice", "The Daily notes core plugin is off, so the transcript goes to one note per game.");
		}
		this.gameFiles = new GameFiles(this.app, {
			root: settings.gameFolder,
			game: file.basename,
			map: settings.autoMap,
			roomNotes: settings.roomNotes,
			gameId: info.gameId,
			catalog: INFOCOM_CATALOG[info.gameId],
		});

		if (info.fullScreen) {
			this.addLine(
				"zmp-notice",
				info.version === 6
					? "This is a Version 6 game with graphics; only its text will appear here."
					: "This game uses real-time input or full-screen menus, which work only partly in this view.",
			);
		}

		const autosavePath = join(this.saveDirectory, AUTOSAVE_FILE);
		this.pendingResume = settings.autoResume && !this.freshStart && existsSync(autosavePath);
		this.freshStart = false;
		this.heldText = this.pendingResume ? [] : undefined;
		if (this.pendingResume) this.showSnapshot();

		try {
			this.session.start();
		} catch (error) {
			this.addLine("zmp-error", `Could not start the story: ${(error as Error).message}`);
		}
		this.inputEl.focus();
	}

	private resetScreen() {
		this.logEl.empty();
		this.shown = [];
		this.statusText = "";
		this.realStatus = false;
		this.statusEl.empty();
		this.statusEl.hide();
		this.upperEl.empty();
		this.upperEl.hide();
		this.prompt = undefined;
		this.promptEl.setText("");
		this.turnsSinceSave = 0;
		this.autosaveWorks = true;
		this.heldText = undefined;
		this.pendingResume = false;
		this.pendingAction = undefined;
		this.lastCommand = "";
		this.tracker = new Tracker();
		this.turnLines = [];
		this.turnCommand = "";
		this.turnIndex = 0;
		this.inventory = undefined;
		this.plugin.storyChanged(this);
	}

	private async restart(fresh: boolean) {
		const file = this.file;
		if (!file) return;
		await this.shutdown({ save: !fresh });
		this.closing = undefined;
		this.freshStart = fresh;
		this.startGame(file);
		if (fresh && this.plugin.settings.autosave !== "off") {
			this.addLine("zmp-notice", "New game. The previous autosave will be replaced after your first move.");
		}
	}

	/** Save if needed, then stop dfrotz. Safe to call more than once. */
	private shutdown({ save = true } = {}) {
		if (this.closing) return this.closing;
		const session = this.session;
		this.closing = (async () => {
			this.transcript?.flush();
			if (!session) return;
			await session.settled();
			await this.gameFiles?.settled();
			const mode = this.plugin.settings.autosave;
			if (save && mode !== "off" && this.turnsSinceSave > 0 && session.atCommandPrompt) {
				await Promise.race([this.autosave(), sleep(CLOSE_SAVE_TIMEOUT)]);
			}
			session.stop();
			this.session = undefined;
		})();
		return this.closing;
	}

	// ---- Autosave and resume --------------------------------------------------------------

	private async autosave(): Promise<boolean> {
		const session = this.session;
		if (!session?.atCommandPrompt) return false;
		const result = await session.quietSave();
		if (this.session !== session) return result.ok;
		if (result.ok) {
			this.turnsSinceSave = 0;
			this.writeSnapshot();
			return true;
		}
		if (this.autosaveWorks) {
			this.autosaveWorks = false;
			this.addLine("zmp-notice", "Autosave isn't working for this game, so it is off until you reopen it. SAVE still works.");
		}
		return false;
	}

	private writeSnapshot(file = AUTOSAVE_FILE) {
		const snapshot: Snapshot = {
			savedAt: new Date().toISOString(),
			status: this.statusText,
			lines: this.shown.filter((l) => !/zmp-(notice|error|resumed)/.test(l.cls)).slice(-SNAPSHOT_LINES),
		};
		try {
			writeFileSync(join(this.saveDirectory, `${file}.json`), JSON.stringify(snapshot));
		} catch (error) {
			console.error("Z-Machine Player: could not write autosave snapshot", error);
		}
	}

	/** Show the end of the last session's screen while the save is restored. */
	private showSnapshot() {
		const snapshot = readSnapshot(this.saveDirectory, AUTOSAVE_FILE);
		if (!snapshot) {
			this.addLine("zmp-resumed", "Resuming from autosave…");
			return;
		}
		for (const line of snapshot.lines) this.addLine(`${line.cls} zmp-earlier`, line.text);
		if (snapshot.status) this.showStatus(snapshot.status, false);
		this.tracker.room = roomFromStatus(snapshot.status);
		this.turnIndex = 1;
		this.addLine("zmp-resumed", `Resumed from autosave · ${window.moment(snapshot.savedAt).calendar()}`);
	}

	// ---- Named saves ----------------------------------------------------------------------

	saveAs() {
		if (!this.session?.running) {
			new Notice("Start the game first.");
			return;
		}
		const where = this.statusText.trim().split(/\s{2,}/)[0] || this.file?.basename || "Save";
		const suggested = `${where} ${window.moment().format("YYYY-MM-DD HH.mm")}`;
		new SaveNameModal(this.app, suggested, (file) => this.request({ kind: "save", file })).open();
	}

	openRestoreList() {
		if (!this.session?.running) {
			new Notice("Start the game first.");
			return;
		}
		new RestoreModal(this.app, listSaves(this.saveDirectory), (entry) =>
			this.request({ kind: "restore", entry }),
		).open();
	}

	/** Run a save or restore now, or at the next prompt that takes it (after a game's own question). */
	private request(action: PendingAction) {
		const session = this.session;
		const ready = action.kind === "save" ? session?.atCommandPrompt : session?.canRestore;
		if (ready) {
			void this.runAction(action);
		} else {
			this.pendingAction = action;
			this.addLine("zmp-notice", `The game is busy; it will ${action.kind} at the next prompt.`);
		}
	}

	private async runAction(action: PendingAction) {
		const session = this.session;
		if (!session) return;
		this.pendingAction = undefined;
		if (action.kind === "save") {
			const result = await session.quietSave(action.file);
			if (this.session !== session) return;
			if (result.ok) {
				this.writeSnapshot(action.file);
				this.addLine("zmp-notice", `Saved “${action.file.replace(/\.qzl$/, "")}”.`);
			} else {
				this.addLine("zmp-notice", "The game did not save. Try typing SAVE.");
			}
			return;
		}
		const { entry } = action;
		// The restored position should become the autosave at the prompt that follows.
		this.turnsSinceSave++;
		const result = await session.quietRestore(entry.file);
		if (this.session !== session) return;
		if (!result.ok) {
			this.addLine("zmp-notice", `“${entry.name}” could not be restored.`);
			return;
		}
		const lines = entry.snapshot?.lines.slice(-RESTORE_CONTEXT_LINES) ?? [];
		for (const line of lines) this.addLine(`${line.cls} zmp-earlier`, line.text);
		if (entry.snapshot?.status) this.showStatus(entry.snapshot.status, false);
		this.tracker.room = entry.snapshot ? roomFromStatus(entry.snapshot.status) : undefined;
		this.plugin.storyChanged(this);
		this.addLine("zmp-resumed", `Restored “${entry.name}” · ${window.moment(entry.mtime).calendar()}`);
		this.transcript?.command(`(restored ${entry.name})`);
	}

	private async resume() {
		this.pendingResume = false;
		const session = this.session;
		if (!session) return;
		const held = this.heldText;
		this.heldText = undefined;
		const result = await session.quietRestore();
		if (this.session !== session) return;
		if (!result.ok) {
			this.addLine("zmp-notice", "The autosave could not be restored, so this is a new game.");
			this.tracker = new Tracker();
			this.turnIndex = 0;
			for (const lines of held ?? []) this.showText(lines);
		}
	}

	private releaseHeldText() {
		const held = this.heldText ?? [];
		this.heldText = undefined;
		for (const lines of held) this.showText(lines);
	}

	private showText(lines: string[]) {
		for (const line of lines) this.addLine(line ? "" : "zmp-blank", line);
		this.transcript?.text(lines);
		this.turnLines.push(...lines);
	}

	/** At each prompt: work out where the player is, and update the map, notes and transcript. */
	private finishTurn() {
		const command = this.turnCommand;
		const lines = this.turnLines;
		this.turnCommand = "";
		this.turnLines = [];
		if (!command && !lines.some((l) => l.trim())) return;
		// Text after a "press any key" pause belongs to no command; only the opening text is read without one.
		if (!command && this.turnIndex > 0) return;
		this.turnIndex++;
		const result = this.tracker.turn(command, lines, this.realStatus ? this.statusText : undefined);
		const files = this.gameFiles;
		if (result.inventory) this.inventory = { items: result.inventory, at: Date.now() };
		if (result.room && files) {
			// The move first, so a new room's card is placed in the direction travelled.
			if (result.move) void files.recordMove(result.move, result.description);
			void files.seeRoom(result.room, result.description);
			if ((result.move || !command) && this.plugin.settings.roomHeadings) this.transcript?.room(files.roomLink(result.room), result.room);
		}
		if (!this.realStatus && result.room) this.showStatus(result.room, false);
		this.plugin.storyChanged(this);
	}

	// ---- Events from dfrotz ---------------------------------------------------------------

	private onEvent(event: StoryEvent) {
		switch (event.t) {
			case "status":
				if (event.text.trim()) this.showStatus(event.text, true);
				break;
			case "upper":
				this.showUpper(event.lines);
				break;
			case "text":
				// While resuming, the game's start-up text would repeat what the snapshot shows.
				if (this.heldText) this.heldText.push(event.lines);
				else this.showText(event.lines);
				break;
			case "prompt":
				this.setPrompt(event);
				this.finishTurn();
				this.transcript?.flush();
				if (this.pendingResume && this.session?.canRestore) {
					void this.resume();
				} else if (
					this.pendingAction &&
					(this.pendingAction.kind === "save" ? this.session?.atCommandPrompt : this.session?.canRestore)
				) {
					void this.runAction(this.pendingAction);
				} else if (this.heldText) {
					// The game asks something before its first ">" (a licence, "press any key"):
					// show it, and resume at the first prompt that takes RESTORE.
					this.releaseHeldText();
				} else if (
					this.plugin.settings.autosave === "turn" &&
					this.autosaveWorks &&
					this.turnsSinceSave > 0 &&
					this.session?.atCommandPrompt
				) {
					void this.autosave();
				}
				break;
			case "echo":
				this.addLine("zmp-command", `${this.prompt?.text ?? ">"}${event.text}`);
				if (event.text) this.transcript?.command(event.text);
				this.turnCommand = event.text;
				this.turnsSinceSave++;
				break;
		}
	}

	private onExit(code: number | null, error?: string) {
		this.transcript?.flush();
		this.setPrompt(undefined);
		if (this.closing) return;
		if (error) {
			this.addLine("zmp-error", error);
			const button = this.logEl.createEl("button", { text: "Open settings", cls: "zmp-button" });
			button.onclick = () => this.plugin.openSettings();
		} else {
			this.addLine("zmp-notice", code === 0 ? "The story has ended." : `The interpreter stopped (exit code ${code}).`);
			const button = this.logEl.createEl("button", { text: "Play again", cls: "zmp-button" });
			button.onclick = () => this.restart(true);
		}
		this.scrollToEnd();
	}

	// ---- Input ----------------------------------------------------------------------------

	private onKey(e: KeyboardEvent) {
		const session = this.session;
		if (!session?.running) return;
		if (this.prompt?.kind === "key") {
			if (e.key === "Enter") session.send("\n");
			else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) session.send(e.key);
			else return;
			e.preventDefault();
			this.inputEl.value = "";
			return;
		}
		if (e.key === "Enter") {
			e.preventDefault();
			const command = this.inputEl.value;
			this.inputEl.value = "";
			if (command.trim() && this.history[this.history.length - 1] !== command) this.history.push(command);
			this.historyIndex = this.history.length;
			session.send(this.protectAutosave(command));
			this.lastCommand = command.trim().toLowerCase();
		} else if (e.key === "ArrowUp" && this.history.length) {
			e.preventDefault();
			this.historyIndex = Math.max(0, this.historyIndex - 1);
			this.inputEl.value = this.history[this.historyIndex] ?? "";
		} else if (e.key === "ArrowDown" && this.history.length) {
			e.preventDefault();
			this.historyIndex = Math.min(this.history.length, this.historyIndex + 1);
			this.inputEl.value = this.history[this.historyIndex] ?? "";
		}
	}

	/**
	 * After an autosave, the game offers "autosave.qzl" as the default the next time the player
	 * types SAVE. A bare Enter there would overwrite the autosave, so use the game's own name.
	 */
	private protectAutosave(command: string) {
		const p = this.prompt?.text ?? "";
		const typedSave = this.lastCommand === this.session?.info.verbs.save;
		if (!command.trim() && typedSave && /file ?name/i.test(p) && p.includes(`[${AUTOSAVE_FILE}]`)) {
			return `${this.session?.info.catalogId || "story"}.qzl`;
		}
		return command;
	}

	private setPrompt(prompt: Prompt | undefined) {
		this.prompt = prompt;
		this.promptEl.setText(prompt?.kind === "line" ? prompt.text : "");
		if (prompt?.kind === "key") {
			if (prompt.text.trim()) this.addLine("", prompt.text);
			this.inputEl.placeholder = "Press any key";
		} else {
			this.inputEl.placeholder = "";
		}
		this.inputEl.disabled = !prompt;
		if (prompt && activeDocument.activeElement?.closest(".zmp-view") === this.contentEl) this.inputEl.focus();
		this.scrollToEnd();
	}

	// ---- Display --------------------------------------------------------------------------

	private addLine(cls: string, text: string) {
		const el = this.logEl.createDiv({ cls: `zmp-line ${cls}`.trim(), text });
		el.dataset.kind = cls;
		this.shown.push({ cls, text });
		while (this.shown.length > MAX_LINES) {
			this.shown.shift();
			this.logEl.querySelector(".zmp-line")?.remove();
		}
		this.scrollToEnd();
	}

	private scrollToEnd() {
		window.requestAnimationFrame(() => (this.scrollEl.scrollTop = this.scrollEl.scrollHeight));
	}

	/**
	 * Older dfrotz builds (2.54, as packaged by Debian and Ubuntu) leave the V1–3 status line blank,
	 * so until a real one arrives the bar shows the room the tracker found in the text.
	 */
	private showStatus(text: string, real: boolean) {
		if (real) this.realStatus = true;
		this.statusText = text;
		this.statusEl.empty();
		for (const part of text.trim().split(/\s{2,}/).filter(Boolean)) this.statusEl.createSpan({ text: part });
		this.statusEl.toggle(Boolean(text.trim()));
	}

	/** The game's own upper window (a menu, a boxed quote): shown as fixed-width rows above the story. */
	private showUpper(lines: string[]) {
		this.upperEl.empty();
		// Games place text by column on a 255-wide screen; drop the indent every row shares.
		const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.length - l.trimStart().length));
		const shown = lines.map((l) => l.slice(Number.isFinite(indent) ? indent : 0));
		if (lines.length) this.upperEl.createEl("pre", { text: shown.join("\n") });
		this.upperEl.toggle(lines.length > 0);
	}

	async openTranscript() {
		const path = this.transcript?.path;
		if (!path) {
			new Notice("Transcripts are turned off in the Z-Machine Player settings.");
			return;
		}
		const file = this.app.vault.getAbstractFileByPath(path);
		if (file instanceof TFile) await this.app.workspace.getLeaf("split").openFile(file);
		else new Notice("No transcript yet. Play a turn first.");
	}
}

const sleep = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));
