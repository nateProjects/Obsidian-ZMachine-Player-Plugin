# Z-Machine Player for Obsidian

Play Zork and other Z-machine interactive fiction (Infocom games and modern Inform games) in an Obsidian tab, with map-making and hints (for games which support it). Saves and Markdown transcripts go into your vault.

Having grown up playing and loving text adventure games and having made a few myself, I thought it would be cool to be able to play them in Obsidian itself. Your boss will never know that you're exploring textual worlds while you're meant to be working!

Desktop only. Games run in a built-in interpreter ([Bocfel](https://github.com/garglk/garglk/tree/master/terps/bocfel), compiled to WebAssembly), so there's nothing else to install. If you'd rather use your own **dfrotz**, the line-based build of [Frotz](https://davidgriffith.gitlab.io/frotz/), pick it under Settings → Interpreter → Engine.

![A game of Zork I in an Obsidian tab, with the story panel beside it](images/2-game-and-story-panel.png)

![The same game in a dark theme](images/2.10-dark-theme.png)

## Install

Install the plugin and you're ready to play: the interpreter is built in.

### Install the plugin

**From the community plugins directory** ([listing](https://community.obsidian.md/plugins/z-machine-player)): this is the easy way, and Obsidian keeps it up to date.

1. Open Settings → Community plugins. If Restricted mode is on, turn it off.
2. Choose **Browse** and search for **Z-Machine Player**.
3. Choose **Install**, then **Enable**.

It needs Obsidian 1.13.1 or later, on desktop.

**To try a new version before it reaches the directory:** [BRAT](https://github.com/TfTHacker/obsidian42-brat) can install straight from this repository's releases. Add `https://github.com/nateProjects/Obsidian-ZMachine-Player-Plugin` with **BRAT: Add a beta plugin for testing**. (If you had it installed this way, remove it from BRAT before installing from the directory.)

**From a release by hand:** download `main.js`, `manifest.json` and `styles.css` and put them in `<vault>/.obsidian/plugins/z-machine-player/`.

**From source:** you'll need Node 22 or newer.

```sh
git clone <this repo>
cd Obsidian-ZMachine-Player-Plugin
npm install
npm run build
```

Then copy the three files the build leaves in the project root (`main.js`, `manifest.json`, `styles.css`) into `<vault>/.obsidian/plugins/z-machine-player/`. Reload Obsidian, and turn on **Z-Machine Player** under Settings → Community plugins.

### Optional: use dfrotz instead

The built-in engine is the default. If you'd rather run your own Frotz, install it, then choose **dfrotz** under Settings → Interpreter → Engine.

- **macOS:** `brew install frotz`
- **Debian/Ubuntu:** `sudo apt install frotz` (puts dfrotz at `/usr/games/dfrotz`)
- **Windows:** build dfrotz from the Frotz source, or run it through WSL, then set its path in the plugin settings.

Press **Test** next to "dfrotz path" to check it's found. Leave the path empty unless the test fails: the plugin looks in Homebrew's folder, `/usr/local/bin`, `/usr/bin`, `/usr/games` and `/snap/bin`, because Obsidian started from the Dock or Start menu often doesn't see your shell's `PATH`.

Saves are the same Quetzal files with either engine, so you can switch back and forth without losing a game.

## Play

Put story files (`.z1`–`.z8`, `.zblorb`, `.zlb`) anywhere in your vault and click one, pick one in the **Story library** (ribbon icon), or run **Play a story file…** from the command palette.

- Type commands at the bottom. Up and Down step through earlier commands.
- When the game wants a single key ("press any key"), the next key you press is sent.
- The bar at the top shows the game's status line, with score and moves. (With the dfrotz engine: dfrotz 2.54, the version Debian and Ubuntu ship, leaves the status line blank in Version 1–3 games such as Zork, so the plugin shows the room name it picks up from the text instead; Frotz 2.55 or later shows the real one.)
- **Start over** (the ↺ button, or the tab's ⋯ menu) begins a new game.
- Each game plays in one tab. "Play a story file…" switches to it if it is already open; opening the same file in a second tab offers to go to the first.

Bring your own story files. Infocom's games are still under copyright; Microsoft released Zork I–III under the MIT licence in 2025.

![The story library, with a card for each story file in the vault, here with the free games added](images/10-free-games-library.png)

## Saves and autosave

Each game gets a folder under `Interactive Fiction/Saves/<game>/`. The files are standard Quetzal saves, so Frotz, Gargoyle, Lectrote and Parchment can open them too.

- **Save game…** (💾 in the tab header, or the command) asks for a name, suggesting the room and the time. Each save keeps a snapshot of the screen beside it (`<name>.qzl.json`).
- **Restore a save…** (🕘 in the tab header, or the command) lists the game's saves, newest first, with their time and room. After restoring, the end of that save's screen is shown faded above a "Restored" line.
- If the game is in the middle of asking something, the save or restore waits for the next prompt that takes it.
- Typing `SAVE` and `RESTORE` at the prompt still works.

**Autosave** (on by default) keeps `autosave.qzl` up to date so an accidental close, an Obsidian update or a restart loses nothing:

- **Every turn** (default): saves quietly after each command. This is the safe choice, because Obsidian does not wait for plugins when the whole app quits.
- **When the tab closes**: saves when you close the tab or switch it to another file (up to 2.5 seconds).
- **Off**.

**Resume from autosave** (on by default) picks up where you left off when you reopen a game. The end of your last session is shown faded above a "Resumed from autosave" line. Use **Start over** for a new game; the old autosave is replaced after your first move.

The save exchange is hidden from the screen and the transcript. If a game answers SAVE in an unexpected way, autosave turns itself off for that game until you reopen it, and says so.

After an autosave, the game suggests `autosave.qzl` as the default name the next time you type SAVE. Pressing Enter there saves under the game's own name (`zork1.qzl`) instead, so the autosave is never overwritten by accident.

Bureaucracy, Border Zone and Zork Zero accept RESTORE only at their very first prompt, before any `>`; resuming handles that.

To delete saves, delete the files in the game's save folder. They show in Obsidian's file explorer if "Detect all file extensions" is on under Files and links.

![The restore list, showing each save with its time and room](images/4-restore-list.png)

## Maps, notes and the story panel

- **Map.** Each game gets a Canvas map at `Interactive Fiction/<game>/<game> map.canvas`, drawn as you play. Rooms are placed in the direction you went; arrows are labelled with the direction or the command ("climb tree"), and become two-headed ("n ↔ s") when you come back the other way. Move, colour or annotate cards freely: the plugin only adds new rooms and passages. Open it with the 🗺 button in the game tab.
- **Room notes** (off by default; Settings → Maps and notes): a note per room under `Interactive Fiction/<game>/Rooms/`, starting with the room's description. Map cards link to the note, and transcripts and the story panel link to it too.

  ![A room note, with the first description quoted](images/8-room-note.png)

- **Game notes**: the ✎ button opens `<game> notes.md`, with a section for puzzles and a folded hint callout you can copy.
- **Story panel** ("Open story panel" in the command palette): your location, what you carried the last time you typed INVENTORY, and buttons for the map, notes, transcript, save and restore. The panel never types INVENTORY for you: in most games that uses a turn.
- **Story library** (the library icon in the ribbon): every story file in your vault with its title, author, cover and blurb, when you last played and how many saves you have. Titles and covers come from Blorb files' own metadata; the Infocom games also get a short description. Cards for Infocom games and the free ones that have hints carry **Hints available** and **Hints saved** badges (with a **Get hints** / **Open hints** button) and a feelies count. **Get cover** downloads the box art from [IFDB](https://ifdb.org) into the game's folder (only when you ask; nothing is bundled), and **Get missing covers** does the lot.
- **Free games.** **Add free games…** (in the library, or the command palette) downloads eleven free Z-machine classics (Photopia, Curses, Jigsaw, Spider and Web, Shade, Slouching Towards Bedlam, Savoir-Faire, Lost Pig, Endless, Nameless and Weird City Interloper) from the IF Archive into your games folder. Each is fetched only when you choose it. The archive is closed to some countries; if a download fails, the notice points you to the game's IFDB page.
- **Games folder.** Story files can live anywhere in the vault. If you'd like one place for them, **Create games folder** (a button in the library, or a command) makes `Interactive Fiction/Games`; change the name under Settings → Library.

Rooms are recognised by the game's room headings (a short title line such as "West of House"), or by the status line with Frotz 2.55+. Rooms that share a name are told apart when their descriptions clearly differ or you reach them by a new path ("Forest", "Forest (2)"); rooms with identical names and descriptions, such as Zork's mazes, share one card. A move into the dark is drawn as a "Dark room".

![The Canvas map drawn while playing Zork I](images/5-map.png)

## Hints and feelies

- **Get hints for this game** (command palette, the story panel's Hints button, or the tab's ⋯ menu) downloads that game's PRIZM InvisiClues from [infocom-hints-html](https://github.com/dfabulich/infocom-hints-html) and writes `Interactive Fiction/<game>/<game> hints.md`. Questions are grouped by area; each question and each hint stays folded until you click it, and the last hint is the answer. Hint books exist for 35 Infocom games, and four of the free games (Spider and Web, Photopia, Curses and Jigsaw) have one written for this plugin, which ships with it and needs no download. Savoir-Faire's comes from its author's own hint page on the IF Archive, fetched when you ask.
- **Import hints from a file…** does the same from a hint-book JSON file you put in your vault, without going online.
- The story panel's **Hints for here** lists questions that mention the room you are in or something you carry, and reveals one hint at a time.
- **Feelies**: put scans, photos or PDFs of a game's feelies and manual in `Interactive Fiction/<game>/Feelies/`. **Open feelies** shows them all in `<game> feelies.md`, with links to where to find them (the IF Archive's shipped documentation, the Infocom Gallery, the game's IFDB page). Some games ask copy-protection questions answered in the feelies.

The hint books and feelies are Activision's copyright, so the plugin includes neither.

**Network use:** the plugin goes online only when you ask: "Get hints" fetches one file from `raw.githubusercontent.com` (or, for Savoir-Faire, one page from `ifarchive.org`), "Get cover" fetches one record and one picture from `ifdb.org`, and "Add free games" fetches the games you choose from `ifarchive.org`. Everything else works offline.

**What the plugin accesses:** Obsidian's review flags three things, so here is what each is for.
- *Files outside the vault API (Node `fs`):* the story file and your save files are read from, and saves written to, disk paths inside your vault folder, because the game engines work with real files. Nothing outside the vault is touched, apart from the dfrotz path you set.
- *Shell commands (`child_process`):* only with the optional dfrotz engine, which runs your own dfrotz program, and for the **Test** button next to its path. The built-in engine runs no external programs. This is why the plugin is desktop only.
- *Listing the vault's files:* the library scans for story files (`.z3`, `.z5`, `.z8`, `.zblorb` and so on), and the hint importer lists `.json` files, so you can pick one. File contents are read only for the games you open and the hint file you choose.

Infocom games are recognised by the release and serial number inside the story file (164 releases of 34 games), so a renamed file still gets the right title, hints and links.

![A feelies note](images/7-feelies-note.png)

## Transcripts

With **Write transcripts** on, your commands are written in bold and each room you enter gets a heading (a link to its room note when room notes are on). Choose where turns go under Settings → Transcripts:

- **One note per game** (default): `Interactive Fiction/Transcripts/<game> transcript.md`, with a heading for each session.
- **One note per session**: a new note each time you open the game.
- **Daily note**: today's daily note, under a heading with the game and the time. Needs the Daily notes core plugin; without it, the plugin falls back to one note per game and says so.

Open the transcript from the tab's 📄 button.

![A transcript note, with room headings as links and commands in bold](images/9-transcript.png)

## Syncing between devices

Story files and saves are not Markdown, so:

- **Obsidian Sync** copies them only if **Sync all other types** is on (Settings → Sync → Selective sync). Turn it on on **each** device.
- **iCloud, Dropbox, OneDrive, Syncthing, Git** copy them like any other file.
- Play a game on **one device at a time**. Each device's autosave replaces the other's.
- Phones and tablets can sync and read saves and transcripts, but cannot play yet: the plugin is desktop-only for now.

## Games that only partly work

Version 6 games (Zork Zero, Shogun, Journey, Arthur) show text only. Beyond Zork, Border Zone, Bureaucracy and Seastalker use full-screen menus or real-time input. The built-in engine runs timed input and shows a game's upper window (boxed quotes, menu rows) as fixed-width text above the story, but it doesn't redraw a whole screen in place, so those games are only partly playable. The plugin warns when you open one of these. Running on phones and tablets is planned.

## Development

```sh
npm install
npm run build          # typecheck + main.js
npm run lint           # Obsidian's plugin guidelines (eslint-plugin-obsidianmd)
npm test               # runs both engines against Zork I (tests/fixtures)
DFROTZ=/path/to/dfrotz npm test
```

`npm test` also needs dfrotz installed, to test the dfrotz engine and the saves shared between the two (it fails with "Could not find dfrotz" otherwise). `npm run dev` rebuilds `main.js` on every change.

`node scripts/build-infocom-catalog.mjs` rebuilds `src/data/infocomCatalog.ts` from the-infocom-files (needs git and github.com).

`tests/fixtures/fake-dfrotz.cjs` imitates dfrotz's output for game behaviour we cannot ship a story file for (a first prompt that takes RESTORE).

**Releases:** `npm version 0.3.2` (for example) updates `package.json`, `manifest.json` and `versions.json`; add a `## 0.3.2` section to CHANGELOG.md, then push the tag (`git push origin 0.3.2`). The Release workflow lints, builds, tests with dfrotz, and attaches `main.js`, `manifest.json` and `styles.css` to a GitHub release, using the changelog section as notes.

The tests drive both the dfrotz session and the Obsidian view (with a small mock of the Obsidian API in jsdom).

## Credits

The built-in engine is [Bocfel](https://github.com/garglk/garglk/tree/master/terps/bocfel) by Chris Spiegel, compiled to WebAssembly by [emglken](https://github.com/curiousdannii/emglken) (both MIT). The dfrotz output parser is ported from [Infocom Arcade](https://github.com/hodgemann/infocom-arcade) (Apache-2.0). See NOTICE.
