// Which game a story file is, from the release and serial in its header, so that a renamed file
// ("ZORK1.DAT", "z1.z3") is still recognised. No Obsidian imports, so it is tested in Node.

import { CatalogGame, INFOCOM_CATALOG } from "./data/infocomCatalog";

export interface GameIdentity {
	/** Our game id ("zork1"), or the file-name id when the release is not in the catalogue. */
	id: string;
	/** How it was found: by release and serial, or only from the file name. */
	by: "release" | "file";
	catalog?: CatalogGame;
}

let index: Map<string, string> | undefined;

function releaseIndex() {
	if (!index) {
		index = new Map();
		for (const [id, game] of Object.entries(INFOCOM_CATALOG)) {
			for (const r of game.releases) if (r.serial) index.set(`${r.release}/${r.serial}`, id);
		}
	}
	return index;
}

/** "Border Zone.z5" → "borderzone": the id used for save folders, and the fallback identity. */
export const fileGameId = (baseName: string) => baseName.toLowerCase().replace(/[^a-z0-9-]/g, "");

export function identifyStory(header: { release?: number; serial?: string }, baseName: string): GameIdentity {
	const byRelease = header.release !== undefined && header.serial ? releaseIndex().get(`${header.release}/${header.serial}`) : undefined;
	if (byRelease) return { id: byRelease, by: "release", catalog: INFOCOM_CATALOG[byRelease] };
	const id = fileGameId(baseName);
	return { id, by: "file", catalog: INFOCOM_CATALOG[id] };
}

export const ifdbUrl = (game?: CatalogGame) => (game?.ifdb ? `https://ifdb.org/viewgame?id=${game.ifdb}` : undefined);
