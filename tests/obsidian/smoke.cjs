// End-to-end check in a running Obsidian (see README.md in this folder).
const { chromium } = require("playwright-core");
const { mkdirSync } = require("fs");
const { join } = require("path");

const shots = join(__dirname, "shots");
mkdirSync(shots, { recursive: true });
const active = ".workspace-leaf.mod-active";
// Activate the game tab through the API: clicking a narrow tab header can hit its close button.
const focusGame = (page) =>
  page.evaluate(() => {
    const leaf = app.workspace.getLeavesOfType("z-machine-story").find((l) => l.view.isPlaying !== false);
    if (leaf) app.workspace.setActiveLeaf(leaf, { focus: true });
  });
const logText = (page) => page.evaluate(() => document.querySelector(".workspace-leaf.mod-active .zmp-log")?.innerText ?? "");

(async () => {
  const browser = await chromium.connectOverCDP("http://localhost:9222");
  const page = browser.contexts().flatMap((c) => c.pages()).find((p) => p.url().includes("index.html"));
  const trust = page.locator("button:has-text('Trust author and enable plugins')");
  if (await trust.count()) await trust.click();
  await page.waitForTimeout(1000);
  const loaded = await page.evaluate(() => !!app.plugins.plugins["z-machine-player"]);
  if (!loaded) throw new Error("plugin did not load");

  // Open Zork from the file explorer and play.
  const games = page.locator('.nav-folder-title:has-text("Games")');
  if (await page.locator('.nav-file-title:has-text("zork1")').count() === 0) await games.click();
  await page.locator('.nav-file-title:has-text("zork1")').click();
  await page.waitForFunction(() => /West of House|Resumed/.test(document.querySelector(".workspace-leaf.mod-active .zmp-log")?.textContent || ""), null, { timeout: 10000 });
  const input = page.locator(`${active} .zmp-input`);
  for (const cmd of ["open mailbox", "take leaflet", "north"]) {
    await input.fill(cmd);
    await input.press("Enter");
    await page.waitForTimeout(400);
  }
  if (!/North of House/.test(await logText(page))) throw new Error("did not reach North of House");
  await page.screenshot({ path: join(shots, "play.png") });

  // Named save, move, restore.
  await page.locator(`${active} .view-action[aria-label="Save game…"]`).click();
  await page.locator(".modal .zmp-save-name").fill("Smoke test");
  await page.locator(".modal .zmp-save-name").press("Enter");
  await page.waitForFunction(() => /Saved “Smoke test”/.test(document.querySelector(".workspace-leaf.mod-active .zmp-log").textContent));
  await input.fill("east");
  await input.press("Enter");
  await page.waitForTimeout(500);
  await page.locator(`${active} .view-action[aria-label="Restore a save…"]`).click();
  await page.locator('.prompt .zmp-save-item:has-text("Smoke test")').click();
  await page.waitForFunction(() => /Restored “Smoke test”/.test(document.querySelector(".workspace-leaf.mod-active .zmp-log").textContent));
  await page.screenshot({ path: join(shots, "restored.png") });

  // One tab per game.
  await page.evaluate(async () => app.workspace.getLeaf("tab").setViewState({ type: "empty", active: true }));
  await page.locator('.nav-file-title:has-text("zork1")').click();
  await page.waitForTimeout(800);
  if (!/already open/.test(await logText(page))) throw new Error("second tab did not say 'already open'");
  await page.locator(`${active} button:has-text('Go to that tab')`).click();

  // Library, story panel, map (0.3).
  await page.evaluate(() => app.commands.executeCommandById("z-machine-player:open-library"));
  await page.waitForSelector(".zmp-library-card");
  await page.screenshot({ path: join(shots, "library.png") });
  await page.locator('.zmp-library-card:has-text("Games/zork1.z3") button').click();
  await page.evaluate(() => app.commands.executeCommandById("z-machine-player:open-panel"));
  await focusGame(page);
  for (const cmd of ["n", "i"]) {
    await page.locator(`${active} .zmp-input`).fill(cmd);
    await page.locator(`${active} .zmp-input`).press("Enter");
    await page.waitForTimeout(500);
  }
  const panel = await page.evaluate(() => document.querySelector(".zmp-panel")?.innerText ?? "");
  if (!/Inventory/i.test(panel) || !/leaflet/i.test(panel)) throw new Error(`story panel missing inventory: ${panel}`);
  const map = await page.evaluate(() => app.vault.getAbstractFileByPath("Interactive Fiction/zork1/zork1 map.canvas") !== null);
  if (!map) throw new Error("no map canvas written");
  await page.locator(`${active} .view-action[aria-label="Open map"]`).click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: join(shots, "map.png") });

  // Feelies note (0.3.1); hints need network, so they are checked only with ONLINE=1.
  await focusGame(page);
  await page.evaluate(() => app.commands.executeCommandById("z-machine-player:open-feelies"));
  await page.waitForTimeout(1000);
  const feelies = await page.evaluate(() => app.vault.getAbstractFileByPath("Interactive Fiction/zork1/zork1 feelies.md") !== null);
  if (!feelies) throw new Error("no feelies note");
  if (process.env.ONLINE) {
    await focusGame(page);
    await page.evaluate(() => app.commands.executeCommandById("z-machine-player:get-hints"));
    await page.waitForFunction(() => app.vault.getAbstractFileByPath("Interactive Fiction/zork1/zork1 hints.md"), null, { timeout: 20000 });
  }

  console.log("Smoke test passed. Screenshots in", shots);
  await browser.close();
})().catch((e) => {
  console.error("Smoke test FAILED:", e.message);
  process.exit(1);
});
