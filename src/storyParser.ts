// Turns dfrotz's line-oriented output into story events.
//
// Ported to TypeScript from story.mjs in Infocom Arcade
// (https://github.com/hodgemann/infocom-arcade), licensed under the Apache License 2.0.
// Changes: TypeScript types, a game-quirks table exported separately, Windows-safe paths.

export type StoryEvent =
	| { t: "status"; text: string }
	| { t: "text"; lines: string[] }
	| { t: "prompt"; kind: PromptKind; text: string }
	| { t: "echo"; text: string }
	/** The rows of the game's upper window below its status line (menus, quote boxes), replacing the last set. */
	| { t: "upper"; lines: string[] };

export type PromptKind = "line" | "key";

export interface Prompt {
	kind: PromptKind;
	text: string;
}

// These games need a full-screen terminal: V6 graphics, real-time input, or large upper windows.
// In dfrotz they still start, but menus and timed sections may be hard to use.
const classicGames = new Set(["beyondzork", "borderzone", "bureaucracy", "seastalker"]);
export const needsFullScreen = (catalogId: string, version: number) =>
	version === 6 || classicGames.has(catalogId);

// Games whose RESTORE word is not "restore".
const gameVerbs = new Map<string, { save?: string; restore?: string }>([
	["zork-german", { restore: "wiederherstellung" }],
]);
export const verbsFor = (catalogId: string) => ({
	save: "save",
	restore: "restore",
	...gameVerbs.get(catalogId),
});

// Games that take RESTORE at the very first prompt they show, before any ">" exists:
// Bureaucracy's ">>" licence gate, Border Zone's "(R)estore?" question, Zork Zero's blank opening.
// From Infocom Arcade, which measured each with dfrotz 2.55.
const firstPromptRestore = new Set(["borderzone", "bureaucracy", "zorkzero"]);
export const restoresAtFirstPrompt = (catalogId: string) => firstPromptRestore.has(catalogId);

// Frotz warns about invalid opcodes in the original Infocom files, which Infocom's own
// interpreters ignored; -Z 0 hides them.
export const frotzErrorChecking = (warnings: boolean) => (warnings ? [] : ["-Z", "0"]);

// dfrotz wraps prose once at start-up; asking for the widest screen the Z-machine allows leaves
// each paragraph on one row so the view can rewrap it as the pane resizes.
export const storyTextWidth = 255;

// Frotz 2.55 can cut a typed save name short under -R, depending on the save folder's path
// length; padding the path with "/." segments avoids it. Not needed (or safe) on Windows.
export function restrictedPath(directory: string, platform: string = process.platform) {
	if (platform === "win32") return directory;
	return directory.length >= 240
		? directory
		: directory + "/.".repeat(Math.ceil((240 - directory.length) / 2));
}

export function storyArguments(opts: { saves: string; story: string; warnings?: boolean }) {
	return [
		"-q",
		...frotzErrorChecking(opts.warnings ?? false),
		"-m",
		"-w", String(storyTextWidth),
		"-h", "99",
		"-r", "lt",
		"-r", "ln",
		"-r", "cm",
		"-R", opts.saves,
		opts.story,
	];
}

// "NN" screen row, then a line type: blank for output, '>' '}' 'T' 'D' line input, ')' 't' a key.
const marked = /^(\d\d)([ .\]>)}TtD]) ?(.*)$/s;
const lineInput = new Set([">", "}", "T", "D"]);
const keyInput = new Set([")", "t"]);
const notice = /^(Line-type display|Line numbering|Compression mode)\b/;
// eslint-disable-next-line no-control-regex -- stripping control characters is the point
const control = /[\x00-\x08\x0B-\x1F\x7F]/g;

// Interpreters wrap their output at the screen width we ask for (255 columns), so a long paragraph
// arrives as several rows that stop mid-sentence. A row that close to the limit was wrapped, not ended:
// join it to the next, so the view can wrap the paragraph to its own width.
const WRAP_AT = 240;
export function rejoinWrapped(lines: string[]): string[] {
	const out: string[] = [];
	let previousRow = 0;
	for (const line of lines) {
		if (previousRow >= WRAP_AT && line.trim() && out.length) out[out.length - 1] += ` ${line.trim()}`;
		else out.push(line);
		previousRow = line.length;
	}
	return out;
}

