---
title: How I make Claude Code check its own work, and when I make it stop
description: How claude-config keeps AI-written code planned, small, tested and reviewed, so I can review it and know how far to trust it, and why every review has a fixed number of rounds.
date: 2026-12-24
tags: [claude-code, tooling]
---

I write code with Claude Code every day. Over time I packaged the way I work into [claude-config](https://github.com/lykimq/claude-config): eleven plugins and a starter `~/.claude` config. This post explains why I set it up this way, how each part works, and why I limit how many times Claude may review its own work. It is for developers who already use an AI coding agent and want to review, understand and trust the code it writes, without the session running forever. The [README](https://github.com/lykimq/claude-config#readme) has the full reference.

<details>
<summary>Contents</summary>

- [What goes wrong with AI-written code](#what-goes-wrong-with-ai-written-code)
- [What the setup is for](#what-the-setup-is-for)
- [A plan before any code or test](#a-plan-before-any-code-or-test)
- [Scripts for the limits that must hold](#scripts-for-the-limits-that-must-hold)
- [One check before every hand-off](#one-check-before-every-hand-off)
- [Reviewers that cannot edit](#reviewers-that-cannot-edit)
- [Why I limit the number of reviews](#why-i-limit-the-number-of-reviews)
- [Rules that stay short](#rules-that-stay-short)
- [A tester that uses the app](#a-tester-that-uses-the-app)
- [Tester or reviewer: what each one catches](#tester-or-reviewer-what-each-one-catches)
- [One setup, many languages](#one-setup-many-languages)
- [How I want the code written](#how-i-want-the-code-written)
- [Research that quotes its sources](#research-that-quotes-its-sources)
- [Writing docs without repeating](#writing-docs-without-repeating)
- [Keeping a record of mistakes](#keeping-a-record-of-mistakes)
- [When it is worth it](#when-it-is-worth-it)
- [What is inside](#what-is-inside)
- [Install](#install)
- [Change it to fit your work](#change-it-to-fit-your-work)
- [Use it with other agents](#use-it-with-other-agents)

</details>

## What goes wrong with AI-written code

An AI agent writes code faster than I can review it. That speed is the problem as much as the gain:

- Volume: one request can produce hundreds of lines across many files. I can review a small diff line by line. A large one I can only skim, and a series of large ones I cannot review at all.
- Tests without a guide: asked to "add tests", an agent writes tests that pass. A test written after the code, by the same reasoning, often checks what the code does rather than what it should do, so it passes even when the code is wrong.
- No proof it works: the code compiles and looks right, but nobody ran the checks, so nobody knows.
- Design drift: without a plan, each change solves the problem in front of it. The same logic appears twice, helpers pile up, and the design gets harder to follow with every session.

And three things kept happening in my own sessions:

- Claude said "done" when the work was not done. The tests had not run, or a step was skipped.
- Claude agreed with itself. When I asked it to review code it had just written, it accepted the same reasoning that had produced the code.
- Claude sometimes ignored a rule in `CLAUDE.md`, the instruction file Claude Code loads at the start of every session.

More rules in `CLAUDE.md` did not stop all three, so I added reviewers that cannot edit and hooks for the limits that must hold.

## What the setup is for

The goal of claude-config is code that was written by AI and that I can still review, understand and trust, and know how far I can trust it. Concretely, every change that reaches me should be:

- planned: I approved what it does and how before any code was written;
- small enough to check, one step at a time;
- well designed and readable: one copy of each piece of logic, no dead code, comments that say why;
- tested by tests that fail without the change, so they test something;
- reviewed by someone other than the writer;
- reported with the commands that ran, their output, and what was not verified.

To get there, I split the jobs. Claude writes the code. Reviewers that cannot edit check it, a second AI from another vendor reads the risky parts, a tester uses the finished feature, and scripts enforce the few limits that must always hold. The sections below take these one by one.

## A plan before any code or test

Most of the control happens before the first line of code. For a large task (more than about 3 files or 100 changed lines, a change to shared code or a public interface, or several separate behaviours), my rules tell Claude to switch to Plan mode, a Claude Code mode where it can read the code but not edit it. There it writes a plan: the steps in order, the files each one touches, the check that proves each step, and what could go wrong.

For a complex plan, or one that commits the project to a design, Codex CLI (OpenAI) and Antigravity (Google) read the draft in parallel through `/delegate:delegate` and list its weak points and missing cases before I approve it. Since a run sends the repository to them, a hook asks me first, unless I have agreed to all runs. If the idea itself is still loose, `/interview-me:interview-me` asks me questions until I can say what I will build and what I will not.

Only after I approve does Claude write code, and then in small steps, each with the command that proves it, run before the next step. A small step that fails points to its cause; a large one hides it. The plan file records what is done, the commit of each step, the decisions made and what is still missing, so a new session can pick up from it.

I review the design once, in the plan, and then each small diff against it.

## Scripts for the limits that must hold

A rule in `CLAUDE.md` is text. Claude reads it, and it can decide the rule does not apply this time. A hook is different: it is a script that Claude Code runs on its own, before a command, after an edit or when Claude tries to stop, and it can refuse.

So the limits I never want broken are hooks:

- `git-safety` checks every shell command. It denies push, rebase, amend, `--no-verify`, `git add .`, changes to the commit author, and commands that delete work (`clean`, `checkout`, `branch -D`, `stash drop`). It asks me about git and gh calls it does not know. Its own tests run it on sample commands.
- A Stop hook runs when Claude tries to end its turn. If Claude edited code and did not run the check described in the next section, the hook sends it back.
- `comment-limit` blocks comment blocks over two lines in Python and Kotlin.

The rest of my guidance stays as rules. When a rule turns out to have no exceptions, I move it into a hook or a deny rule (a permission setting that refuses a command before it runs).

## One check before every hand-off

`/verify:verify-change` is a skill, a written procedure Claude follows step by step. It runs after every code change and ends in commands and their output:

1. Project checks: formatter, linter, type checker and tests, as the project's `CLAUDE.md` or build files name them.
2. A readability pass with `/simplify`, a command built into Claude Code.
3. Tests: a new test must fail without the change. A test that passes either way proves nothing.
4. A code review of the final diff with `/code-review`, also built in.
5. Extra checks when the diff needs them: performance for a hot loop, a security review for input, files or network, a real run for something a user sees, and doc checks for docs.

At the end, Claude gives me a table with one row per step: the command and its exit code, or the findings. The last line, `verify-change: done`, is written only when no step failed or was skipped without a reason. The Stop hook looks for that exact line.

## Reviewers that cannot edit

The review and audit agents (security, design, code, tests, docs, performance) have no Edit or Write tool. With `git-safety` installed, a hook also denies shell writes from them. A reviewer reports a finding, and the code stays as it was until Claude, the writer, fixes it.

Each reviewer gets the code and the spec, not Claude's conclusion, because a reviewer handed the conclusion tends to confirm it.

For the same reason, I ask a second vendor on the parts where a shared blind spot costs the most. Codex CLI (OpenAI) and Antigravity (Google) review my plans and the ranked guesses after two failed bug fixes. Codex CLI also reviews diffs that touch security. The `/delegate:delegate` skill writes a short task description (a brief) for the other tool, runs it in a copy of the repository and collects its answer. Their findings are leads: Claude opens the cited line before acting on any of them.

## Why I limit the number of reviews

A review always finds something. After Claude fixed the findings of a review, the next review found new ones, often about a rare input that would almost never happen, or a sentence that could read a little better. Claude fixed those too, and the round after found more. The session kept going, the diff grew, and each round cost time and tokens without making the change any safer.

So I split the findings into two kinds. A must-fix finding is one that would make the change wrong or unsafe to accept, and Claude fixes it before the commit:

- In code: it makes a project check fail, breaks the behaviour the change adds on an input Claude can name, or opens a security hole in the changed lines.
- In docs: the text says something its source does not, gives a wrong number or command, has a broken link, breaks a content rule of the project, or could harm a reader who follows it.

Everything else (style, a smoother sentence, a bug in code the change did not touch, a problem with no concrete failing input) is listed in the report with its level and left alone. I read the list and pick by number what I want fixed.

Then every step gets a fixed budget, written in a guide that Claude reads before its first review:

- Code gets at most 2 review rounds. Claude reviews, fixes every must-fix finding in one batch, then reviews only that fix, once. If the second round still finds a must-fix finding, Claude stops and asks me.
- Docs and content get 1 review round. After the must-fix findings are fixed, only the checks run again (links, sources, quotes), not another reviewer.
- If the first review finds nothing that must be fixed, the review ends there.

Figure 1 shows the path a code change takes.

![Flow from writing a change through checks and at most two review rounds to a commit or a question to me](../../assets/blog/claude-config/review-budget.svg)

**Figure 1: How a code change is checked.** A change gets at most two review rounds; after that, Claude stops and asks me instead of reviewing again.

- Marks: square boxes are steps, rounded boxes are yes or no questions, the dashed box is where the other findings go.

A finished step is closed. Later steps do not review it again unless I give feedback on it or a check fails there. Without that rule, every new step would reopen the old ones.

## Rules that stay short

`CLAUDE.md` stays in the context for the whole session, so each line costs tokens on every turn, and a long file buries the rules that matter. My global file stays under 50 lines. Detail lives in files that load only when needed:

```text
~/.claude/CLAUDE.md          global rules, under 50 lines, every session
~/.claude/rules/*.md         code, python, rust, ocaml, kotlin, docs: load only when a matching file opens
~/.claude/guides/*.md        read on demand, such as which agent to use and when a step is done
<project>/CLAUDE.md          the project's facts, commands and checks
```

Each rule is written so that a command or a file check can verify it. When I give Claude the same instruction twice, it becomes one line in `CLAUDE.md`. `/config-audit:config-audit`, which can also run on a weekly timer, checks the size of each file and looks for duplicates, contradictions and broken references across rules, agents, skills and memory.

## A tester that uses the app

The tester came from a bug that no test and no review caught. In my Bible app, a chapter's People list showed "Ephraim, aged 1737". The data had linked the town Ephraim of John 11:54 to Joseph's son, and nothing put an upper bound on an age. Only someone looking at the screen would see that no person is 1737 years old.

So I added `/qa:explore <feature>`. It hands a finished feature to the `explorer` agent, which works like a human tester in three steps, cheapest first (Figure 2):

1. Probes: it reruns the feature's saved scripts in `.claude/qa/probes/`. Each script prints nothing when all is fine, so a clean rerun costs almost nothing to read.
2. Sweep: it computes every value the feature's screens would show, for every item and not only the one on screen, and checks each value against plausibility oracles. An oracle is a simple test of whether a value makes sense: a range (for example, an age between 0 and 150), the kind of thing a name refers to (a person, not a town), an order, an empty or duplicated label. A sweep that finds a bug is saved as a new probe.
3. UI walk: on an emulator or a phone, through `/android-ui:android-ui`, it does what a user would do, tries the edge cases and the ways in from other features, and takes a screenshot to confirm what it found.

![Flow of the tester through probes, sweep and UI walk, and how a bug it finds reaches the next code review](../../assets/blog/claude-config/qa-tester.svg)

**Figure 2: How the tester checks a finished feature.** Each bug it finds becomes a row in `bugs.md`, and its bug class (a one-line pattern of that kind of bug, kept in `classes.md`) goes to every later code review.

- Marks: square boxes are steps, the dashed box is a probe saved for the next run.

The tester never fixes anything. It writes one row per bug in `.claude/qa/bugs.md` and one line per bug class in `.claude/qa/classes.md`, and a hook keeps its Edit and Write calls inside `.claude/qa/`, while `git-safety` blocks its shell writes. I decide what gets fixed. The bug classes then work as a memory: `/verify:verify-change` gives them to its code review, so new code is checked against the bugs this project has already had.

## Tester or reviewer: what each one catches

A reviewer and a tester look at different things, so each catches bugs the other misses. Table 1 compares them.

**Table 1: Reviewer and tester side by side.**

| | Reviewer (`/code-review`, auditors) | Tester (`/qa:explore`) |
| :--- | :--- | :--- |
| Looks at | the diff: the lines that changed | the running feature and every value it shows |
| Asks | is this code correct for the inputs it handles? | does what the user sees make sense? |
| Catches | a wrong condition, a missing check, a security hole | a wrong value from correct code, such as an age of 1737 from bad data |
| When | after every code change | when a feature is finished or a change touches what it shows |
| Leaves behind | findings in the report | rows in `bugs.md`, saved probes, bug classes for later reviews |

The Ephraim bug shows the difference: the wrong link was in the data, so it showed only on the screen.

## One setup, many languages

The global `CLAUDE.md` never names a tool. It says "the formatter, linter, type checker and tests pass", and each language rule and each project's own `CLAUDE.md` say which commands those are. That is why the same global file works in a Python, Rust, OCaml or Kotlin repository.

What Claude knows about a language comes from a rule that loads only when a file of that language opens. Figure 3 shows what happens when Claude opens a Python file, and where the check commands come from at hand-off.

![Rules loaded for a Python file, and the order in which verify-change finds the check commands](../../assets/blog/claude-config/languages.svg)

**Figure 3: Rules and check commands for a Python file.** Only the Python rule loads with the general ones, so a Kotlin session never carries the Rust rules.

- Marks: square boxes are files or steps, the rounded box is a question.

When a project names no check commands, `/verify:verify-change` reads the build files (`Makefile`, `package.json`, `pyproject.toml`, `Cargo.toml` and others), and then the `verify-tools` skill. That skill is the one list of tools per language, and Table 2 shows its first row. The same skill also lists, per language, the tools for profiling, benchmarks, property tests, mutation testing, dead code, coverage and fuzzing, which `/verify:harden`, `/verify:speedup` and the auditors use.

**Table 2: Default format, lint, type and test commands per language, from `verify-tools`.**

| Language | Commands |
| :--- | :--- |
| Python | `ruff format --check`, `ruff check`, `basedpyright`, `pytest -q` |
| Rust | `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, `cargo test` |
| OCaml | `dune build @fmt`, `dune build`, `dune runtest` |
| Kotlin (Android) | Gradle tasks `lintDebug testDebugUnitTest assembleDebug` |
| TypeScript / JavaScript | `prettier --check .`, `eslint .`, `tsc --noEmit`, the project's `vitest run` or `jest` |
| Go | `gofmt -l .`, `go vet ./...`, `staticcheck ./...`, `go test ./...` |
| Java | `spotlessCheck` or `mvn spotless:check`, compile, then `gradle test` or `mvn test` |

For any other language, Claude uses the project's own commands and reports the jobs that have none as gaps. I wrote language rules only for the four I use; [Change it to fit your work](#change-it-to-fit-your-work) shows how to add one.

## How I want the code written

Review is easier when the code is easy to read, so the starter's `rules/code.md` tells Claude how to write it. It loads when a Python, TypeScript, Rust, OCaml, shell or Kotlin file opens, and its rules do not depend on the language.

Before writing, Claude reads the surrounding code and matches its naming and structure. It takes the first option that fully works, in this order: code already in the repository, then the standard library, then a dependency already installed, and only then new code. No new dependency for a few lines.

Names carry most of the meaning, so they have rules of their own. Table 3 lists them with the examples from the rule file.

**Table 3: Naming rules.**

| Kind of name | Rule | Example |
| :--- | :--- | :--- |
| Function | a verb and what it acts on, so a reader can call it without reading the body; a name that needs "and" means two functions | `parse_invoice` |
| Variable, type, module | the domain's words, spelled out | `order_count`, not `oc` (`i`, `db`, `url` are fine) |
| Boolean | reads as a question | `is_paid`, `has_children` |
| Value with a unit the type does not carry | the unit in the name | `timeout_s` |
| File | one concept per file, and the name says which | `parse_invoice.py`, `OrderList.kt` |

Size has rules too, but as a guide rather than a target:

- A function does one thing and fits on one screen, about 30 lines. At 40 or more, Claude looks for a part it can name and extract. It splits by meaning, not to reach a number: a 35-line function that reads straight through can stay, and a 15-line one that mixes parsing and I/O should not.
- A function works at one level. Read in order, the names of the steps it calls tell what it does. Claude does not extract a helper that only restates its lines under a name like `step2`.
- A file holds one concept. Past about 500 lines, Claude looks for a concept to split out.
- A file starts with its settings (named constants with units and sources), then small helpers, then the main units, so a change to one output is made in one visible place.

The rest keeps the code small and honest: one copy of each piece of logic (a second copy is extracted and both callers use it), no dead code (no unused functions, parameters or imports, no commented-out code; delete instead of disabling), and invalid input fails loudly with a message that names the value. A comment says why, in two lines at most; the `comment-limit` hook blocks longer comment blocks in Python and Kotlin.

### Refactor, speed up, shrink

Changing code that already works is where AI-written changes can break things without any error showing. So a refactor, a speed-up and a deletion all follow the same loop (Figure 4): pin the behaviour first, change one thing, show the behaviour is the same, and only then keep the step.

![Loop for a refactor, a speed-up or a deletion: pin behaviour, change one thing, compare, then commit or undo](../../assets/blog/claude-config/safe-change.svg)

**Figure 4: One loop for changing code that works.** Each step is kept only if the behaviour is unchanged, so a difference always points to the last step.

- Marks: square boxes are steps, the rounded box is a question, dashed arrows go back to the next step or, after an undo, to a new attempt. "Faster" applies to a speed-up and "smaller" to a shrink; a refactor needs only the same behaviour.

The three differ in what they change and how they prove it:

- Refactor: it changes structure, never behaviour. Claude pins the behaviour with the tests or a golden comparison (saved outputs of the old code that the new code must match: pixels for plots, rows for result tables, bytes for files), extracts one piece at a time and reruns the checks after each. It keeps the public signature, the edge cases, the error messages and the side effects and their order. A behaviour change is a separate step with its own check. When code it touches is poorly structured, Claude refactors it as part of the work if the fix is small, and proposes it if it is large.
- `/verify:speedup`: Claude keeps a copy of the old code, so a differential check can compare old and new outputs on the same inputs, and benchmarks a release build (at least 5 runs, median and spread). The read-only `perf-auditor` agent lists the likely causes from the profile (a report of where the time goes). Claude then changes one thing per step, in this order: algorithm, data structure, avoided work (caching, batching, one query instead of many), allocation and I/O, then parallel or native code. A step stays only if the outputs match and the benchmark shows the gain. It never changes outputs, rounding, ordering or error messages to gain speed.
- `/verify:shrink`: Claude lists the features to keep with a check for each, measures the size, and collects candidates with the read-only `code-auditor` agent and the language's dead-code tools: unused code, unused dependencies, duplicate logic, abstractions with only one caller. It shows me the whole list once and I pick. Then it removes one candidate per step, reruns every feature check, and commits each step on its own when my Git rules allow it (otherwise it asks first).

## Research that quotes its sources

Part of my work is research code, so Claude also reads papers for me. This is where an AI agent goes wrong most quietly, because the answer reads well whether or not it is true.

Two things make it worse. The first is memory. Everything Claude reads stays in the session's context until the context fills up and is compacted, which replaces the full text with a summary. After that, Claude still remembers that a paper said something, but no longer has the exact sentence, the page, or the conditions behind a number. The second is that a summary of a summary drifts: each retelling rounds a number, drops a condition, or turns "suggests" into "shows".

So research goes to the `researcher` agent, with rules that each answer one of these failures. Table 4 pairs them.

**Table 4: How AI reading goes wrong, and the rule in the `researcher` agent that answers it.**

| What goes wrong | What the researcher must do |
| :--- | :--- |
| A claim with no source, or a source that does not say it | quote the sentence or table entry behind each point, with its page, section or table number |
| A number read off a figure, or made up to sound precise | report only numbers the source states in its text or tables; for a figure, describe it in words and say no number is stated |
| Five papers repeating one result counted as five | trace a repeated number to the study that first reported it, and count several papers citing one study as one source |
| "Suggests" turned into "shows" | separate what the source shows from what it suggests or assumes, and give the weight of each source (experiment, simulation, preprint, commentary) |
| A confident answer where the literature has none | say plainly when the literature does not answer the question; a sub-question with no results is a finding |
| A wrong reference | give the full reference and mark anything it could not confirm |

Its report starts with a short answer, then the evidence per source, then what is still open. Because the quotes and pages are in the report, I can check any point myself. If a finding must last, I save the report to a file, because the report itself sits in the chat and is summarized when the context is compacted.

Two more pieces guard the other end:

- The `statistician` agent reviews the design of an experiment before a long run: whether it can answer the question, its assumptions, its sample size, how many outcomes were tried. It names the weakest link and says how far the conclusion would move if that link were fixed. It keeps "could not tell" apart from "no effect".
- A hook in the `research` plugin flags paper citations in the comments and docstrings of code files (such as "from Lemma 3"), so Claude must fix them: a comment says what the code does, and papers, definitions and pages belong in the docs.

The global rule behind all this is short: Claude never states a fact about code, an API or a paper that it has not opened or run; if the sources do not settle it, it says it does not know.

## Writing docs without repeating

A generated doc can read well and still carry a number without its conditions, or say the same thing as another doc in slightly different words. When the two copies drift apart, a reader cannot tell which one is right. So the setup keeps one home for each fact:

- One doc is the source of each number. Other docs copy it with its conditions or link to it, and after a number changes, Claude searches every doc for the old value.
- One copy of each instruction. A rule lives in the one place that loads at the right time: `CLAUDE.md` for every session, a rule file for one file type, a guide for on-demand reading. `/config-audit:config-audit` finds the same instruction written twice across `CLAUDE.md`, rules, guides, agents and memory.
- One copy of each piece of logic, in code and in config: Claude searches for an existing one and extends it before adding a new one.
- One source for the skill ZIPs: `scripts/build_zips.py` builds them from `plugins/`, so I never edit two copies.

After Claude writes a doc, two agents that cannot edit read it. `doc-reviewer` reads it cold, as someone who has not seen the code: it lists undefined terms, skipped steps, and text that repeats another doc or section and should be a link to its one source. For a doc with results, `verifier` traces every number and claim to the command, file or paper page behind it. The `doc-style` skill gives every Markdown doc one format and a checklist of signs of AI-written prose; a generic sentence is replaced by a fact from a source, or cut.

## Keeping a record of mistakes

Claude does not remember the last session. A mistake it made yesterday, it can make again today, unless the mistake is written down somewhere it reads. Even within one session, once the context is compacted, the details of an earlier fix can be gone. So nothing that must last is kept only in the chat: it goes into a file, and each kind of mistake has its own file (Figure 5).

![Three kinds of mistakes, the file each one is written to, and that all of them are read before the next piece of work](../../assets/blog/claude-config/mistake-record.svg)

**Figure 5: Where each kind of mistake is written down.** Where the project keeps these files, each record is read before the next write, review or session, so a mistake found once is checked for again.

- Marks: left boxes are where a mistake is found, right boxes are where it is written.

Each record has its own readers:

- Mistakes in results and docs: a project can keep `.claude/error_log.md`, one row per mistake with its pattern. Claude adds the row when a doc checker or an audit finds a mistake in a result or doc. `doc-writer` reads it before changing a result, and `doc-reviewer`, `verifier` and `docs-auditor` tag each finding with the past pattern it matches, or "new".
- Bugs in features: the tester writes one row per bug in `.claude/qa/bugs.md` and one line per bug class in `classes.md`, and the code review of every later change checks against those classes ([A tester that uses the app](#a-tester-that-uses-the-app)).
- Mistakes in how Claude works: when I give the same instruction twice, it becomes one line in `CLAUDE.md`. A rule that has no exceptions becomes a hook, so it no longer depends on Claude remembering it.

The same idea covers the work in progress. The plan file holds what is done, the commit of each step, the decisions and the next step, so a new session starts from the file and not from a memory of the old chat. Agents get the `CLAUDE.md` and rules files but not my memory, so a preference that must reach them goes into a rules file.

## When it is worth it

I use it on real repositories where a wrong change costs more than a slower session: libraries, apps, data pipelines, research code and its reports. For a quick prototype or a throwaway script, the checks cost more than they save.

The rest of this post is a reference: what is in the repository, how to install it, how to change it, and how to use it with other agents.

## What is inside

The repository has two parts. The plugins hold the skills, agents and hooks; you install each one on its own from inside Claude Code. The starter is a set of plain files (rules and guides) that a script copies into `~/.claude`.

A skill is a written procedure that you start with a slash command, or that Claude loads when your request matches its description. An agent is a helper Claude starts for one job, with its own model and its own list of tools. Table 5 lists the plugins.

**Table 5: The eleven plugins.**

| Plugin | Skills (commands) | Agents | Hooks |
| :--- | :--- | :--- | :--- |
| `verify` | `/verify:verify-change`, `/verify:harden`, `/verify:speedup`, `/verify:shrink` | `commit-planner` | Stop reminder to run `verify-change` |
| `auditors` | `/auditors:audit`, `/auditors:verify-tools` | `code-auditor`, `design-auditor`, `docs-auditor`, `perf-auditor`, `security-auditor`, `test-auditor`, `invariant-finder` | none |
| `git-safety` | none | none | git and gh guard, shell-write guard for read-only agents, in-place edit guard |
| `docs` | `/docs:doc-style` | `doc-writer`, `doc-reviewer`, `verifier` | none |
| `research` | none | `researcher`, `statistician`, `codebase-guide` | flags paper citations in code comments |
| `delegate` | `/delegate:delegate` | none | asks before a repository is sent to another tool |
| `comment-limit` | none | none | blocks comment blocks over two lines in Python and Kotlin |
| `config-audit` | `/config-audit:config-audit` | none | none (an optional weekly systemd timer) |
| `interview-me` | `/interview-me:interview-me` | none | none |
| `qa` | `/qa:explore` | `explorer` | keeps the explorer's writes under `.claude/qa/` |
| `android-ui` | `/android-ui:android-ui` | none | none |

`verify` calls the agents in `auditors`, so installing `verify` installs `auditors` with it. Table 6 lists the starter files and when each one loads.

**Table 6: The starter files, copied into `~/.claude`.**

| File | What it holds | When it loads |
| :--- | :--- | :--- |
| `CLAUDE.md` | how to report, git limits, editing, core code rules (under 50 lines) | every session |
| `rules/code.md` | rules for code in any language | when a code file opens |
| `rules/python.md`, `rust.md`, `ocaml.md`, `kotlin.md` | formatter, linter, tests and idioms per language | when a file of that language opens |
| `rules/docs.md` | load `doc-style` before writing a doc | when a Markdown file opens |
| `guides/agents.md` | which agent to use and when | read before delegating or handing over docs |
| `guides/stopping.md` | when a step is done, which findings must be fixed, the review budget | read before the first review of a task |
| `settings.json.new` | allows `git add` and `git commit`, denies history-changing git commands, notification hooks | merged by hand into your `settings.json` |

## Install

### Plugins

Add the marketplace once (a catalogue that Claude Code installs plugins from, here named `checked-work`), then install the plugins you want. Start with these two:

```text
/plugin marketplace add lykimq/claude-config
/plugin install verify@checked-work
/plugin install git-safety@checked-work
```

Add others the same way, for example `/plugin install docs@checked-work`. Two need more than Claude Code, `git` and `python3`:

- `delegate`: the other AI CLI you want to call, signed in and on the `PATH`. Its use is billed to that account. A run sends HEAD, your uncommitted changes and every untracked file that git does not ignore to that tool's provider, so a secrets file missing from `.gitignore` is sent too, and `codex` and `agy` may also read other files your account can read.
- `config-audit` timer: Linux with systemd. It runs one unattended session a week that edits `~/.claude`.

### Starter

The plugins cannot carry global rules or settings, so those come from a clone:

```bash
git clone https://github.com/lykimq/claude-config ~/claude-config
cd ~/claude-config && ./install.sh
```

Before you run `install.sh`, open `CLAUDE.md` and edit its "Talking to me" section and the git rules. They are written in the first person, about my account and my habits, and `install.sh` replaces your `~/.claude/CLAUDE.md` with it. It saves any file it replaces under `~/.claude/backups/claude-config-<time>/`, and it never replaces an existing `settings.json`: it writes `settings.json.new` for you to merge. The notification hooks in that file need `jq` and `notify-send` (Linux); change or remove them on another OS.

## Change it to fit your work

Where you make a change depends on which part it belongs to:

- Rules and guides belong to the starter. Edit them in your clone and run `./install.sh` again.
- Plugin files (skills, agents, hooks) change in a private fork that you add as your marketplace, so plugin updates do not overwrite your changes. Raise `version` in each changed plugin's `plugin.json`, so installed copies update.
- If you change plugins as you use them, run them from a local folder. Copy `.claude-plugin/` and `plugins/` into `~/.claude/marketplace/`, then in `~/.claude/settings.json` set `extraKnownMarketplaces.checked-work.source` to `{"source": "directory", "path": "<home>/.claude/marketplace"}` and reload Claude Code.
- Facts about one repository (its stack, its check commands) go in that project's own `CLAUDE.md` and `.claude/rules/`, not in the global files.

A new language follows the same steps as the ones I use. For Go, for example:

1. Write `rules/go.md` with a `paths:` header (`"**/*.go"`, `"**/go.mod"`), then the formatter, linter, type and test commands, the project layout and the idioms you want.
2. Add `"**/*.go"` to the `paths:` of `rules/code.md`, so the general code rules load too.
3. Add a Go column to the tool table in `plugins/auditors/skills/verify-tools/SKILL.md`, so `harden`, `speedup`, `shrink` and the auditors name real tools.
4. If you want the hooks on Go files, add the suffix to the comment-limit, research and Stop reminder hooks.

## Use it with other agents

### Skills in Cursor, Antigravity and others

The skills follow the `SKILL.md` format, which other agents read too. A script turns them into plain skill folders, one ZIP per package, in `dist/`:

```bash
python3 scripts/build_zips.py
```

Table 7 lists the five packages.

**Table 7: Skill packages built for other agents.**

| Package | Skills inside |
| :--- | :--- |
| `verify-before-handoff` | `verify-change`, `harden`, `shrink`, `speedup`, `verify-tools` |
| `repo-audit` | `audit`, `verify-tools` |
| `doc-style` | `doc-style` |
| `interview-me` | `interview-me` |
| `android-ui` | `android-ui` |

The ZIPs keep only the standard `name` and `description` fields, and each agent becomes a text brief inside the skill that uses it. Where a skill names a Claude Code command such as `/code-review`, the same line says what to run in an agent that lacks it. Unzip a package into the agent's skill folder: per their docs, [Cursor](https://cursor.com/docs/skills) reads `.cursor/skills/` and also `.claude/skills/`, and [Antigravity](https://antigravity.google/docs/skills) reads `.agents/skills/`. I have not tried them there.

What does not carry over are the hooks and the tool limits, because they are Claude Code features. In another agent, "reviewers cannot edit" is only an instruction in the brief, and nothing enforces it. `delegate` and `config-audit` are not packed, because they rely on a hook, scripts and a timer.

### Second opinions from the AI you already use

`/delegate:delegate` calls other AI coding CLIs from Claude Code, in two modes. In review mode the tool reads a copy of the repository and answers a question, such as "what is weak in this plan?". In edit mode it makes a long repetitive edit in that copy, and Claude reviews the diff and copies back what passes. Claude stays the lead either way: it writes the brief, checks the result and makes every real edit.

It ships with the three CLIs I use: Antigravity (`agy`), Codex CLI (`codex`) and Mistral Vibe (`vibe`). Each has three tiers (light, standard, heavy) that map to a model. The model names in the script are examples; replace each with one your account offers.

To add another CLI you have, change your fork of `plugins/delegate/skills/delegate/delegate.sh`:

1. Add one line per tier to the `case $tool:$tier` block that picks the model, and add the tool's name to the usage text. A tool not in that block stops with "unknown tool or tier".
2. Add its command line for edit mode (allowed to edit files in the copy) and for review mode (read-only) to the second `case` block, next to the lines for `agy`, `codex` and `vibe`.
3. Name it in the rows of the work table in the skill's `SKILL.md` (plan, code, tests, debug and others) where you want Claude to pick it.

The consent hook needs no change: it asks before any command that runs `delegate.sh`, whatever the tool.
