// A running dfrotz process and its parsed output. No Obsidian imports, so it can be tested in Node.

import { spawn, ChildProcessWithoutNullStreams } from "child_process";
import { existsSync, mkdirSync, readFileSync } from "fs";
import { basename, extname, join } from "path";
import { StoryMetadata, readStoryMetadata } from "./blorb";
import { GameIdentity, fileGameId, identifyStory } from "./identity";
import {
	createStoryParser,
	needsFullScreen,
	restoresAtFirstPrompt,
	restrictedPath,
	storyArguments,
	storyInput,
	StoryEvent,
	StoryParser,
	verbsFor,
} from "./storyParser";

export * from "./storyParser";
export * from "./tracker";
export * from "./mapLayout";
export * from "./blorb";
export * from "./identity";
export * from "./hints";

export interface StoryInfo {
	/** Lower-case id from the file name ("Border Zone.z5" -> "borderzone"): names the save folder. */
	catalogId: string;
	/** Which game this is: found by release and serial when the catalogue knows it, else catalogId. */
	gameId: string;
	identifiedBy: GameIdentity["by"];
	/** Z-machine version from the story header (Blorb included), or 0 if unreadable. */
	version: number;
	release?: number;
	serial?: string;
	fullScreen: boolean;
	verbs: { save: string; restore: string };
	/** The game takes RESTORE at its first prompt, before any ">" (Bureaucracy, Border Zone, Zork Zero). */
	restoresAtFirstPrompt: boolean;
}

export function storyInfo(storyPath: string): StoryInfo {
	const base = basename(storyPath, extname(storyPath));
	const catalogId = fileGameId(base);
	let meta: StoryMetadata = { format: "unknown", version: 0 };
	try {
		// Blorb files carry the Z-code in a chunk; readStoryMetadata finds its header either way.
		meta = readStoryMetadata(new Uint8Array(readFileSync(storyPath)));
	} catch {
		// The session reports the real error when dfrotz fails to open it.
	}
	const identity = identifyStory(meta, base);
	return {
		catalogId,
		gameId: identity.id,
		identifiedBy: identity.by,
		version: meta.version,
		release: meta.release,
		serial: meta.serial,
		fullScreen: needsFullScreen(identity.id, meta.version),
		verbs: verbsFor(identity.id),
		restoresAtFirstPrompt: restoresAtFirstPrompt(identity.id),
	};
}

/** Common install locations, since Obsidian launched from a dock may not inherit the shell PATH. */
export function dfrotzCandidates(platform: string = process.platform): string[] {
	if (platform === "win32") return ["dfrotz.exe", "C:\\Program Files\\Frotz\\dfrotz.exe"];
	return [
		"/opt/homebrew/bin/dfrotz",
		"/usr/local/bin/dfrotz",
		"/usr/bin/dfrotz",
		"/usr/games/dfrotz",
		"/snap/bin/dfrotz",
	];
}

export function findDfrotz(configured: string): string {
	if (configured.trim()) return configured.trim();
	return dfrotzCandidates().find((p) => existsSync(p)) ?? "dfrotz";
}

export interface SessionOptions {
	dfrotz: string;
	story: string;
	saveDirectory: string;
	warnings?: boolean;
	onEvent: (event: StoryEvent) => void;
	onExit: (code: number | null, error?: string) => void;
}

/** A save or restore typed for the player, with its output kept off the screen. */
interface QuietDialog {
	verb: "save" | "restore";
	file: string;
	step: "verb" | "name" | "confirm";
	captured: StoryEvent[];
	resolve: (result: QuietResult) => void;
	timer: number;
}

export interface QuietResult {
	ok: boolean;
	/** Text the game printed, e.g. "Ok." — shown after a restore. */
	lines: string[];
	/** Set when the game asked something unexpected; its events were released to the player. */
	interrupted?: boolean;
}

export const AUTOSAVE_FILE = "autosave.qzl";

const isGamePrompt = (e: StoryEvent) => e.t === "prompt" && e.kind === "line" && /^>\s*$/.test(e.text);

export class DfrotzSession {
	private child: ChildProcessWithoutNullStreams | undefined;
	private parser: StoryParser;
	private exited = false;
	private quiet: QuietDialog | undefined;
	private queuedInput: string[] = [];
	/** Prompts the player has seen; hidden dialogues do not count. */
	private promptsShown = 0;
	readonly info: StoryInfo;

	constructor(private options: SessionOptions) {
		this.info = storyInfo(options.story);
		this.parser = createStoryParser((event) => this.route(event));
	}

	/** True when the game sits at its ordinary ">" prompt, so a SAVE or RESTORE can be typed. */
	get atCommandPrompt() {
		const p = this.parser.prompt;
		return this.running && !this.quiet && p?.kind === "line" && /^>\s*$/.test(p.text);
	}

	/** True when a RESTORE can be typed now: at ">", or at the first prompt of a game that takes it there. */
	get canRestore() {
		if (this.atCommandPrompt) return true;
		const p = this.parser.prompt;
		return (
			this.info.restoresAtFirstPrompt &&
			this.promptsShown === 1 &&
			this.running &&
			!this.quiet &&
			p?.kind === "line"
		);
	}

