import { App, Modal, Notice, normalizePath, requestUrl } from "obsidian";
import { FREE_GAMES, FreeGame, freeGameIfdbUrl, freeGameUrl, looksLikeStory } from "./freeGames";

/** Pick some free games to download into the games folder. Downloads happen only when asked. */
export class FreeGamesModal extends Modal {
	constructor(
		app: App,
		private folder: string,
		private have: (game: FreeGame) => boolean,
		private ensureFolder: () => Promise<void>,
		private added: () => void,
	) {
		super(app);
	}

	onOpen() {
		this.titleEl.setText("Add free games");
		this.render();
	}

	private render() {
		const { contentEl } = this;
		contentEl.empty();
		contentEl.createEl("p", {
			cls: "zmp-free-intro",
			text:
				`These are given away by their authors. Each is downloaded from the IF Archive into “${this.folder}” ` +
				"only when you choose it; nothing is bundled with the plugin.",
		});
		const missing = FREE_GAMES.filter((g) => !this.have(g));
		if (missing.length > 1) {
			const all = contentEl.createEl("button", { text: `Add all ${missing.length}`, cls: "mod-cta" });
			all.onclick = () => void this.addAll(missing, all);
		}
		const list = contentEl.createDiv({ cls: "zmp-free-list" });
		for (const game of FREE_GAMES) {
			const row = list.createDiv({ cls: "zmp-free-row" });
			const text = row.createDiv({ cls: "zmp-free-text" });
			text.createDiv({ cls: "zmp-free-title", text: `${game.title} · ${game.author}, ${game.year}` });
			text.createDiv({ cls: "zmp-free-blurb", text: game.blurb });
			text.createEl("a", { text: "IFDB", href: freeGameIfdbUrl(game), cls: "external-link" });
			if (this.have(game)) {
				row.createSpan({ cls: "zmp-free-have", text: "In your vault" });
			} else {
				const add = row.createEl("button", { text: "Add" });
				add.onclick = () => {
					add.disabled = true;
					add.setText("Adding…");
					void this.download(game).then((ok) => (ok ? this.render() : (add.disabled = false, add.setText("Add"))));
				};
			}
		}
	}

	private async addAll(games: FreeGame[], button: HTMLButtonElement) {
		button.disabled = true;
		let done = 0;
		for (const [i, game] of games.entries()) {
			button.setText(`Adding… ${i + 1}/${games.length}`);
			if (await this.download(game, true)) done++;
		}
		new Notice(`Added ${done} of ${games.length} games to “${this.folder}”.`);
		this.render();
	}

	private async download(game: FreeGame, quiet = false): Promise<boolean> {
		const say = (text: string) => !quiet && new Notice(text, 10000);
		try {
			const bytes = new Uint8Array((await requestUrl({ url: freeGameUrl(game) })).arrayBuffer);
			if (!looksLikeStory(bytes)) {
				say(`${game.title}: the IF Archive did not send a story file. Try IFDB's page for it instead.`);
				return false;
			}
			await this.ensureFolder();
			const path = normalizePath(`${this.folder}/${game.file}`);
			if (!this.app.vault.getAbstractFileByPath(path)) await this.app.vault.createBinary(path, bytes.buffer);
			this.added();
			if (!quiet) new Notice(`Added ${game.title}. Find it in the story library.`);
			return true;
		} catch (e) {
			say(
				`Could not download ${game.title}: ${(e as Error).message}. ` +
					"The IF Archive is unavailable in some countries; IFDB's page for the game lists other places to get it.",
			);
			return false;
		}
	}
}
