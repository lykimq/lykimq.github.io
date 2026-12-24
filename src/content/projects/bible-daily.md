---
updated: 2026-12-24
---

Bible Fieldbook is an offline Android Bible reader. I built it between 26 November and 23 December 2026, in 493 commits, and it is in closed testing on Google Play, open to invited testers only. This page is how it is built and why I made the choices I made; some are not the best choices in general, only the ones that fit me and this app. What the app does, with clips, is in the [user guide](/projects/bible-daily/guide/).

## Why Android and Kotlin

I have no Mac and I do not use an iPhone, so I could not build or test an iOS app. I picked one platform, Android, and tested on an emulator and on my own phone.

I wrote it in Kotlin with Jetpack Compose because I had never written either. React Native or Expo would have built the same code for Android, iOS and the web, and I knew that when I chose. I wanted to learn the platform's own language and UI toolkit, and with one platform in reach, a cross-platform layer would have bought me nothing I could test.

The data side is Python, which I know well. It runs only on my machine and never ships.

## How it fits together

The app needs no network: it has no account, no server and no Internet permission. So everything it shows is built ahead of time on my machine and packed into the APK. Figure 1 shows the two build steps and what reaches the phone:

![Public sources go through two Python build steps into web.db and a map file, which the Android app packs and copies to storage on first use](../../assets/projects/bible-daily/data-flow.svg)

**Figure 1: From public sources to the app.** Two Python steps make the database and the base map (tiles, style and fonts) that the app bundles; on the phone nothing is downloaded.

- Marks: blue boxes are data or programs; arrows show what each step reads; the dashed box is the user's own database, which no build step touches.

