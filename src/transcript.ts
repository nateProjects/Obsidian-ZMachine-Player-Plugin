import { App, TFile, normalizePath } from "obsidian";

export type TranscriptMode = "game" | "session" | "daily";

interface DailyNotesOptions {
	folder?: string;
	format?: string;
}

/** The core Daily notes plugin's folder and date format, if it is on. Not public API, so read defensively. */
function dailyNotesOptions(app: App): DailyNotesOptions | undefined {
	const internal = (app as unknown as {
		internalPlugins?: { getPluginById?(id: string): { enabled?: boolean; instance?: { options?: DailyNotesOptions } } | undefined };
	}).internalPlugins;
	const plugin = internal?.getPluginById?.("daily-notes");
	return plugin?.enabled ? (plugin.instance?.options ?? {}) : undefined;
}

// Appends turns to a Markdown note. Writes are queued so turns never interleave.
export class TranscriptWriter {
	private commandLines: string[] = [];
	private body: string[] = [];
	private heading: { markdown: string; room: string } | undefined;
	private queue: Promise<void> = Promise.resolve();
	private started = false;
	private readonly startedAt = window.moment();
	readonly path: string;
	/** Set when daily notes were asked for but the Daily notes plugin is off. */
	readonly fellBack: boolean = false;

	constructor(
		private app: App,
		private folder: string,
		private gameName: string,
		private mode: TranscriptMode = "game",
	) {
		if (mode === "daily") {
			const daily = dailyNotesOptions(app);
			if (daily) {
				const name = this.startedAt.format(daily.format || "YYYY-MM-DD");
				this.path = normalizePath(`${daily.folder ? daily.folder + "/" : ""}${name}.md`);
				return;
			}
			this.mode = "game";
			this.fellBack = true;
		}
		this.path =
			this.mode === "session"
				? normalizePath(`${folder}/${gameName} ${this.startedAt.format("YYYY-MM-DD HH.mm")}.md`)
				: normalizePath(`${folder}/${gameName} transcript.md`);
	}

	text(lines: string[]) {
		this.body.push(...lines.map(escapeLine));
	}

	command(text: string) {
		this.flush();
		this.commandLines = ["", `**> ${escapeInline(text)}**`, ""];
	}

	/**
	 * A room heading for the current turn (Markdown, e.g. a wikilink). It takes the place of the
	 * game's own line with the room name, so the name is not written twice.
	 */
	room(markdown: string, room: string) {
		this.heading = { markdown, room };
	}

	/** Called at each prompt: the turn is complete. */
	flush() {
		const lines = [...this.commandLines];
		const body = [...this.body];
		if (this.heading) {
			const heading = ["", `### ${this.heading.markdown}`];
			const at = body.findIndex((l) => l.trim() === escapeLine(this.heading!.room));
			if (at >= 0) body.splice(at, 1, ...heading);
			else body.unshift(...heading, "");
		}
		lines.push(...body);
		this.commandLines = [];
		this.body = [];
		this.heading = undefined;
		if (!lines.some((l) => l.trim())) return;
		const chunk = lines.join("\n").replace(/\n{3,}/g, "\n\n");
		this.queue = this.queue.then(() => this.write(chunk)).catch((e) => console.error("Z-Machine Player transcript:", e));
	}

	settled() {
		return this.queue;
	}

	private async ensureFolder(path: string) {
		const parts = path.split("/").slice(0, -1);
		for (let i = 1; i <= parts.length; i++) {
			const p = parts.slice(0, i).join("/");
			if (p && !this.app.vault.getAbstractFileByPath(p)) await this.app.vault.createFolder(p).catch(() => {});
		}
	}

	private async write(chunk: string) {
		const { vault } = this.app;
		let file = vault.getAbstractFileByPath(this.path);
		if (!file) {
			await this.ensureFolder(this.path);
			// No title heading: Obsidian shows the file name as the note's title.
			file = await vault.create(this.path, "");
		}
		if (!(file instanceof TFile)) return;
		let text = chunk;
		if (!this.started) {
			this.started = true;
			const heading =
				this.mode === "daily"
					? `## ${this.gameName}, ${this.startedAt.format("HH:mm")}`
					: this.mode === "game"
						? `## Session ${this.startedAt.format("YYYY-MM-DD HH:mm")}`
						: "";
			const existing = (await vault.read(file)).trim();
			text = heading ? `${existing ? "\n" : ""}${heading}\n\n${chunk.replace(/^\n+/, "")}` : chunk.replace(/^\n+/, "");
		}
		await vault.append(file, text.endsWith("\n") ? text : text + "\n");
	}
}

// Game text is plain prose; stop it from turning into headings, lists, quotes or links.
function escapeLine(line: string) {
	return escapeInline(line).replace(/^(\s*)([#>*+-]|\d+\.)(?=\s|$)/, "$1\\$2");
}

function escapeInline(text: string) {
	return text.replace(/([\\`*_[\]<|])/g, "\\$1");
}
