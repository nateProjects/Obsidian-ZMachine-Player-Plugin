import { App, PluginSettingTab, Setting, SettingDefinitionItem, normalizePath } from "obsidian";
import { execFile } from "child_process";
import { EngineId, findDfrotz } from "./session";
import type ZMachinePlayerPlugin from "./main";
import type { TranscriptMode } from "./transcript";

export interface ZMachineSettings {
	engine: EngineId;
	dfrotzPath: string;
	savesFolder: string;
	transcripts: boolean;
	transcriptFolder: string;
	showWarnings: boolean;
	autosave: "turn" | "close" | "off";
	autoResume: boolean;
	gameFolder: string;
	storyFolder: string;
	autoMap: boolean;
	roomNotes: boolean;
	transcriptMode: TranscriptMode;
	roomHeadings: boolean;
}

export const DEFAULT_SETTINGS: ZMachineSettings = {
	engine: "wasm",
	dfrotzPath: "",
	savesFolder: "Interactive Fiction/Saves",
	transcripts: true,
	transcriptFolder: "Interactive Fiction/Transcripts",
	showWarnings: false,
	autosave: "turn",
	autoResume: true,
	gameFolder: "Interactive Fiction",
	storyFolder: "Interactive Fiction/Games",
	autoMap: true,
	roomNotes: false,
	transcriptMode: "game",
	roomHeadings: true,
};

/** Settings as stored may come from an older version or a hand-edited data.json. */
export function cleanSettings(stored: unknown): ZMachineSettings {
	const s: ZMachineSettings = { ...DEFAULT_SETTINGS, ...(typeof stored === "object" && stored ? stored : {}) };
	s.savesFolder = normalizePath(s.savesFolder?.trim() || DEFAULT_SETTINGS.savesFolder);
	s.transcriptFolder = normalizePath(s.transcriptFolder?.trim() || DEFAULT_SETTINGS.transcriptFolder);
	if (!["wasm", "dfrotz"].includes(s.engine)) s.engine = DEFAULT_SETTINGS.engine;
	if (!["turn", "close", "off"].includes(s.autosave)) s.autosave = DEFAULT_SETTINGS.autosave;
	if (!["game", "session", "daily"].includes(s.transcriptMode)) s.transcriptMode = DEFAULT_SETTINGS.transcriptMode;
	s.gameFolder = normalizePath(s.gameFolder?.trim() || DEFAULT_SETTINGS.gameFolder);
	s.storyFolder = normalizePath(s.storyFolder?.trim() || DEFAULT_SETTINGS.storyFolder);
	s.dfrotzPath = (s.dfrotzPath ?? "").trim();
	return s;
}

const TEXT = {
	engine:
		"Built-in runs Bocfel (WebAssembly) inside Obsidian, so nothing else needs installing, and it handles " +
		"timed input and the upper window better. dfrotz runs your own Frotz install as a separate program. " +
		"Saves are the same Quetzal files either way.",
	dfrotz:
		"Only used with the dfrotz engine: the dumb (line-based) build of Frotz. Leave empty to look in the usual places " +
		"(Homebrew, /usr/local/bin, /usr/games). Install it with “brew install frotz” or “apt install frotz”.",
	warnings: "Frotz warns about harmless bugs in some original Infocom files. Off hides them.",
	saves: "Vault folder for save files. Each game gets its own subfolder of Quetzal (.qzl) saves.",
	autosave:
		"Keep an autosave.qzl in each game's save folder, so a window closed by accident, an update or a restart " +
		"loses nothing. “Every turn” is safest: quitting Obsidian does not wait for a save on close.",
	autoResume: "When a game opens and has an autosave, continue from it. “Start over” in the tab begins a fresh game.",
	transcripts: "Write each turn to a Markdown note, with your commands in bold.",
	transcriptMode:
		"One note per game (a heading per session), a new note each session, or today's daily note (needs the Daily notes core plugin).",
	roomHeadings: "Start a heading whenever you enter a room (linked to its room note if room notes are on).",
	storyFolder:
		"Where to keep story files (.z3, .z5, .zblorb…). The library finds story files anywhere in the vault; " +
		"this folder is where “Create games folder” makes a home for them.",
	gameFolder: "Each game gets a folder here for its map, notes and room notes.",
	autoMap: "Draw a Canvas map as you play: a card per room, an arrow per passage, labelled with the direction or command. Cards you move or add stay put.",
	roomNotes: "Make a note for each room you visit, with its description; map cards show the note.",
	syncTypes:
		"Story files (.z3, .z5, .z8…) and saves (.qzl) are not Markdown. Obsidian Sync copies them only if " +
		"“Sync all other types” is on under Sync → Selective sync, on each device. iCloud, Dropbox, " +
		"OneDrive, Syncthing and Git copy them like any other file.",
	syncOneDevice:
		"Play a game on one device at a time: each device's autosave replaces the other's. Phones and tablets " +
		"can sync saves and transcripts but cannot play, because the plugin needs dfrotz.",
};

