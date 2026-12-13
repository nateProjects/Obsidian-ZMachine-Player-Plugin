# Changelog

## 0.6.3

- README: install instructions now point to the community plugins directory, with BRAT as a way to try new versions first, and there is a short note on what the plugin accesses. No code changes.

## 0.6.2

- Needs Obsidian 1.13.1 or later (was 1.5.0): the settings page already used the newer settings API, and the story panel uses `revealLeaf`, so the old number was wrong. The pre-1.13 settings fallback is gone.
- Replacing a cover now uses Obsidian's file-deletion setting (`FileManager.trashFile`).
- Release files now carry build-provenance attestations, so you can verify they were built from this repository.

## 0.6.1

- Manifest description updated: the built-in engine is the default and dfrotz is optional. README: new intro and a library screenshot showing the free games.

## 0.6.0

- **Hints for free games.** Spider and Web, Photopia, Curses and Jigsaw now have hint books. Photopia's are scene by scene and free of story spoilers, Curses' and Jigsaw's go area by area and chapter by chapter. Savoir-Faire's hints are its author's own page on the IF Archive, converted to the same format when you click **Get hints** (the one case that goes online). Spider and Web's run from "what is going on?" through each puzzle to both endings, each with graded hints that end in the answer. They were written for this plugin, in original words, from the community's step-by-step solution to release 4, so they come with the plugin and need no download. **Get hints** on the library card (or the panel) writes them as the usual folded-callout note, and "Hints for here" works with them. More free games to follow.

## 0.5.1

- **Free games:** Slouching Towards Bedlam (Star C. Foster and Daniel Ravipinto, 2003) replaces Anchorhead, whose file the IF Archive restricts in some places.
- **Map fix:** a random background line under a room's name (Zork's "You hear in the distance the chirping of a song bird.") could be mistaken for a different room's description and split "Forest Path" into "Forest Path (2)". Such lines are now ignored when telling rooms apart. This was introduced in 0.5.0.
- **Library:** each card now shows **Hints available** / **Hints saved** and feelies as badges under the title, with a **Get hints** / **Open hints** button, instead of a word in the small print.

## 0.5.0

