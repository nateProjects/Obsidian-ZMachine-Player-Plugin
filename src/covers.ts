// Cover art from IFDB, fetched only when the player asks. No Obsidian imports, so it is tested in Node.

export const ifdbRecordUrl = (ifdbId: string) => `https://ifdb.org/viewgame?id=${encodeURIComponent(ifdbId)}&json`;

/** The cover image address in an IFDB game record, if it has one (and stays on ifdb.org). */
export function coverUrlFrom(record: unknown): string | undefined {
	const url = (record as { ifdb?: { coverart?: { url?: unknown } } } | undefined)?.ifdb?.coverart?.url;
	return typeof url === "string" && /^https:\/\/ifdb\.org\//.test(url) ? url : undefined;
}

/** File extension from the image's first bytes, or undefined if it is not a picture we can show. */
export function imageExtension(bytes: Uint8Array): "png" | "jpg" | "gif" | "webp" | undefined {
	const at = (...values: number[]) => values.every((v, i) => bytes[i] === v);
	if (at(0x89, 0x50, 0x4e, 0x47)) return "png";
	if (at(0xff, 0xd8, 0xff)) return "jpg";
	if (at(0x47, 0x49, 0x46, 0x38)) return "gif";
	if (at(0x52, 0x49, 0x46, 0x46) && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return "webp";
	return undefined;
}
