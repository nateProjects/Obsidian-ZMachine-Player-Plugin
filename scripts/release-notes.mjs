// Prints the CHANGELOG.md section for one version: node scripts/release-notes.mjs 0.2.0
import { readFileSync } from "node:fs";

const version = process.argv[2];
const text = readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8");
const start = text.indexOf(`## ${version}`);
if (start < 0) {
	console.log(`Release ${version}`);
} else {
	const rest = text.slice(start).split("\n").slice(1).join("\n");
	const end = rest.search(/^## /m);
	console.log((end < 0 ? rest : rest.slice(0, end)).trim());
}
