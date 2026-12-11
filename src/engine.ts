// What the view needs from a story engine. Two implementations: DfrotzSession (a dfrotz process)
// and WasmSession (Bocfel compiled to WebAssembly). No Obsidian imports, so both are testable in Node.

import type { Prompt, StoryEvent } from "./storyParser";

export type { Prompt, StoryEvent };

export const AUTOSAVE_FILE = "autosave.qzl";

export type EngineId = "dfrotz" | "wasm";

export interface QuietResult {
	ok: boolean;
	/** Text the game printed, e.g. "Ok." — shown after a restore. */
	lines: string[];
	/** Set when the game asked something unexpected; its events were released to the player. */
	interrupted?: boolean;
}

export interface StoryInfo {
	/** Lower-case id from the file name ("Border Zone.z5" -> "borderzone"): names the save folder. */
	catalogId: string;
	/** Which game this is: found by release and serial when the catalogue knows it, else catalogId. */
	gameId: string;
	identifiedBy: "release" | "file";
	/** Z-machine version from the story header (Blorb included), or 0 if unreadable. */
	version: number;
	release?: number;
	serial?: string;
	fullScreen: boolean;
	verbs: { save: string; restore: string };
	/** The game takes RESTORE at its first prompt, before any ">" (Bureaucracy, Border Zone, Zork Zero). */
	restoresAtFirstPrompt: boolean;
}

export interface SessionEvents {
	onEvent: (event: StoryEvent) => void;
	onExit: (code: number | null, error?: string) => void;
}

export interface StorySession {
	readonly info: StoryInfo;
	/** The prompt the game is waiting at, if any. */
	readonly prompt: Prompt | undefined;
	readonly running: boolean;
	/** A hidden save or restore is in progress. */
	readonly busy: boolean;
	/** True when the game sits at its ordinary ">" prompt, so a SAVE or RESTORE can be typed. */
	readonly atCommandPrompt: boolean;
	/** True when a RESTORE can be typed now. */
	readonly canRestore: boolean;
	start(): void;
	/** Send a line (or a single key, when the game is waiting for one). */
	send(data: string): void;
	/** Save to the given file name without showing the exchange. Resolves ok:false if not possible. */
	quietSave(file?: string): Promise<QuietResult>;
	quietRestore(file?: string): Promise<QuietResult>;
	/** Resolves once no hidden save or restore is in progress (or after `ms`). */
	settled(ms?: number): Promise<void>;
	stop(): void;
}
