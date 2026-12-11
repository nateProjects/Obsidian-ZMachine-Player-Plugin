// Runs a story in Bocfel compiled to WebAssembly (through emglken) and turns the Glk window
// updates it produces into the same events the dfrotz session produces. No Obsidian imports.
//
// Bocfel is MIT licensed, like emglken: https://github.com/garglk/garglk, https://github.com/curiousdannii/emglken

import { mkdirSync, promises as fsp } from "fs";
import { basename, extname, join } from "path";
import Bocfel from "emglken/build/bocfel.js";
import bocfelWasm from "emglken/build/bocfel.wasm";
import { AUTOSAVE_FILE, QuietResult, StoryInfo, StorySession } from "./engine";
import { storyInfo, storyInfoFromBytes } from "./session";
import { Prompt, PromptKind, StoryEvent, storyTextWidth } from "./storyParser";

/** Where saves live. A Node implementation is below; a vault-adapter one would let mobile play. */
export interface FileStore {
	read(path: string): Promise<Uint8Array | null>;
	write(path: string, data: Uint8Array): Promise<void>;
	exists(path: string): Promise<boolean>;
	remove(path: string): Promise<void>;
}

export const nodeFileStore: FileStore = {
	async read(path) {
		try {
			return new Uint8Array(await fsp.readFile(path));
		} catch {
			return null;
		}
	},
	async write(path, data) {
		await fsp.mkdir(join(path, ".."), { recursive: true });
		await fsp.writeFile(path, data);
	},
	async exists(path) {
		try {
			await fsp.access(path);
			return true;
		} catch {
			return false;
		}
	},
	async remove(path) {
		try {
			await fsp.unlink(path);
		} catch {
			// already gone
		}
	},
};

export interface WasmSessionOptions {
	/** Story file on disk (read with `store`), or give `storyBytes` directly. */
	story: string;
	storyBytes?: Uint8Array;
	saveDirectory: string;
	store?: FileStore;
	onEvent: (event: StoryEvent) => void;
	onExit: (code: number | null, error?: string) => void;
}

// --- Glk update shapes (the parts we read) -------------------------------------------------

interface GlkRun {
	style?: string;
	text?: string;
}
interface GlkPara {
	append?: boolean;
	content?: (GlkRun | string)[];
}
interface GlkContent {
	id: number;
	clear?: boolean;
	text?: GlkPara[];
	lines?: { line: number; content?: (GlkRun | string)[] }[];
}
interface GlkWindow {
	id: number;
	type: string;
	gridheight?: number;
	top?: number;
}
/** An upper (grid) window: the status line, and in many games menus and boxed quotes below it. */
interface Grid {
	top: number;
	height: number;
	lines: string[];
}
interface GlkInput {
	id: number;
	type: "line" | "char";
}
interface GlkUpdate {
	type: string;
	gen: number;
	windows?: GlkWindow[];
	content?: GlkContent[];
	input?: GlkInput[];
	specialinput?: { type: string; filemode: "read" | "write"; filetype: string };
	timer?: number | null;
	disable?: boolean;
	message?: string;
}

// eslint-disable-next-line no-control-regex -- stripping control characters is the point
const control = /[\x00-\x08\x0B-\x1F\x7F]/g;

/** A run list is either objects with `text`, or (older format) alternating style names and strings. */
function runsText(content: (GlkRun | string)[] | undefined, skipInput: boolean) {
	let out = "";
	if (!content) return out;
	for (let i = 0; i < content.length; i++) {
		const run = content[i];
		if (typeof run === "string") {
			i++;
			if (!(skipInput && run === "input")) out += content[i] as string;
		} else if (run.text !== undefined && !(skipInput && run.style === "input")) {
			out += run.text;
		}
	}
	return out;
}

const SAFE_NAME = /[^\p{L}\p{N} ._-]/gu;
const saveName = (typed: string, fallback: string) => {
	const name = basename(typed.replace(/\\/g, "/")).replace(SAFE_NAME, "").trim();
	if (!name) return fallback;
	return extname(name) ? name : `${name}.qzl`;
};

