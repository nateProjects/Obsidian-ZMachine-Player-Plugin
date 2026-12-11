// Reads what a library needs from a story file: the Z-machine header, and from a Blorb file
// (.zblorb) its iFiction metadata and cover picture. No Obsidian imports, so it is tested in Node.

export interface StoryMetadata {
	format: "zcode" | "blorb" | "unknown";
	/** Z-machine version, 1–8, or 0 if unknown. */
	version: number;
	release?: number;
	serial?: string;
	title?: string;
	author?: string;
	headline?: string;
	description?: string;
	firstPublished?: string;
	ifid?: string;
	cover?: { mime: "image/png" | "image/jpeg"; data: Uint8Array<ArrayBuffer> };
}

const fourCC = (b: Uint8Array, at: number) => String.fromCharCode(b[at], b[at + 1], b[at + 2], b[at + 3]);
const u32 = (b: Uint8Array, at: number) => ((b[at] << 24) | (b[at + 1] << 16) | (b[at + 2] << 8) | b[at + 3]) >>> 0;

function zcodeHeader(b: Uint8Array): Pick<StoryMetadata, "version" | "release" | "serial"> {
	if (b.length < 0x18 || b[0] < 1 || b[0] > 8) return { version: 0 };
	const serial = String.fromCharCode(...b.subarray(0x12, 0x18));
	return { version: b[0], release: (b[2] << 8) | b[3], serial: /^[0-9A-Za-z]{6}$/.test(serial) ? serial : undefined };
}

function xmlText(xml: string, tag: string): string | undefined {
	const m = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, "i").exec(xml);
	if (!m) return undefined;
	const text = m[1]
		.replace(/<br\s*\/?>/gi, "\n")
		.replace(/<[^>]+>/g, "")
		.replace(/&lt;/g, "<")
		.replace(/&gt;/g, ">")
		.replace(/&quot;/g, '"')
		.replace(/&apos;/g, "'")
		.replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
		.replace(/&amp;/g, "&")
		.trim();
	return text || undefined;
}

/** iFiction XML (the Treaty of Babel format) → the fields a library shows. */
export function parseIFiction(xml: string): Partial<StoryMetadata> {
	const bib = /<bibliographic>([\s\S]*?)<\/bibliographic>/i.exec(xml)?.[1] ?? xml;
	return {
		title: xmlText(bib, "title"),
		author: xmlText(bib, "author"),
		headline: xmlText(bib, "headline"),
		description: xmlText(bib, "description"),
		firstPublished: xmlText(bib, "firstpublished"),
		ifid: xmlText(xml, "ifid"),
	};
}

export function readStoryMetadata(bytes: Uint8Array): StoryMetadata {
	if (bytes.length >= 12 && fourCC(bytes, 0) === "FORM" && fourCC(bytes, 8) === "IFRS") {
		const meta: StoryMetadata = { format: "blorb", version: 0 };
		const chunks = new Map<number, { type: string; start: number; length: number }>();
		let coverNumber: number | undefined;
		const picts = new Map<number, number>(); // picture number → chunk offset
		const end = Math.min(bytes.length, 8 + u32(bytes, 4));
		for (let at = 12; at + 8 <= end; ) {
			const type = fourCC(bytes, at);
			const length = u32(bytes, at + 4);
			const start = at + 8;
			if (start + length > bytes.length) break;
			chunks.set(at, { type, start, length });
			const data = bytes.subarray(start, start + length);
			if (type === "ZCOD") Object.assign(meta, zcodeHeader(data));
			else if (type === "IFmd") Object.assign(meta, parseIFiction(new TextDecoder().decode(data)));
			else if (type === "Fspc" && length >= 4) coverNumber = u32(data, 0);
			else if (type === "RIdx") {
				const count = u32(data, 0);
				for (let i = 0; i < count && 4 + i * 12 + 12 <= length; i++) {
					const e = 4 + i * 12;
					if (fourCC(data, e) === "Pict") picts.set(u32(data, e + 4), u32(data, e + 8));
				}
			}
			at = start + length + (length % 2);
		}
		if (coverNumber !== undefined) {
			const chunk = chunks.get(picts.get(coverNumber) ?? -1);
			if (chunk && (chunk.type === "PNG " || chunk.type === "JPEG")) {
				meta.cover = {
					mime: chunk.type === "PNG " ? "image/png" : "image/jpeg",
					data: bytes.slice(chunk.start, chunk.start + chunk.length),
				};
			}
		}
		return meta;
	}
	const header = zcodeHeader(bytes);
	return { format: header.version ? "zcode" : "unknown", ...header };
}