const ENGINE_OPTIONS = { wasm: "Built-in (Bocfel)", dfrotz: "dfrotz (your own install)" };
const AUTOSAVE_OPTIONS = { turn: "Every turn", close: "When the tab closes", off: "Off" };
const TRANSCRIPT_OPTIONS = { game: "One note per game", session: "One note per session", daily: "Daily note" };

function testDfrotz(configured: string, report: (text: string) => void) {
	const path = findDfrotz(configured);
	report(`Checking ${path}…`);
	execFile(path, ["-v"], { timeout: 5000 }, (error, stdout) => {
		const firstLine = stdout.split("\n")[0]?.trim();
		if (firstLine && /frotz/i.test(firstLine)) report(`Found: ${firstLine}`);
		else report(`Not working: ${error?.message ?? "unexpected output"}`);
	});
}

export class ZMachineSettingTab extends PluginSettingTab {
	constructor(
		app: App,
		private plugin: ZMachinePlayerPlugin,
	) {
		super(app, plugin);
	}

	/** Obsidian 1.13 and later: declared settings appear in the settings search. */
	getSettingDefinitions(): SettingDefinitionItem[] {
		const settings = this.plugin.settings;
		return [
			{
				type: "group",
				heading: "Interpreter",
				items: [
					{
						name: "Engine",
						desc: TEXT.engine,
						aliases: ["interpreter", "bocfel", "wasm", "frotz"],
						control: { type: "dropdown", key: "engine", options: ENGINE_OPTIONS },
					},
					{
						name: "dfrotz path",
						desc: TEXT.dfrotz,
						aliases: ["frotz", "interpreter"],
						render: (setting: Setting) => this.dfrotzControls(setting),
					},
					{ name: "Show interpreter warnings", desc: TEXT.warnings, control: { type: "toggle", key: "showWarnings" } },
				],
			},
			{
				type: "group",
				heading: "Saves",
				items: [
					{
						name: "Saves folder",
						desc: TEXT.saves,
						control: {
							type: "folder",
							key: "savesFolder",
							placeholder: DEFAULT_SETTINGS.savesFolder,
							validate: (v: string) => (v.trim() ? undefined : "Choose a folder."),
						},
					},
					{
						name: "Autosave",
						desc: TEXT.autosave,
						control: { type: "dropdown", key: "autosave", options: AUTOSAVE_OPTIONS },
					},
					{ name: "Resume from autosave", desc: TEXT.autoResume, control: { type: "toggle", key: "autoResume" } },
				],
			},
			{
				type: "group",
				heading: "Library",
				items: [
					{
						name: "Games folder",
						desc: TEXT.storyFolder,
						aliases: ["story files", "library"],
						control: {
							type: "folder",
							key: "storyFolder",
							placeholder: DEFAULT_SETTINGS.storyFolder,
							validate: (v: string) => (v.trim() ? undefined : "Choose a folder."),
						},
					},
				],
			},
			{
				type: "group",
				heading: "Maps and notes",
				items: [
					{
						name: "Game folder",
						desc: TEXT.gameFolder,
						control: {
							type: "folder",
							key: "gameFolder",
							placeholder: DEFAULT_SETTINGS.gameFolder,
							validate: (v: string) => (v.trim() ? undefined : "Choose a folder."),
						},
					},
					{ name: "Draw a map", desc: TEXT.autoMap, aliases: ["canvas", "map"], control: { type: "toggle", key: "autoMap" } },
					{ name: "Room notes", desc: TEXT.roomNotes, control: { type: "toggle", key: "roomNotes" } },
				],
			},
			{
				type: "group",
				heading: "Transcripts",
				items: [
					{ name: "Write transcripts", desc: TEXT.transcripts, control: { type: "toggle", key: "transcripts" } },
					{
						name: "Transcript notes",
						desc: TEXT.transcriptMode,
						visible: () => settings.transcripts,
						control: { type: "dropdown", key: "transcriptMode", options: TRANSCRIPT_OPTIONS },
					},
					{
						name: "Room headings",
						desc: TEXT.roomHeadings,
						visible: () => settings.transcripts,
						control: { type: "toggle", key: "roomHeadings" },
					},
					{
						name: "Transcripts folder",
						visible: () => settings.transcripts && settings.transcriptMode !== "daily",
						control: {
							type: "folder",
							key: "transcriptFolder",
							placeholder: DEFAULT_SETTINGS.transcriptFolder,
							validate: (v: string) => (v.trim() ? undefined : "Choose a folder."),
						},
					},
				],
			},
			{
				type: "group",
				heading: "Syncing between devices",
				items: [
					{ name: "Story files and saves", desc: TEXT.syncTypes, aliases: ["obsidian sync"] },
					{ name: "One device at a time", desc: TEXT.syncOneDevice },
				],
			},
		];
	}

