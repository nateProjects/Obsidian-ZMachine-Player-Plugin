# Testing in real Obsidian (Linux, no screen needed)

These scripts run the plugin inside a real Obsidian on a virtual display and drive it with
Playwright over Chrome DevTools. Used for 0.2.0 against Obsidian 1.15.1.

```sh
sudo apt-get install -y xvfb frotz          # plus GTK/NSS libraries Electron needs
# Download Obsidian-<version>.AppImage from github.com/obsidianmd/obsidian-releases, then:
./Obsidian-*.AppImage --appimage-extract     # gives ./squashfs-root/obsidian
npm install --no-save playwright-core
OBSIDIAN=./squashfs-root/obsidian tests/obsidian/setup-vault.sh   # test vault + plugin + config
OBSIDIAN=./squashfs-root/obsidian tests/obsidian/start.sh         # Obsidian on display :99, CDP on :9222
node tests/obsidian/smoke.cjs                                     # plays, saves, restores, one-tab check
```

- On first open, Obsidian asks whether to trust the vault's plugins; `smoke.cjs` answers it.
- Obsidian updates itself on first start (it downloads a newer app package from GitHub), so
  restart once with `start.sh` to test the current version.
- Screenshots go to `tests/obsidian/shots/`.
- Since 1.15, Settings open in a separate window, a second page in the CDP target list.