`web.db` is one SQLite file of 33 MB with the World English Bible (WEB), 3067 people, 1285 places, 501 events, 416 quotations and the dictionary. The base map is a 52 MB [PMTiles](https://docs.protomaps.com/pmtiles/) file: tiles of one region in one file, read by byte range. Your own notes live in a second database, `user.db`, which no update touches.

## The data pipeline

`bibledb.build` reads the sources, applies patches, maps verse numbers, writes a temporary database, runs its checks and only then renames it into place, so a failed build never leaves a half-written `web.db`. A few rules keep the data honest:

- The verse text stays as the source has it. Paragraph breaks and the words of Jesus are stored beside the text as positions, never by editing it.
- A mistake in a source is fixed only by a patch file that names the exact text, must match once and gives a reason. Psalm 119 in the French text writes verse 115 as "11 5"; one patch rewrites that string as "115" and names the typo as its reason.
- Verse numbers are anchored to the King James Version. A table lists the verses a translation numbers differently: the WEB prints at Romans 14:24-26 what the KJV numbers 16:25-27, and those three verses are the whole table for the WEB.
- Places come only from OpenBible.info, and people and events only from Theographic. A place with no coordinates shows as "Location unknown", never a guess.
- The base map is cut from the OpenFreeMap planet archive with `pmtiles extract`, never fetched tile by tile, as their terms ask. It has three tiers: the whole Bible world at zoom 0-6, the Near East at 7-8, and Israel and its neighbours at 9-11.
- SQLite full-text search does not fold `Đ` into `D`, so the text is folded before it is indexed and the query is folded the same way.

Each source, with its URL, date, checksum and the licence where one was found, is listed in a sources file in the repository, and the app's Sources screen credits each one.

## The app

Figure 2 shows the layers of the app, top to bottom:

![Screens and widgets call repository interfaces, implemented with Room over web.db and user.db and with shared preferences for settings](../../assets/projects/bible-daily/app-layers.svg)

**Figure 2: Layers of the app.** UI code never touches a database; it asks a repository interface, and Hilt supplies the class behind it: Room for the two databases, shared preferences for settings and reading progress.

- Marks: an arrow points from a layer to the one it depends on; the classes in `core/data` implement the interfaces of `core/domain`.

The rules that need care, such as an age shown only when both dates follow the same chronology, live in plain Kotlin in `core/domain`, where unit tests reach them without a device. The home screen widgets use the same repositories as the screens, so they read the same prayers and the same last chapter read as the app.

Both databases use Room on its bundled SQLite driver, which gives the same SQLite with FTS5 on Android 8 and on Android 14. Room's own "create from asset" cannot be combined with that driver, so the app copies `web.db` itself and keeps its checksum beside it: the copy runs again only when the checksum changes. Python writes the schema and Kotlin reads it, so a test compares the Python schema with the one Room exports; a mismatch fails the Python tests, not the app at start.

The map is MapLibre, with the bundled base map. MapLibre 13.0.2 reads PMTiles only from a file, not from the APK, so the map file is copied to storage on first use and takes its 52 MB twice.

## Decisions and trade-offs

Table 1 lists the choices a reader is most likely to question:

**Table 1: Decisions, why I made them, and what they cost.**

| Decision | Why | Cost |
| :--- | :--- | :--- |
| One translation (WEB) bundled | Public domain; the French text has no licence text and the Vietnamese one needs written permission | No other languages in the app |
| Everything offline, no account | Nothing to run or secure; notes leave the phone only in a backup or export the user makes, or in Android's own backup if it is on | A 33 MB database and a 52 MB map in the app; no sync between phones |
| Notes in a separate `user.db` | `web.db` is replaced whole on every data update | Two databases to open and test |
| No Room migrations while in testing | The app is unreleased; code for old formats would be dead on release | Testers uninstall and reinstall when the `user.db` schema changes |
| Kotlin 2.0.0 kept for now | The app builds and passes its checks on it | MapLibre, the rich text editor and biometric are pinned to their last releases for Kotlin 2.0, and billing uses its Java library |
| Base map cut from one archive | The OpenFreeMap terms forbid fetching tiles one by one | Map tiles stop at zoom 11 around Israel, 8 in the Near East and 6 elsewhere |

## Project structure

One repository holds both sides:

```text
src/bibledb/   Python: USFM parser, schema, build, verify, places, people and events, dictionary, base map
tests/         pytest
data/          sources list, canon, patches, versification (committed); downloads (not committed)
app/           Android app: ui/ (screens by feature), core/domain, core/data, core/di
build/         generated databases and base map (not committed)
docs/          privacy policy; sources and renders of the drawings
```

The pipeline is 6276 lines of Python in 33 files; the app, without its tests, is 296 Kotlin files under `app/app/src/main`, 35,741 lines.

## Tests and checks

Each side has one command that must exit 0 before a change is done:

```bash
uv run ruff check && uv run basedpyright && uv run pytest   # Python: lint, types, 335 tests in 24 files
make verify                                                  # app/: Android lint, 466 unit tests in 87 files, debug APK
make verify-run                                              # app/: install on a device, start, check for a crash
```

There are also 96 instrumented tests in 11 files that run on a device, for the databases, backups and navigation among others. The data build checks itself too: it stops when a patch does not match exactly once, or when a KJV verse has no place in the translation and is not on the list of known gaps.

Tests catch what I thought to test. Wrong values that look fine on screen took another kind of check, described next.

## Working with Claude

I built the app with [Claude Code](https://code.claude.com/): it planned, wrote and checked the code with me. How I make it check its own work is a [post of its own](/blog/claude-config/); here is how that played out on this project.

Each larger feature (the redesign, the prayer tracker, the pictures and seasons) started as a plan file with a checklist; as each step was done, its line was ticked, mostly with its commit.

Rules live in the repository and load by path: the data rules when Claude opens a file under `src/`, `data/` or `tests/`, the app rules for `app/`, and the decided look of the screens for the UI folders. A choice I made once, such as how dates name their chronology, is written there and not argued again.

After each change Claude runs the checks above, a review of the diff, and for a visible change, the app on the emulator, driven by a script that taps, types and takes screenshots. The clips in the user guide were recorded the same way.

The best bug finder was a separate tester agent that uses the app the way a reader does and checks each shown value against what a reader knows. Its first find was "Ephraim, aged 1737" on John 11: an age with no upper bound, for a person with no death year. It has recorded 23 bugs so far, 22 of them fixed. Each bug's kind goes into a list of bug classes (8 so far, such as "same name, other thing", where the town of Ephraim was linked to the man), and Claude reads that list before writing new code.

## Changes

- 2026-12-23, 0.3.4: namesakes told apart on era pages; wrong stops taken off the journeys of Abraham, Lot and Philip; misprinted references in dictionary articles fixed.
- 2026-12-22, 0.3.3: every verse of a quoted Old Testament range shown on its card; a shared ancestor drawn once per row of a family tree; people who made no journey left out of Journeys.
- 2026-12-21, 0.3.2: verses about a tribe, land or town no longer listed under the person of that name; chapter ages kept within a person's life.
- 2026-12-15, 0.3.0 and 0.3.1: first closed test release; four home screen widgets.
- 2026-12-12, 0.2.0: optional tips through Google Play.