	async setControlValue(key: string, value: unknown) {
		const settings = this.plugin.settings as unknown as Record<string, unknown>;
		settings[key] = value;
		this.plugin.settings = cleanSettings(settings);
		await this.plugin.saveSettings();
		if (key === "transcripts" || key === "transcriptMode") this.refreshDomState();
	}

	private dfrotzControls(setting: Setting) {
		const status = setting.descEl.createDiv({ cls: "zmp-setting-status" });
		setting
			.addText((text) =>
				text
					.setPlaceholder(findDfrotz(""))
					.setValue(this.plugin.settings.dfrotzPath)
					.onChange(async (value) => {
						this.plugin.settings.dfrotzPath = value.trim();
						await this.plugin.saveSettings();
					}),
			)
			.addButton((button) =>
				button.setButtonText("Test").onClick(() => testDfrotz(this.plugin.settings.dfrotzPath, (t) => status.setText(t))),
			);
	}

	/** Obsidian before 1.13, which does not read getSettingDefinitions(). */
	display(): void {
		const { containerEl } = this;
		containerEl.empty();
		const settings = this.plugin.settings;
		const save = () => this.plugin.saveSettings();

		new Setting(containerEl)
			.setName("Engine")
			.setDesc(TEXT.engine)
			.addDropdown((dropdown) =>
				dropdown
					.addOptions(ENGINE_OPTIONS)
					.setValue(settings.engine)
					.onChange(async (value) => {
						settings.engine = value as EngineId;
						await save();
					}),
			);
		this.dfrotzControls(new Setting(containerEl).setName("dfrotz path").setDesc(TEXT.dfrotz));

		new Setting(containerEl)
			.setName("Show interpreter warnings")
			.setDesc(TEXT.warnings)
			.addToggle((toggle) =>
				toggle.setValue(settings.showWarnings).onChange(async (value) => {
					settings.showWarnings = value;
					await save();
				}),
			);

		new Setting(containerEl).setName("Saves").setHeading();
		new Setting(containerEl)
			.setName("Saves folder")
			.setDesc(TEXT.saves)
			.addText((text) =>
				text.setValue(settings.savesFolder).onChange(async (value) => {
					settings.savesFolder = normalizePath(value.trim() || DEFAULT_SETTINGS.savesFolder);
					await save();
				}),
			);
		new Setting(containerEl)
			.setName("Autosave")
			.setDesc(TEXT.autosave)
			.addDropdown((dropdown) =>
				dropdown
					.addOptions(AUTOSAVE_OPTIONS)
					.setValue(settings.autosave)
					.onChange(async (value) => {
						settings.autosave = value as ZMachineSettings["autosave"];
						await save();
					}),
			);
		new Setting(containerEl)
			.setName("Resume from autosave")
			.setDesc(TEXT.autoResume)
			.addToggle((toggle) =>
				toggle.setValue(settings.autoResume).onChange(async (value) => {
					settings.autoResume = value;
					await save();
				}),
			);

		new Setting(containerEl).setName("Library").setHeading();
		new Setting(containerEl)
			.setName("Games folder")
			.setDesc(TEXT.storyFolder)
			.addText((text) =>
				text.setValue(settings.storyFolder).onChange(async (value) => {
					settings.storyFolder = normalizePath(value.trim() || DEFAULT_SETTINGS.storyFolder);
					await save();
				}),
			);

		new Setting(containerEl).setName("Maps and notes").setHeading();
		new Setting(containerEl)
			.setName("Game folder")
			.setDesc(TEXT.gameFolder)
			.addText((text) =>
				text.setValue(settings.gameFolder).onChange(async (value) => {
					settings.gameFolder = normalizePath(value.trim() || DEFAULT_SETTINGS.gameFolder);
					await save();
				}),
			);
		new Setting(containerEl)
			.setName("Draw a map")
			.setDesc(TEXT.autoMap)
			.addToggle((toggle) =>
				toggle.setValue(settings.autoMap).onChange(async (value) => {
					settings.autoMap = value;
					await save();
				}),
			);
		new Setting(containerEl)
			.setName("Room notes")
			.setDesc(TEXT.roomNotes)
			.addToggle((toggle) =>
				toggle.setValue(settings.roomNotes).onChange(async (value) => {
					settings.roomNotes = value;
					await save();
				}),
			);

		new Setting(containerEl).setName("Transcripts").setHeading();
		new Setting(containerEl)
			.setName("Write transcripts")
			.setDesc(TEXT.transcripts)
			.addToggle((toggle) =>
				toggle.setValue(settings.transcripts).onChange(async (value) => {
					settings.transcripts = value;
					await save();
				}),
			);
		new Setting(containerEl)
			.setName("Transcript notes")
			.setDesc(TEXT.transcriptMode)
			.addDropdown((dropdown) =>
				dropdown
					.addOptions(TRANSCRIPT_OPTIONS)
					.setValue(settings.transcriptMode)
					.onChange(async (value) => {
						settings.transcriptMode = value as TranscriptMode;
						await save();
					}),
			);
		new Setting(containerEl)
			.setName("Room headings")
			.setDesc(TEXT.roomHeadings)
			.addToggle((toggle) =>
				toggle.setValue(settings.roomHeadings).onChange(async (value) => {
					settings.roomHeadings = value;
					await save();
				}),
			);
		new Setting(containerEl).setName("Transcripts folder").addText((text) =>
			text.setValue(settings.transcriptFolder).onChange(async (value) => {
				settings.transcriptFolder = normalizePath(value.trim() || DEFAULT_SETTINGS.transcriptFolder);
				await save();
			}),
		);

		new Setting(containerEl).setName("Syncing between devices").setHeading();
		new Setting(containerEl).setName("Story files and saves").setDesc(TEXT.syncTypes);
		new Setting(containerEl).setName("One device at a time").setDesc(TEXT.syncOneDevice);
	}
}