export interface StoryParser {
	readonly prompt: Prompt | undefined;
	push(chunk: string): void;
	answered(textTyped: string): void;
	end(): void;
}

export function createStoryParser(
	emit: (event: StoryEvent) => void,
	{ idle = 40 }: { idle?: number } = {},
): StoryParser {
	let partial = "";
	let lastRow: number | undefined;
	let prompt: Prompt | undefined;
	let timer: number | undefined;
	let text: string[] = [];

	const flushText = () => {
		if (text.length) emit({ t: "text", lines: rejoinWrapped(text) });
		text = [];
	};

	// dfrotz drops blank screen rows under \cm; a gap in the row numbers brings them back.
	function gapBefore(row: number) {
		if (lastRow !== undefined && row > lastRow + 1) {
			for (let n = Math.min(row - lastRow - 1, 2); n > 0; n--) text.push("");
		}
		lastRow = row;
	}

	function line(raw: string) {
		const match = marked.exec(raw);
		if (!match) {
			if (!notice.test(raw)) text.push(raw.replace(control, ""));
			return;
		}
		const [, digits, type, content] = match;
		if (type === ".") return;
		const row = Number(digits);
		if (row === 1) {
			flushText();
			emit({ t: "status", text: content.replace(control, "").trimEnd() });
			return;
		}
		gapBefore(row);
		text.push(content.replace(control, "").trimEnd());
	}

	// A line without its newline, once output stops, is the game waiting for input.
	function promptFrom(raw: string) {
		const match = marked.exec(raw);
		let kind: PromptKind = "line";
		let shown = raw;
		if (match && (lineInput.has(match[2]) || keyInput.has(match[2]))) {
			gapBefore(Number(match[1]));
			kind = keyInput.has(match[2]) ? "key" : "line";
			shown = match[3];
		}
		flushText();
		prompt = { kind, text: shown.replace(control, "") };
		emit({ t: "prompt", ...prompt });
		lastRow = undefined;
	}

	// dfrotz marks the line holding the cursor with its input type, so a partial plain output
	// line is only a pipe-buffer break: keep waiting for the rest of it.
	const outputLine = (raw: string) => {
		const match = marked.exec(raw);
		return Boolean(match && !lineInput.has(match[2]) && !keyInput.has(match[2]));
	};

	const inputRow = (raw: string) => {
		const match = marked.exec(raw);
		return Boolean(match && (lineInput.has(match[2]) || keyInput.has(match[2])));
	};

	function settle(force = false) {
		if (timer) window.clearTimeout(timer);
		timer = undefined;
		// Clear `partial` before emitting: a listener may answer the prompt synchronously,
		// which re-enters settle() and must not see the same prompt again.
		if (partial && outputLine(partial)) {
			if (!force) return flushText();
			const raw = partial;
			partial = "";
			line(raw);
		}
		flushText();
		if (partial) {
			const raw = partial;
			partial = "";
			promptFrom(raw);
		}
	}

	return {
		get prompt() {
			return prompt;
		},
		push(chunk: string) {
			const lines = (partial + chunk.replace(/\r/g, "")).split("\n");
			partial = lines.pop() ?? "";
			for (const raw of lines) line(raw);
			if (timer) window.clearTimeout(timer);
			timer = undefined;
			// A marked input row arrives in one flush, so it is already the prompt.
			if (partial && inputRow(partial)) return settle();
			timer = window.setTimeout(() => settle(), idle);
		},
		// The player answered: whatever was waiting is the prompt, and output starts on a new line.
		answered(textTyped: string) {
			settle(true);
			const echoed = prompt?.kind === "key" ? "" : textTyped;
			const open = Boolean(prompt);
			prompt = undefined;
			if (open || echoed) emit({ t: "echo", text: echoed });
		},
		end() {
			settle(true);
		},
	};
}

// What to write to dfrotz for one input. A backslash starts a dfrotz runtime command, so it is
// doubled; control characters are dropped.
export function storyInput(data: string, kind: PromptKind) {
	const first = data.split(/[\r\n]/)[0].replace(control, "");
	if (kind === "key") {
		const key = /^[\r\n]/.test(data) || !first ? "" : [...first][0];
		return { write: `${key === "\\" ? "\\\\" : key}\n`, echo: "" };
	}
	const typed = first.slice(0, 1000);
	return { write: `${typed.replace(/\\/g, "\\\\")}\n`, echo: typed };
}
