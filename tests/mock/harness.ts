import { StoryView } from "../../src/view";
import { listSaves, saveFileName } from "../../src/saves";
export { listSaves, saveFileName };
export { Notice } from "obsidian";
import { DEFAULT_SETTINGS } from "../../src/settings";
import { TFile, Vault, setRequestUrl } from "obsidian";
export { setRequestUrl };
export function makeView(base: string, settings: any = {}) {
  const opened: string[] = [];
  const app = { vault: new Vault(base), workspace: { getLeavesOfType: () => [], setActiveLeaf() {}, getLeaf: () => ({ openFile: async (f: TFile) => { opened.push(f.path); } }) } };
  const plugin = { settings: { ...DEFAULT_SETTINGS, engine: process.env.ZMP_ENGINE || "dfrotz", ...settings }, openSettings() {}, leafPlaying: () => undefined, storyChanged() {} };
  const view = new StoryView({ app, detach() {} } as any, plugin as any);
  return { view, plugin, opened, file: (p: string) => new TFile(p) };
}