- **Free games.** **Add free games…** (a button in the library, and a command) offers ten well-loved Z-machine games that their authors give away: Photopia, Curses, Jigsaw, Spider and Web, Shade, Anchorhead, Savoir-Faire, Lost Pig, Endless, Nameless and Weird City Interloper. Each downloads from the IF Archive into your games folder only when you choose it, and nothing is bundled. Their covers can then be fetched like the Infocom ones. The IF Archive is closed to some countries, and Anchorhead's file is restricted from some places; the plugin says so and links the game's IFDB page.
- **Upper window.** The built-in engine now shows a game's own upper window: boxed epigraphs and quotes (Curses, Jigsaw, Photopia) and the extra rows menus use, as fixed-width text above the story. Before, only the status row was shown.
- **Which interpreter.** The tab's ⋯ menu shows which interpreter is running, hovering the status bar shows it, and a line at the start of each session says so.
- **Map: same-named rooms.** A room name reached by a new path with a clearly different description is now its own place ("Forest", "Forest (2)"), and paths already walked lead to the same place again. Rooms with identical names and descriptions (Zork's mazes) still share a card, because the game gives nothing else to tell them apart. Resuming a game starts the tracking afresh.
- **Map: dark rooms.** A move into the dark is drawn as a "Dark room", and the way out leaves from it, instead of breaking the chain of arrows.
- The library's "Create games folder" button no longer shows when the folder exists (however its capitals are typed), and appears or disappears as the folder is made or removed.

## 0.4.0

- **Built-in engine.** Z-Machine Player can now run games itself with Bocfel, a Z-machine interpreter compiled to WebAssembly (through emglken), so nothing else needs installing. It is the new default; the dfrotz engine stays as an option (Settings → Interpreter → Engine). Bocfel gives the real status line in every game and, unlike line-based dfrotz, supports timed input and the upper window.
- Saves are Quetzal either way: a game saved with one engine can be restored with the other, so switching engines keeps your autosaves.
- `main.js` grows from about 80 KB to 1.8 MB because the interpreter is inside it.
- **Games folder.** A new setting (Settings → Library → Games folder, default `Interactive Fiction/Games`) and a **Create games folder** button in the library (also a command) make a home for story files. The library still finds story files anywhere in the vault.
- **Cover art.** **Get cover** on a library card (or **Get missing covers** for all of them) downloads the game's cover from IFDB into the game's folder, only when you ask. Works for the Infocom games in the catalogue. Covers inside a Blorb file still take priority. No cover art is bundled.
- **Map labels:** longer commands no longer end up in the label: "go north", "walk to the north", "north then look" and "n. open door" all draw as "n", and a passage like "climb tree and look" is labelled "climb tree".
- **Long paragraphs flow again** with the dfrotz engine: rows that dfrotz had wrapped at 255 columns are joined back into one paragraph, so the view wraps them to its own width.
- Tests run the view against both engines, and check saves in both directions between them.

## 0.3.2

- Added the author to the plugin manifest.
- The automated tests now pass on both dfrotz 2.54 and 2.55 (they assumed 2.54's blank status line). The real-Obsidian checks above were still done with 2.54.
- README: BRAT install instructions and screenshots.

## 0.3.1

Tested in Obsidian 1.15.1 on Linux with dfrotz 2.54.

- **Hints.** "Get hints for this game" downloads the game's PRIZM InvisiClues from [dfabulich/infocom-hints-html](https://github.com/dfabulich/infocom-hints-html) (35 Infocom games) and writes `<game> hints.md`: questions grouped by area, each hint folded until clicked, the last marked as the answer. Nothing is downloaded until you ask. "Import hints from a file…" converts a JSON file you downloaded yourself, for offline use.
- **Hints for here.** The story panel lists hint questions that mention your current room or something you are carrying, and reveals them one hint at a time.
- **Feelies.** Each game has a `Feelies` folder and a `<game> feelies.md` note that shows every image and PDF in it, with links to the IF Archive's shipped documentation, the Infocom Gallery, and the game's own gallery and IFDB pages. The panel and library show how many feelies a game has.
- **Games recognised by release.** A catalogue of 164 releases of 34 Infocom games (from [the-infocom-files](https://github.com/the-infocom-files)) identifies a story file by the release and serial in its header, so renamed files get the right title, hints, links and game quirks. Save folders still follow the file name, so existing saves stay where they are.
- **Library:** IFDB and Infocom Gallery links, and whether hints and feelies are there.
- **Map cards show the room name once:** new rooms are text cards with the name as a link to the room note and the first sentence of the description. Cards made by 0.3.0 are left as they are.
- Game notes link to the hints and feelies notes.
- Fixed: an "already open in another tab" stand-in counted as the game's tab, so the library's Continue could jump to it instead of the game. Its "Go to that tab" button now also closes it.

## 0.3.0

Tested in Obsidian 1.15.1 on Linux with dfrotz 2.54.

- **Automatic map.** Each game gets a Canvas map (`Interactive Fiction/<game>/<game> map.canvas`) drawn as you play: a card per room, placed in the direction you went, and an arrow per passage labelled with the direction ("n") or the command ("climb tree"). Going back the other way makes the arrow two-headed ("n ↔ s"). Cards you move, colour or add stay where you put them. Open it from the tab's map button.
- **Room notes** (optional): a note per room with its first description, shown on the map cards and linked from the transcript and the story panel.
- **Story panel** in the right sidebar ("Open story panel"): your location, what you were carrying the last time you typed INVENTORY, and buttons for the map, notes, transcript, save and restore. It never types INVENTORY for you, because that uses a turn.
- **Game notes**: a notes file per game with a folded-callout template for hints you don't want to see yet.
- **Story library** (ribbon icon, "Open story library"): every story file in the vault with title, author, cover and blurb (from Blorb metadata, or bundled descriptions of the Infocom games), Z-machine version, when you last played and how many saves you have.
- **Transcripts**: room headings when you enter a room (replacing the game's own room-name line), and a choice of one note per game, one per session, or today's daily note.
- Blorb files (`.zblorb`) now report their Z-machine version, so warnings for full-screen and Version 6 games also work for them.
- Room notes, game notes and transcripts no longer start with a heading repeating the file name, which Obsidian already shows as the title.

## 0.2.0

Tested in Obsidian 1.15.1 on Linux with dfrotz 2.54.

- **Save and restore by name.** A Save button (and command) asks for a name, suggesting the room and time, and keeps a snapshot of the screen with each save. A Restore button lists every save for the game, newest first, with its time and room, and shows the end of that save's screen after restoring. If the game is busy asking a question, the save or restore waits for the next prompt.
- **One tab per game.** "Play a story file…" switches to a game that is already open. Opening the same file in a second tab shows "already open" with a button to go there, instead of a second game writing the same autosave.
- **Resume works for games that take RESTORE before their first ">"** (Bureaucracy, Border Zone, Zork Zero), using Infocom Arcade's list.
- **A bare Enter at SAVE's file name prompt no longer overwrites the autosave**: it saves under the game's own name instead.
- **Settings appear in Obsidian's settings search** (Obsidian 1.13+), are grouped under headings, and use folder pickers. Older Obsidian versions keep the previous settings page.
- The command box no longer runs under Obsidian's status bar.
- Follows Obsidian's plugin lint rules (`eslint-plugin-obsidianmd`): window timers, `activeDocument`, no `!important` in styles.
- Restored game tabs in the background start dfrotz only when you open them (Obsidian defers background tabs), so no "click to start" step is needed.

## 0.1.0

First version: plays Z-machine games through dfrotz in a tab, autosaves every turn, resumes on reopen, writes Markdown transcripts.