interface QuietDialog {
	verb: "save" | "restore";
	file: string;
	captured: StoryEvent[];
	/** The game wrote (save) or read (restore) the file we named. */
	transferred: boolean;
	asked: boolean;
	resolve: (result: QuietResult) => void;
	timer: number;
}

interface FilePrompt {
	mode: "read" | "write";
}

const isGamePrompt = (e: StoryEvent) => e.t === "prompt" && e.kind === "line" && /^>\s*$/.test(e.text);

export class WasmSession implements StorySession {
	readonly info: StoryInfo;
	private bytes: Uint8Array | undefined;
	private store: FileStore;
	private exited = false;
	private started = false;
	private accept: ((event: Record<string, unknown>) => void) | undefined;
	private gen = 0;
	private waiting = false;
	private timer: number | undefined;
	private bufferId: number | undefined;
	private grids = new Map<number, Grid>();
	private lastUpper = "";
	/** The unfinished line of the story window: either text still being written, or the prompt. */
	private open: string | undefined;
	private current: Prompt | undefined;
	private inputWindow: number | undefined;
	private promptsShown = 0;
	private quiet: QuietDialog | undefined;
	private queuedInput: string[] = [];
	private filePrompt: FilePrompt | undefined;
	private lastSaveName: string;
	private stderr = "";
	private storyPath = "";

	constructor(private options: WasmSessionOptions) {
		this.store = options.store ?? nodeFileStore;
		this.bytes = options.storyBytes;
		this.info = options.storyBytes
			? storyInfoFromBytes(basename(options.story, extname(options.story)), options.storyBytes)
			: storyInfo(options.story);
		this.lastSaveName = `${this.info.catalogId || "story"}.qzl`;
	}

	get prompt() {
		return this.current;
	}
	get running() {
		return this.started && !this.exited;
	}
	get busy() {
		return Boolean(this.quiet);
	}
	get atCommandPrompt() {
		const p = this.current;
		return this.running && !this.quiet && !this.filePrompt && p?.kind === "line" && /^>\s*$/.test(p.text);
	}
	get canRestore() {
		if (this.atCommandPrompt) return true;
		const p = this.current;
		return (
			this.info.restoresAtFirstPrompt &&
			this.promptsShown === 1 &&
			this.running &&
			!this.quiet &&
			p?.kind === "line"
		);
	}

	start() {
		this.started = true;
		void this.boot().catch((error: unknown) => this.finish(null, error instanceof Error ? error.message : String(error)));
	}

