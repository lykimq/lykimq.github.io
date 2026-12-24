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
- A mistake in a source is fixed only by a patch file that names the exact text, must match once and gives a reason. One dictionary article cites Acts 26:3 where it means Acts 26:31, the verse where Felix, Festus and Agrippa agree Paul has done nothing worthy of death; one patch rewrites that reference and says so.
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

## Reading and searching the text

The reader never changes the verse text. Each verse comes from `web.db` with its marks (where a paragraph or a poetry line starts, where the words of Jesus begin and end), and the screen builds paragraphs or one verse per line and the red letters from those marks. A layout switch in Settings only draws the same rows another way.

Search uses SQLite's full-text index (FTS5) over the verses. FTS5 ignores case and accents but keeps `Đ` apart from `D`, so the build folds `Đ` into `D` before indexing, and the app folds what the reader types the same way before it asks. The index keeps no copy of the text, only the words; the verse itself comes from the verse table.

## Notes, prayers and backups

Everything the reader writes lives in `user.db`, in nine tables plus the note search index: notes, the passages a note is about, folders, tags, the tag of each note, links from a note to a person, place or other note, photos, the days a prayer was ticked, and highlights.

- A note's passage is stored in KJV verse numbers, together with a copy of the verse text and the translation it came from. The note still points at the right verses if the bundled text or its numbering changes.
- The body is HTML from the rich text editor. The creation time is stored with the time zone the note was written in, so "On this day" and the writing streak count the day where the note was written, not where the phone is now.
- A deleted note goes to the trash first (a date on the row), so a slip can be undone.
- Photos are files in the app's storage, named in a table; a file that no row names is removed.
- Notes have a search index of their own, with no English word stemming, because notes may be in any language.
- A prayer is a note with a status (Praying, Waiting, Answered, Surrendered). Each tick adds a row with the calendar day; the calendar and the "Prayers today" widget count those days, and also the days of sheet rows that link to the prayer.

A backup is a zip with `backup.json`, which restore reads, a `notes.html` copy that a person can read in a browser without the app, and the photos. The JSON carries a format name and version, and restore refuses any other version instead of guessing. Restore also caps the sizes it accepts, so a damaged or hostile zip cannot fill the phone.

## The offline map

The map is MapLibre, the open map library, drawing the bundled base map. The style file that ships with the app points at the tiles inside the APK; when the map first opens, the app rewrites that address to the copy in its storage, because MapLibre 13.0.2 reads PMTiles only from a file. That copy is why the 52 MB map takes its size twice.

- The map opens over 28-43 E and 30-38 N, from the Nile delta to Mesopotamia.
- Tiles stop at zoom 11 around Israel; MapLibre may enlarge them up to zoom 13, and the camera is held back where no tiles exist, so a pinch never shows a blank map.
- A pin is full or hollow by the weight of OpenBible's evidence for the location, with a cutoff I chose. A place with no coordinates gets no pin, only "Location unknown" and a list of its own.
- A journey draws its route under the pins and a moving dot over them. The camera follows the dot at one scale per leg, so both ends of a leg stay in view. The route is straight lines between stops, and the screen says so, because the sources give the stops, not the roads.

## People: ages, family trees and relations

People and events come from Theographic, whose dates follow one of two chronologies, F. N. Jones or T. Atwood. Every date on screen names the one it follows (only the year a book was written has none), and an age is shown only when the birth and the event follow the same one, since the two disagree. On the lifespans chart and in a chapter's list of people, a person with no death year lives until their last dated event; the "Ephraim, aged 1737" bug described below was an age with no such end.

The family tree is built in the app from stored relations (father, mother, spouse, brother or sister and a few more), with children and spouses in the order the Bible first names them. "Related to..." finds the shortest path between two people through parents, children and spouses, a breadth-first search over that graph. Brothers and sisters are not steps on purpose: through James, a brother of Jesus, the search would make Jesus a son of Joseph, which Matthew 1:16 does not say.

The app also remembers, per person, the tab left open and the verses opened from their page, so a reader working through Abraham's 277 verses picks up where they stopped. That record stays on the phone and is not in backups.

## Decisions and trade-offs

Table 1 lists the choices a reader is most likely to question:

**Table 1: Decisions, why I made them, and what they cost.**

| Decision | Why | Cost |
| :--- | :--- | :--- |
| One translation (WEB) bundled | Public domain; the name "World English Bible" may be used while the text is unchanged | No other languages in the app |
| Everything offline, no account | Nothing to run or secure; notes leave the phone only in a backup or export the user makes, or in Android's own backup if it is on | A 33 MB database and a 52 MB map in the app; no sync between phones |
| Notes in a separate `user.db` | `web.db` is replaced whole on every data update | Two databases to open and test |
| No Room migrations while in testing | The app is unreleased; code for old formats would be dead on release | Testers uninstall and reinstall when the `user.db` schema changes |
| Kotlin 2.0.0 kept for now | The app builds and passes its checks on it | MapLibre, the rich text editor and biometric are pinned to their last releases for Kotlin 2.0, and billing uses its Java library |
| Base map cut from one archive | The OpenFreeMap terms forbid fetching tiles one by one | Map tiles stop at zoom 11 around Israel, 8 in the Near East and 6 elsewhere |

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
