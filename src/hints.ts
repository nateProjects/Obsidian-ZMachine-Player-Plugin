// InvisiClues-style hints: the PRIZM hint books, as scraped to JSON by dfabulich/infocom-hints-html,
// turned into Obsidian callouts that reveal one hint at a time. The hints are Activision's copyright
// and are never bundled: they are fetched or imported only when the player asks.
// No Obsidian imports, so it is tested in Node.

export const HINTS_REPO = "https://github.com/dfabulich/infocom-hints-html";
const RAW = "https://raw.githubusercontent.com/dfabulich/infocom-hints-html/main/scraped-json";

/** Our game id → the hint book's file name in that repo. */
export const HINT_FILES: Record<string, string> = {
	amfv: "amfv", arthur: "arthur", ballyhoo: "ballyhoo", beyondzork: "beyondzo", borderzone: "borderzo",
	bureaucracy: "bureaucr", cutthroats: "cutthroa", deadline: "deadline", enchanter: "enchante",
	hitchhikersguide: "hhgg", "hitchhikersguide-gold": "hhgg", hollywoodhijinx: "hollywoo", infidel: "infidel",
	leathergoddesses: "lgop", "leathergoddesses-gold": "lgop", lurkinghorror: "lurking", moonmist: "moonmist",
	nordandbert: "nordandb", planetfall: "planetfa", "planetfall-gold": "planetfa", plunderedhearts: "plundere",
	seastalker: "seastalk", sherlock: "sherlock", shogun: "shogun", sorcerer: "sorcerer", spellbreaker: "spellbre",
	starcross: "starcros", stationfall: "stationf", suspect: "suspect", suspended: "suspende", trinity: "trinity",
	wishbringer: "wishbrin", "wishbringer-gold": "wishbrin", witness: "witness", zorkzero: "zork0",
	zork1: "zork1", "zork1-gold": "zork1", zork2: "zork2", zork3: "zork3", ztuu: "ztuu",
};

export const hintsUrl = (gameId: string) => (HINT_FILES[gameId] ? `${RAW}/${HINT_FILES[gameId]}.json` : undefined);

interface HintNode {
	type: "menu" | "page" | "hints" | "items";
	title: string;
	children?: { title: string; child: HintNode }[];
	content?: string;
	hints?: string[];
}

const ENTITIES: Record<string, string> = { "&gt;": ">", "&lt;": "<", "&amp;": "&", "&quot;": '"', "&#39;": "'", "&nbsp;": " " };