	get busy() {
		return Boolean(this.quiet);
	}

	/** Save to the given file name without showing the exchange. Resolves ok:false if not possible. */
	quietSave(file = AUTOSAVE_FILE) {
		return this.startQuiet("save", file);
	}

	quietRestore(file = AUTOSAVE_FILE) {
		return this.startQuiet("restore", file);
	}

	private startQuiet(verb: "save" | "restore", file: string): Promise<QuietResult> {
		const allowed = verb === "restore" ? this.canRestore : this.atCommandPrompt;
		if (!allowed || !this.child) return Promise.resolve({ ok: false, lines: [] });
		return new Promise((resolve) => {
			const timer = window.setTimeout(() => this.releaseQuiet(), 4000);
			this.quiet = { verb, file, step: "verb", captured: [], resolve, timer };
			this.parser.answered(this.info.verbs[verb]);
			this.child!.stdin.write(`${this.info.verbs[verb]}\n`);
		});
	}

	private route(event: StoryEvent) {
		const q = this.quiet;
		if (!q) {
			if (event.t === "prompt") this.promptsShown++;
			return this.options.onEvent(event);
		}
		q.captured.push(event);
		if (event.t !== "prompt") return;
		const answer = (text: string) => {
			this.parser.answered(text);
			this.child?.stdin.write(`${text}\n`);
		};
		if (q.step === "verb" && /file ?name/i.test(event.text)) {
			q.step = "name";
			answer(q.file);
		} else if (q.step === "name" && /overwrite/i.test(event.text) && q.verb === "save") {
			q.step = "confirm";
			answer("y");
		} else if (q.step !== "verb" && isGamePrompt(event)) {
			const lines = q.captured
				.filter((e): e is Extract<StoryEvent, { t: "text" }> => e.t === "text")
				.flatMap((e) => e.lines)
				.filter((l) => l.trim() && !/file ?name|overwrite/i.test(l));
			const ok = !lines.some((l) => /fail|can't|cannot|not found/i.test(l));
			this.finishQuiet({ ok, lines });
			// A restore leaves the screen showing the restored game: let the prompt through.
			this.options.onEvent(event);
		} else {
			// The game asked something of its own (a menu, a "press a key"): hand it to the player.
			this.releaseQuiet();
		}
	}

	private finishQuiet(result: QuietResult) {
		const q = this.quiet;
		if (!q) return;
		window.clearTimeout(q.timer);
		this.quiet = undefined;
		q.resolve(result);
		const queued = this.queuedInput;
		this.queuedInput = [];
		for (const input of queued) this.send(input);
	}

	private releaseQuiet() {
		const q = this.quiet;
		if (!q) return;
		const captured = q.captured;
		this.finishQuiet({ ok: false, lines: [], interrupted: true });
		for (const event of captured) this.options.onEvent(event);
	}

	get prompt() {
		return this.parser.prompt;
	}

	get running() {
		return Boolean(this.child) && !this.exited;
	}

	start() {
		const { dfrotz, story, saveDirectory, warnings, onExit } = this.options;
		mkdirSync(saveDirectory, { recursive: true });
		const child = spawn(
			dfrotz,
			storyArguments({ saves: restrictedPath(saveDirectory), story, warnings }),
			{
				cwd: saveDirectory,
				env: { ...process.env, LANG: process.env.LANG || "C.UTF-8" },
				windowsHide: true,
			},
		);
		this.child = child;
		let reported = false;
		const finish = (code: number | null, error?: string) => {
			if (reported) return;
			reported = true;
			this.exited = true;
			this.parser.end();
			if (this.quiet) this.finishQuiet({ ok: false, lines: [] });
			onExit(code, error);
		};
		child.stdout.setEncoding("utf8");
		child.stdout.on("data", (data: string) => this.parser.push(data));
		let stderr = "";
		child.stderr.setEncoding("utf8");
		child.stderr.on("data", (data: string) => {
			if (stderr.length < 2000) stderr += data;
		});
		child.stdin.on("error", () => {});
		child.on("error", (error: NodeJS.ErrnoException) => {
			finish(
				null,
				error.code === "ENOENT"
					? `Could not find dfrotz at "${dfrotz}". Install Frotz or set its path in the plugin settings.`
					: error.message,
			);
		});
		child.on("close", (code) => finish(code, code ? stderr.trim() || undefined : undefined));
	}

	/** Send a line (or a single key, when the game is waiting for one). */
	send(data: string) {
		if (!this.running || !this.child) return;
		if (this.quiet) {
			this.queuedInput.push(data);
			return;
		}
		const { write, echo } = storyInput(data, this.parser.prompt?.kind ?? "line");
		this.parser.answered(echo);
		this.child.stdin.write(write);
	}

	/** Resolves once no hidden save or restore is in progress (or after `ms`). */
	async settled(ms = 3000) {
		const end = Date.now() + ms;
		while (this.quiet && Date.now() < end) await new Promise((r) => window.setTimeout(r, 25));
	}

	stop() {
		if (this.child && !this.exited) this.child.kill();
	}
}

export const defaultSaveDirectory = (root: string, info: StoryInfo) => join(root, info.catalogId || "story");
