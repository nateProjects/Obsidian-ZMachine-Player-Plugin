// Minimal stand-in for the Obsidian API, enough to drive StoryView in Node with jsdom.
import { mkdirSync, appendFileSync, writeFileSync, existsSync, readFileSync, statSync, readdirSync } from "fs";
import { dirname, join } from "path";

const proto = (globalThis as any).HTMLElement.prototype;
function createEl(this: HTMLElement, tag: string, o: any = {}) {
  const el = document.createElement(tag);
  if (o.cls) el.className = o.cls;
  if (o.text !== undefined) el.textContent = o.text;
  for (const [k, v] of Object.entries(o.attr ?? {})) el.setAttribute(k, String(v));
  this.appendChild(el);
  return el;
}
Object.assign(proto, {
  createEl,
  createDiv(o: any) { return createEl.call(this, "div", o); },
  createSpan(o: any) { return createEl.call(this, "span", o); },
  empty() { this.replaceChildren(); },
  setText(t: string) { this.textContent = t; },
  addClass(c: string) { this.classList.add(c); },
  hide() { this.style.display = "none"; },
  show() { this.style.display = ""; },
  toggle(on: boolean) { this.style.display = on ? "" : "none"; },
  setAttr(k: string, v: string) { this.setAttribute(k, v); },
});
import moment from "moment";
(globalThis as any).window.moment = moment;

export class TFile {
  stat = { mtime: 0 };
  constructor(public path: string) {}
  get name() { return this.path.split("/").pop()!; }
  get basename() { return this.path.split("/").pop()!.replace(/\.[^.]+$/, ""); }
  get extension() { return this.path.split(".").pop()!; }
}
export class FileSystemAdapter {
  constructor(private base: string) {}
  getBasePath() { return this.base; }
  getFullPath(p: string) { return join(this.base, p); }
}
export class Vault {
  adapter: FileSystemAdapter;
  constructor(public base: string) { this.adapter = new FileSystemAdapter(base); }
  getAbstractFileByPath(p: string): TFile | TFolder | null {
    const full = join(this.base, p);
    if (!existsSync(full)) return null;
    const st = statSync(full);
    if (st.isDirectory()) return new TFolder(p, this);
    const f = new TFile(p); f.stat.mtime = st.mtimeMs; return f;
  }
  getFiles() { return [] as TFile[]; }
  async modify(f: TFile, data: string) { writeFileSync(join(this.base, f.path), data); }
  async createFolder(p: string) { mkdirSync(join(this.base, p), { recursive: true }); }
  async create(p: string, data: string) { mkdirSync(dirname(join(this.base, p)), { recursive: true }); writeFileSync(join(this.base, p), data); return new TFile(p); }
  async append(f: TFile, data: string) { appendFileSync(join(this.base, f.path), data); }
  async process(f: TFile, fn: (text: string) => string) { const p = join(this.base, f.path); const out = fn(readFileSync(p, "utf8")); writeFileSync(p, out); return out; }
  async read(f: TFile) { return readFileSync(join(this.base, f.path), "utf8"); }
  async readBinary(f: TFile) { const b = readFileSync(join(this.base, f.path)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }
}
export class TFolder {
  constructor(public path: string, private vault: Vault) {}
  get children() { return readdirSync(join(this.vault.base, this.path)).map((n) => this.vault.getAbstractFileByPath(`${this.path}/${n}`)!); }
}
export let requestUrlHandler: (url: string) => unknown = () => { throw new Error("offline"); };
export function setRequestUrl(fn: (url: string) => unknown) { requestUrlHandler = fn; }
export async function requestUrl(opts: { url: string }) { return { json: requestUrlHandler(opts.url) }; }
export class Component { unload() {} load() {} addChild<T>(c: T) { return c; } }
export const MarkdownRenderer = { render: async (_app: unknown, text: string, el: HTMLElement) => { el.textContent = text; } };
export class Notice { static last = ""; constructor(m: string) { Notice.last = m; } }
export class FileView {
  file: TFile | null = null;
  allowNoFile = true;
  contentEl: HTMLElement;
  app: any;
  constructor(public leaf: any) { this.app = leaf.app; this.contentEl = document.createElement("div"); document.body.appendChild(this.contentEl); }
  addAction() {}
  registerDomEvent(el: HTMLElement, type: string, cb: any) { el.addEventListener(type, cb); }
  onPaneMenu() {}
}
export class Menu {}
export class ItemView { constructor(public leaf: any) {} }
export const debounce = (fn: () => void) => fn;
export class WorkspaceLeaf {}
export class Plugin {}
export class PluginSettingTab {}
export class Setting {}
export class FuzzySuggestModal {}
export class Modal { constructor(public app: any) {} open() {} close() {} }
export class SuggestModal extends Modal {}
export const normalizePath = (p: string) => p;
export const setIcon = () => {};