/** The hint books' small subset of HTML → Markdown. */
export function htmlToMarkdown(html: string): string {
	return html
		.replace(/<pre>([\s\S]*?)<\/pre>/g, (_, t: string) => "\n```\n" + t + "\n```\n")
		.replace(/<\/?b>/g, "**")
		.replace(/<\/?(em|i)>/g, "*")
		.replace(/<li>/g, "\n- ")
		.replace(/<\/(p|div)>|<br\s*\/?>/g, "\n")
		.replace(/<[^>]+>/g, "")
		.replace(/&[a-z#0-9]+;/g, (e) => ENTITIES[e] ?? e)
		.replace(/[ \t]+\n/g, "\n")
		.replace(/\n{3,}/g, "\n\n")
		.trim();
}

const quote = (text: string, depth: number) =>
	text.split("\n").map((l) => ">".repeat(depth) + (l ? " " + l : "")).join("\n");

/** A hint book (parsed JSON) → the Markdown of `<game> hints.md`. */
export function hintsToMarkdown(book: HintNode, source: string): string {
	if (!book || book.type !== "menu" || !Array.isArray(book.children)) throw new Error("This is not a hint book in the infocom-hints-html format.");
	const out: string[] = [
		`Hints from the PRIZM InvisiClues for ${book.title}, via [infocom-hints-html](${HINTS_REPO}) (${source}).`,
		"Each question and each hint stays folded until you click it; the last hint is the answer.",
		"",
	];
	const walk = (node: HintNode, depth: number) => {
		if (node.type === "page") {
			if (/^about/i.test(node.title)) return;
			out.push(quote(`[!info]- ${node.title}\n${htmlToMarkdown(node.content ?? "")}`, 1), "");
		} else if (node.type === "menu") {
			out.push(`${"#".repeat(Math.min(depth, 6))} ${node.title.trim()}`, "");
			for (const c of node.children ?? []) walk(c.child, depth + 1);
		} else if (node.type === "hints") {
			const hints = node.hints ?? [];
			const parts = [`[!question]- ${htmlToMarkdown(node.title).replace(/\n+/g, " ")}`];
			hints.forEach((h, i) => {
				const label = `Hint ${i + 1}${i === hints.length - 1 && hints.length > 1 ? " (answer)" : ""}`;
				parts.push("", quote(`[!tip]- ${label}\n${htmlToMarkdown(h)}`, 1));
			});
			out.push(quote(parts.join("\n"), 1), "");
		} else if (node.type === "items") {
			out.push(quote(`[!abstract]- ${node.title}\n${htmlToMarkdown(node.content ?? "")}`, 1), "");
		}
	};
	for (const c of book.children) walk(c.child, 2);
	return out.join("\n");
}

/** Hints written for this plugin (original wording) for the free games, bundled and used offline. */
export interface BundledHintBook {
	title: string;
	/** Where the facts came from, shown at the top of the note. */
	credit: string;
	sections: { title: string; questions: { q: string; hints: string[] }[] }[];
}

/** A bundled hint book → the same Markdown as a downloaded one, so the panel and "hints for here" work alike. */
export function bundledHintsToMarkdown(book: BundledHintBook): string {
	const out: string[] = [
		`Hints for ${book.title}, written for Z-Machine Player. ${book.credit}`,
		"Each question and each hint stays folded until you click it; the last hint is the answer.",
		"",
	];
	for (const section of book.sections) {
		out.push(`## ${section.title}`, "");
		for (const { q, hints } of section.questions) {
			const parts = [`[!question]- ${q}`];
			hints.forEach((h, i) => {
				const label = `Hint ${i + 1}${i === hints.length - 1 && hints.length > 1 ? " (answer)" : ""}`;
				parts.push("", quote(`[!tip]- ${label}\n${h}`, 1));
			});
			out.push(quote(parts.join("\n"), 1), "");
		}
	}
	return out.join("\n");
}

/** Hint pages published on the web by their authors: fetched only when the player asks, never bundled. */
export const REMOTE_HINTS: Record<string, { title: string; url: string; credit: string }> = {
	"savoir-faire": {
		title: "Savoir-Faire",
		url: "https://ifarchive.org/if-archive/solutions/SavoirFaireInvisiHints.html",
		credit: "Hints written by the game's author, Emily Short, downloaded from the IF Archive.",
	},
};

/**
 * Reads an author's hint page in the usual InvisiClues-style HTML: an h2 for each section, a bold line
 * for each question and the hints in the lines that follow (hidden in white-on-white on the page).
 */
export function parseHintsHtml(html: string, title: string, credit: string): BundledHintBook {
	const text = (h: string) =>
		htmlToMarkdown(h).replace(/\s+/g, " ").trim();
	const sections: BundledHintBook["sections"] = [];
	const body = html.slice(Math.max(0, html.search(/<h2/i)));
	for (const chunk of body.split(/<h2[^>]*>/i).slice(1)) {
		const end = chunk.search(/<\/h2>/i);
		const heading = text(chunk.slice(0, end));
		const questions: { q: string; hints: string[] }[] = [];
		const re = /<b>([\s\S]*?)<\/b>|<font[^>]*>([\s\S]*?)<\/font>/gi;
		let m: RegExpExecArray | null;
		while ((m = re.exec(chunk.slice(end)))) {
			if (m[1] !== undefined) {
				const q = text(m[1]);
				if (q) questions.push({ q, hints: [] });
			} else if (questions.length) {
				const h = text(m[2]);
				if (h) questions[questions.length - 1].hints.push(h);
			}
		}
		const usable = questions.filter((q) => q.hints.length);
		if (heading && usable.length) sections.push({ title: heading, questions: usable });
	}
	return { title, credit, sections };
}

export interface HintQuestion {
	section: string;
	question: string;
	hints: string[];
}

/** Reads questions back out of a hints note (also one the player has edited or written). */
export function parseHintsMarkdown(markdown: string): HintQuestion[] {
	const questions: HintQuestion[] = [];
	let section = "";
	let current: HintQuestion | undefined;
	let hint: string[] | undefined;
	const endHint = () => {
		if (current && hint) current.hints.push(hint.join("\n").trim());
		hint = undefined;
	};
	for (const line of markdown.split("\n")) {
		const heading = /^#{1,6}\s+(.*)$/.exec(line);
		const q = /^>\s*\[!question\][-+]?\s*(.*)$/.exec(line);
		const h = /^>\s*>\s*\[!\w+\][-+]?\s*(.*)$/.exec(line);
		const body = /^>\s*>\s?(.*)$/.exec(line);
		if (heading) {
			endHint();
			current = undefined;
			section = heading[1].trim();
		} else if (q) {
			endHint();
			current = { section, question: q[1].trim(), hints: [] };
			questions.push(current);
		} else if (h && current) {
			endHint();
			hint = [];
		} else if (body && hint) {
			hint.push(body[1]);
		} else if (!line.startsWith(">")) {
			endHint();
			current = undefined;
		}
	}
	endHint();
	return questions;
}

const STOP = new Set(["a", "an", "the", "some", "of", "with", "and", "small", "large"]);

/** The noun of an inventory line: "A brass lantern (providing light)" → "lantern". */
export function itemNoun(item: string): string | undefined {
	const words = item
		.toLowerCase()
		.replace(/\(.*?\)|[^a-z\s-]/g, " ")
		.split(/\s+/)
		.filter((w) => w && !STOP.has(w));
	const noun = words[words.length - 1];
	return noun && noun.length >= 3 ? noun : undefined;
}

/**
 * Questions about where the player is or what they carry. Hint books are grouped by area, not
 * room, so this matches the room's name and the carried items' nouns in the question or section.
 */
export function hintsForHere(questions: HintQuestion[], room?: string, inventory: string[] = []): HintQuestion[] {
	const terms = [room?.toLowerCase(), ...inventory.map(itemNoun)].filter((t): t is string => Boolean(t));
	if (!terms.length) return [];
	const matches = (text: string) => terms.some((t) => new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}s?\\b`, "i").test(text));
	return questions.filter((q) => matches(q.question) || (room && matches(q.section) && q.section.toLowerCase().includes(room.toLowerCase())));
}
