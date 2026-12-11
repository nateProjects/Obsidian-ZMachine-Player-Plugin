import { App, Modal, Setting, SuggestModal } from "obsidian";
import { existsSync, readFileSync, readdirSync, statSync } from "fs";
import { join } from "path";
import { AUTOSAVE_FILE } from "./session";

/** Written beside each save as `<file>.json`: the end of the screen and the status line. */
export interface Snapshot {
	savedAt: string;
	status: string;
	lines: { cls: string; text: string }[];
}

export interface SaveEntry {
	file: string;
	name: string;
	auto: boolean;
	mtime: number;
	snapshot?: Snapshot;
}

export function readSnapshot(directory: string, file: string): Snapshot | undefined {
	try {
		return JSON.parse(readFileSync(join(directory, `${file}.json`), "utf8")) as Snapshot;
	} catch {
		return undefined;
	}
}

/** Quetzal saves in a game's folder, newest first. */
export function listSaves(directory: string): SaveEntry[] {
	if (!existsSync(directory)) return [];
	return readdirSync(directory)
		.filter((f) => /\.(qzl|sav)$/i.test(f))
		.map((file) => ({
			file,
			name: file === AUTOSAVE_FILE ? "Autosave" : file.replace(/\.(qzl|sav)$/i, ""),
			auto: file === AUTOSAVE_FILE,
			mtime: statSync(join(directory, file)).mtimeMs,
			snapshot: readSnapshot(directory, file),
		}))
		.sort((a, b) => b.mtime - a.mtime);
}

/**
 * A file name dfrotz will accept: letters, digits, spaces and . - _ only, no path, ending .qzl.
 * "autosave" is reserved so a named save never replaces the autosave.
 */
export function saveFileName(name: string): string | undefined {
	const clean = name
		.replace(/\.qzl$/i, "")
		.replace(/[^\p{L}\p{N} ._-]/gu, "")
		.replace(/\s+/g, " ")
		.replace(/^[. ]+|[. ]+$/g, "")
		.slice(0, 60);
	if (!clean || clean.toLowerCase() === "autosave") return undefined;
	return `${clean}.qzl`;
}

export class SaveNameModal extends Modal {
	private value: string;

	constructor(
		app: App,
		suggested: string,
		private onSubmit: (file: string) => void,
	) {
		super(app);
		this.value = suggested;
	}

	onOpen() {
		this.titleEl.setText("Save game");
		let error: HTMLElement;
		const submit = () => {
			const file = saveFileName(this.value);
			if (!file) {
				error.setText("Use letters, numbers, spaces, dots, dashes or underscores (not \"autosave\").");
				return;
			}
			this.close();
			this.onSubmit(file);
		};
		new Setting(this.contentEl).setName("Name").addText((text) => {
			text.setValue(this.value).onChange((v) => (this.value = v));
			text.inputEl.addClass("zmp-save-name");
			text.inputEl.addEventListener("keydown", (e) => {
				if (e.key === "Enter") {
					e.preventDefault();
					submit();
				}
			});
			window.setTimeout(() => text.inputEl.select(), 0);
		});
		error = this.contentEl.createDiv({ cls: "zmp-modal-error" });
		new Setting(this.contentEl).addButton((b) => b.setButtonText("Save").setCta().onClick(submit));
	}

	onClose() {
		this.contentEl.empty();
	}
}

export class RestoreModal extends SuggestModal<SaveEntry> {
	constructor(
		app: App,
		private saves: SaveEntry[],
		private onChoose: (entry: SaveEntry) => void,
	) {
		super(app);
		this.setPlaceholder("Restore a saved game");
		this.emptyStateText = "No saves for this game yet.";
		this.setInstructions([
			{ command: "↑↓", purpose: "to choose" },
			{ command: "↵", purpose: "to restore" },
			{ command: "esc", purpose: "to cancel" },
		]);
	}

	getSuggestions(query: string) {
		const q = query.toLowerCase();
		return this.saves.filter((s) => s.name.toLowerCase().includes(q) || s.snapshot?.status.toLowerCase().includes(q));
	}

	renderSuggestion(entry: SaveEntry, el: HTMLElement) {
		el.addClass("zmp-save-item");
		el.createDiv({ text: entry.name, cls: entry.auto ? "zmp-save-auto" : "" });
		const details = [window.moment(entry.mtime).calendar()];
		if (entry.snapshot?.status) details.push(entry.snapshot.status.replace(/\s{2,}/g, " · "));
		el.createEl("small", { text: details.join(" · "), cls: "zmp-save-details" });
	}

	onChooseSuggestion(entry: SaveEntry) {
		this.onChoose(entry);
	}
}
