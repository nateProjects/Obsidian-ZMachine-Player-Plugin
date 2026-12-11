declare module "emglken/build/bocfel.js" {
	interface BocfelModule {
		start(options: { arguments: string[]; Dialog: unknown; GlkOte: unknown }): void;
	}
	export default function Bocfel(options?: {
		wasmBinary?: Uint8Array;
		print?: (text: string) => void;
		printErr?: (text: string) => void;
	}): Promise<BocfelModule>;
}

declare module "emglken/build/bocfel.wasm" {
	const bytes: Uint8Array;
	export default bytes;
}
