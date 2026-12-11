// A sidebar view showing the active game at a glance: where you are, what you carry, and links
// to the game's map, notes and transcript.

import { Component, ItemView, MarkdownRenderer, TFile, WorkspaceLeaf, setIcon } from "obsidian";
import type { HintQuestion } from "./hints";
import type ZMachinePlayerPlugin from "./main";
import type { StoryState, StoryView } from "./view";

export const VIEW_TYPE_PANEL = "z-machine-panel";

export class StoryPanel extends ItemView {
	private story: StoryView | undefined;
	/** Questions the player has opened, and how many hints of each they have revealed. */
	private revealed = new Map<string, number>();
	private openQuestions = new Set<string>();
	private lastState = "";
	private hintsComponent: Component | undefined;
	private renderCount = 0;

	constructor(
		leaf: WorkspaceLeaf,
		private plugin: ZMachinePlayerPlugin,
	) {
		super(leaf);
	}

	getViewType() {
		return VIEW_TYPE_PANEL;
	}

	getDisplayText() {
		return "Story panel";
	}

	getIcon() {
		return "gamepad-2";
	}

	async onOpen() {
		this.contentEl.addClass("zmp-panel");
		this.show(this.plugin.currentStory());
	}

	/** Called by the plugin when the active game changes or a turn finishes. */
	show(story: StoryView | undefined) {
		const state = story?.storyState();
		const key = JSON.stringify(state ?? null);
		// Clicking into the panel makes it the active pane, which asks for a redraw; skip it when
		// nothing changed, so open hints stay open.
		if (story === this.story && key === this.lastState) return;
		if (story !== this.story) {
			this.revealed.clear();
			this.openQuestions.clear();
		}
		this.story = story;
		this.lastState = key;
		this.render(state);
	}

	private render(state: StoryState | undefined) {
		const el = this.contentEl;
		el.empty();
		if (!state) {
			el.createDiv({ cls: "zmp-panel-empty", text: "Open a story file to see where you are, what you carry, and the game's map and notes." });
			const button = el.createEl("button", { text: "Open the story library", cls: "mod-cta" });
			button.onclick = () => void this.plugin.openLibrary();
			return;
		}

		el.createEl("h4", { text: state.game, cls: "zmp-panel-title" });
		const fields = state.status.trim().split(/\s{2,}/).filter(Boolean);
		const where = el.createDiv({ cls: "zmp-panel-section" });
		where.createDiv({ cls: "zmp-panel-label", text: "Location" });
		const room = state.room ?? fields[0];
		if (room && state.roomNotePath) this.link(where.createDiv({ cls: "zmp-panel-room" }), room, state.roomNotePath);
		else where.createDiv({ cls: "zmp-panel-room", text: room ?? "Unknown" });
		const extras = fields.slice(1);
		if (extras.length) where.createDiv({ cls: "zmp-panel-status", text: extras.join(" · ") });

		const inv = el.createDiv({ cls: "zmp-panel-section" });
		inv.createDiv({ cls: "zmp-panel-label", text: "Inventory" });
		if (!state.inventory) {
			inv.createDiv({ cls: "zmp-panel-hint", text: "Type INVENTORY (or I) in the game to fill this in. It takes a turn, so the panel never asks for you." });
		} else {
			if (state.inventory.items.length) {
				const list = inv.createEl("ul", { cls: "zmp-panel-items" });
				for (const item of state.inventory.items) list.createEl("li", { text: item });
			} else {
				inv.createDiv({ text: "Empty-handed" });
			}
			inv.createDiv({ cls: "zmp-panel-hint", text: `As of ${window.moment(state.inventory.at).format("HH:mm")}` });
		}

		const hints = el.createDiv({ cls: "zmp-panel-section zmp-panel-hints" });
		hints.createDiv({ cls: "zmp-panel-label", text: "Hints for here" });
		if (!state.hasHints) {
			hints.createDiv({ cls: "zmp-panel-hint", text: "No hints note for this game yet. \u201cHints\u201d below downloads one, if there is one for this game." });
		} else {
			const render = ++this.renderCount;
			void this.story?.hintsHere().then((questions) => {
				if (render === this.renderCount) this.renderHints(hints, questions, state.notesPath);
			});
		}

		const links = el.createDiv({ cls: "zmp-panel-section zmp-panel-links" });
		links.createDiv({ cls: "zmp-panel-label", text: "Files" });
		const story = this.story;
		this.button(links, "map", "Map", () => story?.openMap(), !state.mapPath);
		this.button(links, "notebook-pen", "Notes", () => story?.openNotes());
		this.button(links, "file-text", "Transcript", () => void story?.openTranscript(), !state.transcriptPath);
		this.button(links, "lightbulb", state.hasHints ? "Hints" : "Get hints", () => story?.openHints());
		this.button(links, "package-open", state.feelies ? `Feelies (${state.feelies})` : "Feelies", () => story?.openFeelies());
		this.button(links, "save", "Save game…", () => story?.saveAs(), !state.running);
		this.button(links, "history", "Restore a save…", () => story?.openRestoreList(), !state.running);
	}

	/** Each question folded; inside it, one hint at a time behind a button. */
	private renderHints(parent: HTMLElement, questions: HintQuestion[], sourcePath: string) {
		this.hintsComponent?.unload();
		this.hintsComponent = this.addChild(new Component());
		if (!questions.length) {
			parent.createDiv({ cls: "zmp-panel-hint", text: "Nothing in the hints mentions this room or what you carry." });
			return;
		}
		for (const q of questions) {
			const key = `${q.section}\u0000${q.question}`;
			const details = parent.createEl("details", { cls: "zmp-panel-question" });
			details.open = this.openQuestions.has(key);
			const summary = details.createEl("summary", { text: q.question });
			summary.addEventListener("click", (e) => {
				e.preventDefault();
				if (this.openQuestions.has(key)) this.openQuestions.delete(key);
				else this.openQuestions.add(key);
				details.open = this.openQuestions.has(key);
			});
			const body = details.createDiv();
			const draw = () => {
				body.empty();
				const shown = this.revealed.get(key) ?? 0;
				q.hints.slice(0, shown).forEach((hint, i) => {
					const div = body.createDiv({ cls: "zmp-panel-hint-text" });
					div.createSpan({ cls: "zmp-panel-hint-number", text: `${i + 1}. ` });
					void MarkdownRenderer.render(this.app, hint, div.createDiv(), sourcePath, this.hintsComponent!);
				});
				if (shown < q.hints.length) {
					const next = shown + 1;
					const label = next === q.hints.length && q.hints.length > 1 ? `Show the answer` : `Show hint ${next} of ${q.hints.length}`;
					const button = body.createEl("button", { text: label, cls: "zmp-panel-reveal" });
					button.onclick = () => {
						this.revealed.set(key, next);
						draw();
					};
				}
			};
			draw();
		}
	}

	private button(parent: HTMLElement, icon: string, label: string, onClick: () => void, disabled = false) {
		const b = parent.createEl("button", { cls: "zmp-panel-button" });
		setIcon(b.createSpan(), icon);
		b.createSpan({ text: label });
		b.disabled = disabled;
		b.onclick = onClick;
	}

	private link(parent: HTMLElement, text: string, path: string) {
		const a = parent.createEl("a", { text, cls: "internal-link", href: path });
		a.onclick = (e) => {
			e.preventDefault();
			const file = this.app.vault.getAbstractFileByPath(path);
			if (file instanceof TFile) void this.app.workspace.getLeaf("split").openFile(file);
		};
	}
}
