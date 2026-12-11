import esbuild from "esbuild";
import { builtinModules } from "node:module";

const builtins = [...builtinModules, ...builtinModules.map((m) => `node:${m}`)];

const mode = process.argv[2];

// Bocfel (WebAssembly, MIT) is bundled into main.js: the .wasm file becomes bytes in the bundle.
// Emscripten's loader mentions import.meta.url, which has no meaning in a CommonJS bundle.
const wasmBuild = {
	banner: { js: "/* Z-Machine Player. Bundles Bocfel (MIT, Copyright 2009-2025 Chris Spiegel) and emglken (MIT, Copyright 2020 Dannii Willis). See NOTICE. */" },
	loader: { ".wasm": "binary" },
	define: { "import.meta.url": JSON.stringify("file:///z-machine-player/main.js") },
	logOverride: { "empty-import-meta": "silent" },
};

if (mode === "test") {
	// The dfrotz session has no Obsidian imports, so tests run it directly in Node.
	await esbuild.build({
		entryPoints: ["src/session.ts"],
		bundle: true,
		platform: "node",
		format: "cjs",
		target: "es2020",
		outfile: "tests/build/session.cjs",
		...wasmBuild,
		logLevel: "warning",
	});
	// The view, with Obsidian replaced by a small mock (tests/mock/obsidian.ts).
	await esbuild.build({
		entryPoints: ["tests/mock/harness.ts"],
		bundle: true,
		platform: "node",
		format: "cjs",
		target: "es2020",
		outfile: "tests/build/view.cjs",
		alias: { obsidian: "./tests/mock/obsidian.ts" },
		...wasmBuild,
		logLevel: "warning",
	});
	process.exit(0);
}

const prod = mode === "production";

const context = await esbuild.context({
	entryPoints: ["src/main.ts"],
	bundle: true,
	external: [
		"obsidian",
		"electron",
		"@codemirror/*",
		"@lezer/*",
		...builtins,
	],
	format: "cjs",
	target: "es2020",
	logLevel: "info",
	sourcemap: prod ? false : "inline",
	treeShaking: true,
	outfile: "main.js",
	minify: prod,
	...wasmBuild,
});

if (prod) {
	await context.rebuild();
	process.exit(0);
} else {
	await context.watch();
}