	private async boot() {
		mkdirSync(this.options.saveDirectory, { recursive: true });
		if (!this.bytes) {
			const read = await this.store.read(this.options.story);
			if (!read) throw new Error(`Could not read the story file "${this.options.story}".`);
			this.bytes = read;
		}
		if (this.exited) return;
		const story = this.bytes;
		const name = basename(this.options.story);
		this.storyPath = `/story/${name}`;
		const saves = this.options.saveDirectory;

		const dialog = {
			async: true,
			init: async () => {},
			delete: (path: string) => this.store.remove(path),
			exists: (path: string) => (path === this.storyPath ? Promise.resolve(true) : this.store.exists(path)),
			get_dirs: () => ({ storyfile: "/story", system_cwd: "/story", temp: saves, working: saves }),
			set_storyfile_dir: () => ({ storyfile: "/story", working: saves }),
			prompt: () => Promise.resolve(null),
			read: (path: string) => (path === this.storyPath ? Promise.resolve(story) : this.store.read(path)),
			write: async (files: Record<string, Uint8Array>) => {
				for (const [path, data] of Object.entries(files)) {
					await this.store.write(path, data);
					if (this.quiet?.file && path.endsWith(this.quiet.file)) this.quiet.transferred = true;
				}
			},
		};

		const glkOte = {
			classname: "GlkOte",
			version: "0.1.0",
			init: (options: { accept: (event: Record<string, unknown>) => void }) => {
				this.accept = options.accept;
				this.send_event({
					type: "init",
					metrics: {
						width: storyTextWidth,
						height: 99,
						buffercharheight: 1,
						buffercharwidth: 1,
						buffermarginx: 0,
						buffermarginy: 0,
						graphicsmarginx: 0,
						graphicsmarginy: 0,
						gridcharheight: 1,
						gridcharwidth: 1,
						gridmarginx: 0,
						gridmarginy: 0,
						inspacingx: 0,
						inspacingy: 0,
						outspacingx: 0,
						outspacingy: 0,
					},
					support: ["timer"],
				});
			},
			getlibrary: (name: string) => (name === "Dialog" ? dialog : null),
			inited: () => true,
			log: () => {},
			warning: () => {},
			error: (error: unknown) => {
				throw error instanceof Error ? error : new Error(String(error));
			},
			update: (data: GlkUpdate) => this.update(data),
		};

		const vm = await Bocfel({
			wasmBinary: bocfelWasm,
			print: () => {},
			printErr: (text: string) => {
				if (this.stderr.length < 2000) this.stderr += `${text}\n`;
			},
		});
		if (this.exited) return;
		vm.start({ arguments: [this.storyPath], Dialog: dialog, GlkOte: glkOte });
	}

	/** Deliver an event to the game. Glk wants each one stamped with the latest generation. */
	private send_event(event: Record<string, unknown>) {
		if (!this.accept || this.exited) return;
		this.waiting = true;
		this.accept({ ...event, gen: this.gen });
	}

	private update(data: GlkUpdate) {
		if (this.exited) return;
		this.waiting = false;
		if (data.type === "error") return this.finish(1, data.message);
		if (data.type !== "update") return;
		this.gen = data.gen;

		if (data.windows) {
			const open = new Set(data.windows.map((w) => w.id));
			for (const id of this.grids.keys()) if (!open.has(id)) this.grids.delete(id);
		}
		for (const win of data.windows ?? []) {
			if (win.type === "buffer" && this.bufferId === undefined) this.bufferId = win.id;
			if (win.type === "grid") {
				const grid = this.grids.get(win.id) ?? { top: 0, height: 0, lines: [] };
				grid.top = win.top ?? grid.top;
				grid.height = win.gridheight ?? grid.height;
				grid.lines.length = Math.min(grid.lines.length, grid.height);
				this.grids.set(win.id, grid);
			}
		}

		// Story text: paragraphs, where `append` continues the previous line.
		const lines: string[] = [];
		let status: string | undefined;
		for (const content of data.content ?? []) {
			if (content.text) {
				this.bufferId ??= content.id;
				if (content.id === this.bufferId) this.addParagraphs(content.text, lines);
			}
			if (content.lines) {
				const grid = this.grids.get(content.id);
				if (grid) {
					if (content.clear) grid.lines = [];
					for (const l of content.lines) grid.lines[l.line] = runsText(l.content, false).replace(control, "").replace(/\s+$/, "");
				}
				// The first row of the upper window is the status line.
				const first = content.lines.find((l) => l.line === 0);
				if (first) {
					status = runsText(first.content, false).replace(control, "").replace(/\s+$/, "").replace(/^\s+/, "");
				}
			}
		}

		const input = data.input?.find((i) => i.id === this.bufferId) ?? data.input?.[0];
		if (data.timer !== undefined) this.setTimer(data.timer);

		if (lines.length) this.emit({ t: "text", lines });
		if (status !== undefined) this.emitStatus(status);
		this.emitUpper();

		if (data.specialinput) {
			this.handleFilePrompt(data.specialinput);
		} else if (input) {
			const kind: PromptKind = input.type === "char" ? "key" : "line";
			const text = (this.open ?? "").replace(control, "");
			this.open = undefined;
			this.inputWindow = input.id;
			this.current = { kind, text };
			this.emit({ t: "prompt", kind, text });
		}
		if (data.disable) this.finish(0);
	}

	private addParagraphs(paras: GlkPara[], out: string[]) {
		for (const para of paras) {
			const text = runsText(para.content, true);
			if (!para.append || this.open === undefined) {
				// A new line starts; whatever was open is finished (an open prompt was already emitted).
				if (this.open !== undefined && !para.append) out.push(this.open.replace(control, "").replace(/\s+$/, ""));
				this.open = text;
			} else {
				this.open += text;
			}
		}
	}

	/** Everything in the upper windows below the first row (the status line), top to bottom. */
	private emitUpper() {
		const rows: string[] = [];
		const visible = [...this.grids.values()].filter((g) => g.height > 0).sort((a, b) => a.top - b.top);
		for (const grid of visible) for (let i = 0; i < grid.height; i++) rows.push(grid.lines[i] ?? "");
		const lines = rows.slice(1);
		while (lines.length && !lines[lines.length - 1]) lines.pop();
		const key = lines.join("\n");
		if (key === this.lastUpper) return;
		this.lastUpper = key;
		this.options.onEvent({ t: "upper", lines });
	}

	private emitStatus(text: string) {
		if (this.quiet) this.options.onEvent({ t: "status", text });
		else this.emit({ t: "status", text });
	}

	private emit(event: StoryEvent) {
		const q = this.quiet;
		if (q && event.t !== "status") {
			q.captured.push(event);
			if (event.t === "prompt") this.quietPrompt(q, event);
			return;
		}
		if (event.t === "prompt") this.promptsShown++;
		this.options.onEvent(event);
	}

	private setTimer(ms: number | null) {
		if (this.timer !== undefined) window.clearInterval(this.timer);
		this.timer = undefined;
		if (ms) {
			this.timer = window.setInterval(() => {
				if (!this.waiting && !this.exited) this.send_event({ type: "timer" });
			}, ms);
		}
	}

	// ---- Files ---------------------------------------------------------------------------------

	private handleFilePrompt(special: NonNullable<GlkUpdate["specialinput"]>) {
		const mode = special.filemode === "read" ? "read" : "write";
		const respond = (filename: string | null) =>
			this.send_event({
				type: "specialresponse",
				response: "fileref_prompt",
				value: filename ? { filename } : null,
			});
		if (special.filetype !== "save") return respond(null);

		const q = this.quiet;
		if (q) {
			q.asked = true;
			const path = join(this.options.saveDirectory, q.file);
			if (mode === "read") {
				void this.store.exists(path).then((found) => {
					if (found) q.transferred = true;
					respond(found ? path : null);
				});
			} else respond(path);
			return;
		}
		// The player typed SAVE or RESTORE: ask for a name the way dfrotz does.
		this.filePrompt = { mode };
		this.current = { kind: "line", text: `Please enter a filename [${this.lastSaveName}]: ` };
		this.emit({ t: "prompt", ...this.current });
	}

	private answerFilePrompt(typed: string) {
		const fp = this.filePrompt;
		this.filePrompt = undefined;
		if (!fp) return;
		const name = saveName(typed, this.lastSaveName);
		this.lastSaveName = name;
		const path = join(this.options.saveDirectory, name);
		const reply = (filename: string | null) =>
			this.send_event({ type: "specialresponse", response: "fileref_prompt", value: filename ? { filename } : null });
		if (fp.mode === "read") void this.store.exists(path).then((found) => reply(found ? path : null));
		else reply(path);
	}

	// ---- Hidden save and restore -----------------------------------------------------------------

	quietSave(file = AUTOSAVE_FILE) {
		return this.startQuiet("save", file);
	}

	quietRestore(file = AUTOSAVE_FILE) {
		return this.startQuiet("restore", file);
	}

	private startQuiet(verb: "save" | "restore", file: string): Promise<QuietResult> {
		const allowed = verb === "restore" ? this.canRestore : this.atCommandPrompt;
		if (!allowed) return Promise.resolve({ ok: false, lines: [] });
		// Like dfrotz, the next SAVE the player types offers the file used last as its default.
		this.lastSaveName = file;
		return new Promise((resolve) => {
			const timer = window.setTimeout(() => this.releaseQuiet(), 4000);
			this.quiet = { verb, file, captured: [], transferred: false, asked: false, resolve, timer };
			this.sendLine(this.info.verbs[verb]);
		});
	}

	private quietPrompt(q: QuietDialog, event: Extract<StoryEvent, { t: "prompt" }>) {
		if (isGamePrompt(event) && q.asked) {
			const lines = q.captured
				.filter((e): e is Extract<StoryEvent, { t: "text" }> => e.t === "text")
				.flatMap((e) => e.lines)
				.filter((l) => l.trim());
			const ok = q.transferred && !lines.some((l) => /fail|can't|cannot|not found/i.test(l));
			this.finishQuiet({ ok, lines });
			// A restore leaves the screen showing the restored game: let the prompt through.
			this.promptsShown++;
			this.options.onEvent(event);
		} else if (!q.asked && event.kind === "line" && !isGamePrompt(event)) {
			// The game asked something of its own before reaching the file step.
			this.releaseQuiet();
		} else if (!q.asked && isGamePrompt(event) && q.captured.length > 1) {
			// Back at ">" without ever asking for a file (the game refused): report failure.
			const lines = q.captured
				.filter((e): e is Extract<StoryEvent, { t: "text" }> => e.t === "text")
				.flatMap((e) => e.lines)
				.filter((l) => l.trim());
			this.finishQuiet({ ok: false, lines });
			this.promptsShown++;
			this.options.onEvent(event);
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
		for (const event of captured) {
			if (event.t === "prompt") this.promptsShown++;
			this.options.onEvent(event);
		}
	}

	// ---- Input -----------------------------------------------------------------------------------

	/** Send a line to the game without echoing it (hidden dialogues). */
	private sendLine(text: string) {
		this.current = undefined;
		this.send_event({ type: "line", window: this.inputWindow, value: text });
	}

	send(data: string) {
		if (!this.running) return;
		if (this.quiet) {
			this.queuedInput.push(data);
			return;
		}
		const kind = this.current?.kind ?? "line";
		const first = data.split(/[\r\n]/)[0].replace(control, "");

		if (this.filePrompt && kind === "line") {
			const typed = first.slice(0, 1000);
			this.echo(typed);
			this.answerFilePrompt(typed);
			return;
		}
		if (kind === "key") {
			const key = /^[\r\n]/.test(data) || !first ? "return" : [...first][0];
			this.echo("");
			this.send_event({ type: "char", window: this.inputWindow, value: key });
			return;
		}
		const typed = first.slice(0, 1000);
		this.echo(typed);
		this.send_event({ type: "line", window: this.inputWindow, value: typed });
	}

	/** The player answered: the prompt is closed, and the event stream shows what they typed. */
	private echo(typed: string) {
		const open = Boolean(this.current);
		this.current = undefined;
		if (open || typed) this.options.onEvent({ t: "echo", text: typed });
	}

	async settled(ms = 3000) {
		const end = Date.now() + ms;
		while (this.quiet && Date.now() < end) await new Promise((r) => window.setTimeout(r, 25));
	}

	stop() {
		this.finish(null, undefined, true);
	}

	private finish(code: number | null, error?: string, silent = false) {
		if (this.exited) return;
		this.exited = true;
		if (this.timer !== undefined) window.clearInterval(this.timer);
		this.timer = undefined;
		if (this.quiet) this.finishQuiet({ ok: false, lines: [] });
		this.current = undefined;
		this.accept = undefined;
		if (!silent) this.options.onExit(code, error ?? (code ? this.stderr.trim() || undefined : undefined));
		else this.options.onExit(code);
	}
}
