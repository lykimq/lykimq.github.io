---
title: How I make Claude Code check its own work, and when I make it stop
description: How claude-config keeps AI-written code planned, small, tested and reviewed, why every review has a fixed number of rounds, and how far I trust the result.
date: 2026-12-24
tags: [claude-code, tooling]
---

I write code with Claude Code every day. Over time I packaged the way I work into [claude-config](https://github.com/lykimq/claude-config): eleven plugins (packages Claude Code installs, each holding skills, agents or hooks) and a starter (rule and guide files to copy into `~/.claude`). This post explains why I set it up this way, how the parts work together, and how far I trust the code that comes out. It is for developers who already use an AI coding agent and want to review, understand and trust what it writes, without the session running forever. The [README](https://github.com/lykimq/claude-config#readme) has the install steps and the full reference.

<details>
<summary>Contents</summary>

- [What goes wrong with AI-written code](#what-goes-wrong-with-ai-written-code)
- [What the setup is for](#what-the-setup-is-for)
- [A plan before any code](#a-plan-before-any-code)
- [Hooks for the limits that must hold](#hooks-for-the-limits-that-must-hold)
- [One check before every hand-off](#one-check-before-every-hand-off)
- [Reviewers that cannot edit](#reviewers-that-cannot-edit)
- [Why I limit the number of reviews](#why-i-limit-the-number-of-reviews)
- [Security and design](#security-and-design)
- [A tester that uses the app](#a-tester-that-uses-the-app)
- [Short rules and a small context](#short-rules-and-a-small-context)
- [State and mistakes in files](#state-and-mistakes-in-files)
- [One setup, many languages](#one-setup-many-languages)
- [How I want the code written](#how-i-want-the-code-written)
- [Research and docs](#research-and-docs)
- [Conclusion: how far I trust the result](#conclusion-how-far-i-trust-the-result)

</details>

## What goes wrong with AI-written code

An AI agent writes code faster than I can review it. That speed is the problem as much as the gain:

- Volume: one request can produce hundreds of lines across many files. I can review a small diff (the lines a change touches) line by line; a large one I can only skim.
- Tests without a guide: asked to "add tests", an agent writes tests that pass. Written after the code, by the same reasoning, they check what the code does rather than what it should do.
- No proof it works: the code compiles and looks right, but nobody ran the checks. Claude also said "done" when the tests had not run or a step was skipped.
- Design drift: without a plan, each change solves the problem in front of it. Logic gets duplicated and helpers pile up.
- Self-agreement: asked to review code it had just written, Claude accepted the same reasoning that had produced it.
- Rules skipped: Claude sometimes ignored a rule in `CLAUDE.md`, the instruction file Claude Code loads at the start of every session. A persona prompt ("You are a senior engineer") did not help either: it changes how the agent sounds, not what it must hand back or how anyone checks it.
- Tokens: every file read and every long log stays in the context (the text the model sees on each turn), and each turn pays for it again. A setup with many skills and long rule files fills the context before I type anything.
- Memory: a new session remembers nothing of the last one, and a long session is compacted into a summary, after which a later step no longer knows what an earlier one decided.

More rules in `CLAUDE.md` did not fix these. Each needed its own answer.

## What the setup is for

The goal is code that was written by AI and that I can still review, understand and trust, knowing how far I can trust it. Every change that reaches me should be:

- planned: I approved what it does and how before any code was written;
- small enough to check, one step at a time;
- readable: one copy of each piece of logic, no dead code, comments that say why;
- tested by tests that fail without the change;
- reviewed by someone other than the writer;
- reported with the commands that ran, their output, and what was not verified.

This means working slower on purpose. Code generation is already fast; what AI coding agents lack is a process that slows down at the right places. There are many shared skills to install, but not every skill fits the project in front of me, and an agent that produces more does not produce better. So the plugins are small and install separately, and a project gets only the ones it needs.

To get there, I split the jobs. Claude writes the code. Reviewers that cannot edit check it, a second AI from another vendor reads the risky parts, a tester uses the finished feature, and hooks (scripts Claude Code runs on its own, which can refuse a command or send Claude back) enforce the few limits that must always hold.

## A plan before any code

Most of the control happens before the first line of code. For a large task (more than about 3 files or 100 changed lines, a change to shared code or a public interface, or several separate behaviours), my rules tell Claude to switch to Plan mode, a Claude Code mode where it can read the code but not edit it. There it writes a plan: the steps in order, the files each one touches, the check that proves each step, and what could go wrong.

For a complex plan, or one that commits the project to a design, Codex CLI (OpenAI) and Antigravity (Google) read the draft through `/delegate:delegate` and list its weak points before I approve it. A run sends them the repository's HEAD, my uncommitted changes and every untracked file git does not ignore, so a hook asks me first.

Only after I approve does Claude write code, in small steps, each with the command that proves it. A small step that fails points to its cause; a large one hides it. The plan file records what is done, the commit of each step, the decisions made and what is still missing, so a new session can pick up from it. I review the design once, in the plan, and then each small diff against it.

## Hooks for the limits that must hold

A rule in `CLAUDE.md` is text: Claude reads it and can decide it does not apply this time. A hook runs whether Claude agrees or not: before a command, after an edit, or when Claude tries to stop. So the limits I never want broken are hooks:

- `git-safety` checks every shell command before it runs. It denies push, rebase, amend, `--no-verify`, `git add .`, changes to the commit author, and commands that delete work (`clean`, `checkout`, `branch -D`, `stash drop`), and it asks me about git and gh calls it does not know.
- A Stop hook runs when Claude tries to end its turn. If Claude edited code and did not finish the check of the next section, the hook sends it back.
- `comment-limit` runs after each edit to a Python or Kotlin file and sends Claude back to shorten any comment block over two lines in the lines it just wrote.

Everything else stays a rule. When a rule turns out to have no exceptions, I move it into a hook or a deny rule (a permission setting that refuses a command before it runs).

## One check before every hand-off

`/verify:verify-change` is a skill, a written procedure Claude follows step by step. It runs after every code change:

1. Project checks: formatter, linter, type checker and tests, as the project's `CLAUDE.md` or build files name them.
2. A readability pass with `/simplify`, a command built into Claude Code. For a diff under about 50 lines outside core logic (parsers, algorithms, the data model), Claude does this pass itself.
3. Tests: each behaviour the change adds or fixes has a test that fails without the change.
4. A code review of the final diff with `/code-review`, also built in.
5. Extra checks by what the diff touches: performance for a hot loop, a security review for input, files or network, a real run for something a user sees, and doc checks for docs.

At the end, Claude gives me a table with one row per step: the command and its exit code, or the findings. The last line, `verify-change: done`, is written only when no step failed, reads "not run" or was skipped without a reason. The Stop hook looks for that exact line.

### Which tests, and how many

Left alone, an agent asked for tests writes many: one per function, one per branch, tests that mock the code's own internals. They all pass, and most would still pass if the code were wrong. So the rules ask for few tests:

- Critical behaviour only: what would silently corrupt results or data if it broke. That means invariants (rules that must always hold, such as "sorting keeps every item"), known cases from a source, and a regression test for each fixed bug that could recur.
- One test per behaviour the change adds or fixes, not one per code path. Not every change needs a new test.
- A new test must fail without the change. Claude shows the failure first, then the pass; a test that passes either way proves nothing.
- In core logic, a general rule (a round-trip, an order, a range) gets a property test, which checks the rule on many generated inputs instead of a few examples I picked.
- A test is never weakened to make it pass; if a test looks wrong, Claude says so.

For a module that matters, `/verify:harden` strengthens the suite: it tests the invariants the code relies on and runs mutation testing, which plants small bugs in the code and checks that some test fails for each one. What a user sees on the screen is not a unit test's job; it belongs to the tester, below.

## Reviewers that cannot edit

An agent is a helper Claude starts for one job, with its own model and its own list of tools. The review and audit agents (security, design, code, tests, docs, performance) have no Edit or Write tool, and with `git-safety` installed a hook also denies shell writes from them. A reviewer reports a finding; the code stays as it was until Claude, the writer, fixes it. Each reviewer gets the code and the spec, not Claude's conclusion, because a reviewer handed the conclusion tends to confirm it.

For the same reason, I ask a second vendor where a shared blind spot costs the most. Codex CLI and Antigravity read complex plans, and after two failed bug fixes they get the symptom and the log and return ranked hypotheses, each with a test. Codex CLI also reviews complex core logic and diffs that touch security. The `/delegate:delegate` skill writes a short task description (a brief), runs the other tool in a copy of the repository and collects its answer. Their findings are leads: Claude opens the cited line before acting on any of them.

## Why I limit the number of reviews

### The diff, not the whole code

Each review after a change reads the diff, not the whole repository. The diff is what can be wrong because of this change, and a reviewer reading a small diff looks at every line. Asked to review a whole codebase, a reviewer skims, costs far more tokens, and mostly reports old code the change did not touch, which buries the findings that belong to the change. The whole codebase still gets read, but separately: `/auditors:audit` runs the six auditors (or the areas I name) over the repository, for example before a release, and its report is a list for me to decide on.

### Review once, fix once, review the fix

My first way of working was a loop per finding: review, fix one finding, review again. A review always finds something, often a rare input that would almost never happen or a sentence that could read a little better. Every round reread the whole change, the diff grew, and each round cost time and tokens without making the change any safer.

The way I work now has three moves. Claude reviews the whole diff once and collects every finding. It fixes them together, in one batch. Then it reviews only the fix: the lines that changed since the first review. That second review is the last.

### What must be fixed, and the budget

A must-fix finding (the starter's `guides/stopping.md`, which Claude reads before its first review, calls these "blocking") is one that makes the change wrong or unsafe to accept:

- In code: it makes a project check fail, breaks the behaviour the change adds on an input Claude can name, or opens a security hole in the changed lines.
- In docs: the text fails a docs check or has a broken link, says something its source does not, gives a wrong number, quote or command, breaks a content rule of the project, or could harm a reader who follows it.

Must-fix findings are always fixed before the commit. The rest (style, a smoother sentence, a bug in code the change did not touch, a problem with no concrete failing input) never starts another round. In the published starter, Claude lists them in the report and I pick by number what to fix. In my own config, Claude now fixes the ones it can in the same batch and lists the others with the reason.

Every step has a fixed budget (Figure 1):

- Code gets at most 2 review rounds. If the second round still finds a must-fix finding, Claude stops and asks me.
- Docs and content get 1 review round. After the fixes, only the checks run again (links, sources, quotes), not another reviewer.
- If the first review finds nothing that must be fixed, the review ends there.
- A finished step is closed. Later steps do not review it again unless I give feedback on it, a check fails there, or the plan has a step that changes it.

![Flow from writing a change through checks and at most two review rounds to a commit or a question to me](../../assets/blog/claude-config/review-budget.svg)

**Figure 1: How a code change is checked.** A change gets at most two review rounds; after that, Claude stops and asks me instead of reviewing again.

- Marks: square boxes are steps, rounded boxes are yes or no questions, the dashed box is where the other findings go.

## Security and design

These two get their own process, because a mistake in either costs the most to undo.

Design is decided before code, in the plan, and a design choice (a new algorithm, parser, data model or schema, concurrency) gets the outside review there. For the whole repository, the `design-auditor` agent builds a module map and reports dependencies that point the wrong way, modules that do the same job, code that no longer matches the documented design, and abstractions nobody needs. It edits nothing; I decide, and the change goes through a plan like any other.

Security is checked at two levels. When a diff touches input parsing, files, network, SQL, permissions or secrets, `/verify:verify-change` runs `/security-review` (built into Claude Code) and asks Codex CLI for a separate review; a security hole in the changed lines is always must-fix. Before a repository goes public, the `security-auditor` agent starts from a short threat model (what the program reads from outside and who controls it) and ranks every finding by whether an outside input can reach it.

## A tester that uses the app

The tester came from a bug that no test and no review caught. In my Bible app, a chapter's People list showed "Ephraim, aged 1737". The data had linked the town Ephraim of John 11:54 to Joseph's son, and nothing put an upper bound on an age. Only someone looking at the screen would see it.

So I added `/qa:explore <feature>`. It hands a finished feature to the `explorer` agent, which works like a human tester in three steps, cheapest first (Figure 2):

1. Probes: it reruns the feature's saved scripts, which print nothing when all is fine.
2. Sweep: it computes every value the feature's screens would show, for every item and not only the one on screen, and checks each against plausibility oracles. An oracle is a simple test of whether a value makes sense: a range (an age within a human life), the kind of thing a name refers to (a person, not a town), an empty or duplicated label. A sweep that finds a bug is saved as a new probe.
3. UI walk: on an emulator or a phone, it does what a user would do, tries the edge cases, and takes a screenshot to confirm what it found.

![Flow of the tester through probes, sweep and UI walk, and how a bug it finds reaches the next code review](../../assets/blog/claude-config/qa-tester.svg)

**Figure 2: How the tester checks a finished feature.** Each bug it finds becomes a row in `bugs.md`, and its bug class (a one-line pattern of that kind of bug, kept in `classes.md`) goes to every later code review.

- Marks: square boxes are steps, the dashed box is a probe saved for the next run.

The tester never fixes anything: a hook keeps its Edit and Write calls inside `.claude/qa/`, and I decide what gets fixed. A reviewer and a tester look at different things, so each catches bugs the other misses (Table 1).

**Table 1: Reviewer and tester side by side.**

| | Reviewer (`/code-review`, auditors) | Tester (`/qa:explore`) |
| :--- | :--- | :--- |
| Looks at | the diff: the lines that changed | the running feature and every value it shows |
| Catches | a wrong condition, a missing check, a security hole | a wrong value from correct code, such as an age of 1737 from bad data |
| When | after every code change | when a feature is finished or a change touches what it shows |

## Short rules and a small context

`CLAUDE.md` stays in the context for the whole session, so each line costs tokens on every turn, and a long file buries the rules that matter. Claude makes this worse because it writes long: asked to add a rule, it tends to add a paragraph with an example, a reason and a reminder in capitals. In a long file, Claude follows some rules and misses others, and two rules written months apart say slightly different things.

So my global file stays under 50 lines, and detail lives in files that load only when needed:

```text
~/.claude/CLAUDE.md          global rules, under 50 lines, every session
~/.claude/rules/*.md         code, python, rust, ocaml, kotlin, docs: load only when a matching file opens
~/.claude/guides/*.md        read on demand, such as which agent to use and when a step is done
<project>/CLAUDE.md          the project's facts, commands and checks
```

`/config-audit:config-audit` checks the size of each file and looks for duplicates, contradictions and broken references across rules, agents, skills and memory. The same idea decides what else enters the context:

- A small start: a session begins with the short `CLAUDE.md` files and a one-line description of each skill and agent. The body loads only when it is called, and the six heavy skills (such as `harden`, `speedup` and `audit`) start only when I type their command.
- Agents only when they pay off: for a lookup, one file or a diff under about 50 lines, Claude does the work itself. Each agent answers in a fixed shape, such as "at most 5 findings, each with file:line".
- The cheapest model that can do the job: each agent's file fixes its model, for example Sonnet for code checks and Opus for design, security and research.
- Quiet commands: tests and builds run quiet, long logs go to a file, and a file is read once, only the part needed.

## State and mistakes in files

Claude does not remember the last session, and a compacted session loses detail. A mistake it made yesterday, it can make again today, unless the mistake is written down somewhere it reads. So nothing that must last is kept only in the chat:

- Work in progress: the plan file of [A plan before any code](#a-plan-before-any-code). When work is left for a later session, the session ends with a hand-off prompt I can paste into a new one: the goal, the files to read first, what is decided, and the first step.
- Mistakes in results and docs: a project can keep `.claude/error_log.md`, one row per mistake with its pattern. The doc agents read it and tag each new finding with the past pattern it matches, or "new".
- Bugs in features: the tester's `bugs.md` and `classes.md`, which `/verify:verify-change` gives to its code review, so new code is checked against the bugs this project has already had.
- Mistakes in how Claude works: when I give the same instruction twice, it becomes one line in `CLAUDE.md`, and later a hook if it has no exceptions.

Figure 3 shows where each kind of mistake goes.

![Three kinds of mistakes, the file each one is written to, and that all of them are read before the next piece of work](../../assets/blog/claude-config/mistake-record.svg)

**Figure 3: Where each kind of mistake is written down.** Where the project keeps these files, each record is read before the next write, review or session, so a mistake found once is checked for again.

- Marks: left boxes are where a mistake is found, right boxes are where it is written.

Agents get the `CLAUDE.md` and rules files but not my memory, so a preference that must reach them goes into a rules file.

## One setup, many languages

The global `CLAUDE.md` names no formatter, linter, type checker or test runner. It says they must pass, and each language rule and each project's own `CLAUDE.md` say which commands those are. A language rule loads only when a file of that language opens (Figure 4), so the same global file works in a Python, Rust, OCaml or Kotlin repository.

![Rules loaded for a Python file, and the order in which verify-change finds the check commands](../../assets/blog/claude-config/languages.svg)

**Figure 4: Rules and check commands for a Python file.** Only the Python rule loads with the general ones, so a Kotlin session never carries the Rust rules.

- Marks: square boxes are files or steps, the rounded box is a question.

When a project names no check commands, `/verify:verify-change` reads the build files (`Makefile`, `package.json`, `pyproject.toml`, `Cargo.toml` and others), and then the `verify-tools` skill, the one list of tools per language. For Python, for example, it gives `ruff format --check`, `ruff check`, `basedpyright` and `pytest -q`. For a language it does not cover, Claude uses the project's own commands and reports the jobs that have none as gaps.

## How I want the code written

Review is easier when the code is easy to read, so the starter config's `rules/code.md` tells Claude how to write it, in any language. Before writing, Claude reads the surrounding code and matches it. It takes the first option that fully works, in this order: code already in the repository, the standard library, a dependency already installed, and only then new code.

Names carry most of the meaning:

- A function is a verb and what it acts on (`parse_invoice`), so a reader can call it without reading the body; a name that needs "and" means two functions.
- Variables, types and modules use the domain's words, spelled out: `order_count`, not `oc`.
- A boolean reads as a question (`is_paid`), and a value whose type does not carry its unit has the unit in the name (`timeout_s`).
- A file holds one concept, and its name says which.

Size is a guide, not a target. A function does one thing and fits on one screen, about 30 lines; at 40 or more, Claude looks for a part it can name and extract. It splits by meaning, not to reach a number: a 15-line function that mixes parsing and I/O should be split, and a 35-line one that reads straight through can stay. Past about 500 lines, Claude looks for a concept to split out of a file.

The rest keeps the code small and honest: one copy of each piece of logic, no dead code (delete instead of disabling), invalid input fails loudly with a message that names the value, and a comment says why, in two lines at most.

### Refactor, speed up, shrink

Changing code that already works is where an AI-written change can break things without any error showing. So a refactor, a speed-up and a deletion follow the same loop (Figure 5): pin the behaviour first, change one thing, show the behaviour is the same, and only then keep the step.

![Loop for a refactor, a speed-up or a deletion: pin behaviour, change one thing, compare, then commit or undo](../../assets/blog/claude-config/safe-change.svg)

**Figure 5: One loop for changing code that works.** Each step is kept only if the behaviour is unchanged, so a difference always points to the last step.

- Marks: square boxes are steps, the rounded box is a question, dashed arrows go back to the next step or, after an undo, to a new attempt. "Faster" applies to a speed-up and "smaller" to a shrink; a refactor needs only the same behaviour.

The three differ in how they prove it:

- Refactor: Claude pins the behaviour with the tests or a golden comparison (saved outputs of the old code that the new code must match) and extracts one piece at a time. A behaviour change is a separate step.
- `/verify:speedup`: Claude keeps a copy of the old code in a temporary folder, so a check can compare old and new outputs on the same inputs, and benchmarks a release build (at least 5 runs). It changes one thing per step, the algorithm first and parallel or native code last. A step stays only if the outputs match and the benchmark shows the gain; a kept step replaces the old code in place, so the repository never holds two versions.
- `/verify:shrink`: Claude lists the features to keep with a check for each, and collects candidates: unused code, unused dependencies, duplicate logic. I pick from the list once. Then it removes one candidate per step and reruns every feature check.

## Research and docs

Part of my work is research code, so Claude also reads papers for me. This is where an AI agent goes wrong most quietly, because the answer reads well whether or not it is true. After a compaction, Claude still remembers that a paper said something, but no longer has the sentence, the page or the conditions behind a number, and each retelling rounds a number, drops a condition or turns "suggests" into "shows". So research goes to the `researcher` agent, whose rules each answer one of these failures (Table 2).

**Table 2: How AI reading goes wrong, and the rule in the `researcher` agent that answers it.**

| What goes wrong | What the researcher must do |
| :--- | :--- |
| A claim with no source, or a source that does not say it | quote the sentence or table entry behind each point, with its page, section or table number |
| A number read off a figure, or made up to sound precise | report only numbers the source states in its text or tables |
| Five papers repeating one result counted as five | trace a repeated number to the study that first reported it |
| A confident answer where the literature has none | say plainly when the literature does not answer the question |

Because the quotes and pages are in the report, I can check any point myself. The `statistician` agent reviews the design of an experiment before a long run: whether it can answer the question, its sample size, how many outcomes were tried.

Docs follow the same idea of one source. One doc is the source of each number; other docs copy it with its conditions or link to it. After Claude writes a doc, two agents that cannot edit read it: `doc-reviewer` reads it cold and lists undefined terms, skipped steps and text that repeats another doc, and for a doc with results, `verifier` traces every number and claim to the command, file or paper page behind it.

The global rule behind all this is short: Claude never states a fact about code, an API or a paper that it has not opened or run; if the sources do not settle it, it says it does not know.

## Conclusion: how far I trust the result

AI writes code fast, and none of this setup makes it faster. What it gives me is a change I can trust to a known degree. Its strong points are few and concrete: the limits that matter are scripts and do not depend on Claude remembering them, a report shows commands and their output instead of a claim, a review ends after a fixed number of rounds, and a mistake found once is checked for again where the project keeps its records.

### What a passed change tells me

When a change reaches me with `verify-change: done`, I know that:

- the formatter, linter, type checker and tests ran and passed;
- each behaviour it adds has a test that failed without it;
- a reviewer that did not write the code read every changed line;
- a diff touching input, files or network also had a security review, from Claude Code and, when I allow the run, from a second vendor;
- it follows a plan I approved, when the task was large enough to need one.

That is evidence, not proof. It does not tell me that:

- behaviour without a test is right: the tests cover critical behaviour only, and Claude and I judge what is critical;
- the change works with code outside the diff: the review reads the changed lines, and the whole repository is read only in an audit;
- the reviewer saw what the writer missed: unless a second vendor is called, both are Claude, and the second vendor reads only plans, complex logic, hard bugs and security diffs;
- the feature looks right to a user, until the tester has run on it.

So a passed change is checked, tested and reviewed code, not proven code, and I still review each small diff myself.

### Where the setup is weak

- Rules are still rules. Only hooks and deny rules can stop an action; everything else in `CLAUDE.md` and the rule files is guidance that Claude can skip.
- The Stop hook is a reminder, not a gate. It looks for the line `verify-change: done`, not for the commands behind it, sends Claude back only once, and sees only edits made with the Edit and Write tools. What I check is the table above that line.
- The writer sorts the findings. Claude decides which findings are must-fix, so a wrong sort, or a real bug with no failing input anyone can name, stays in the list instead of being fixed. That is why I read the list.
- The limits are fixed numbers, not measured optima: 2 review rounds, about 100 changed lines before a plan, about 30 lines per function. They fit my projects; another project may need others.
- The process costs tokens and time. One Codex review took about 35,000 tokens and 1.5 minutes at its standard setting, and about 56,000 tokens and 3 minutes at the heavy one that security reviews use (measured on a 4-file text diff). That is why outside reviews are kept for the few cases named above.
- `git-safety` guards against mistakes, not a hostile command: it cannot see a command built from variables (`g=git; $g push`) or a script that calls git.
- The tester's UI walk is built for Android; without an emulator or a phone it stops after the sweep.
- Outside Claude Code there are no hooks and no tool limits. Some of the skills can be packed for other agents (the README says how), but there "cannot edit" and "must verify" are only text the agent may follow.

### When I use it

The cost is a slower session, so I use the setup on real repositories where a wrong change costs more than that time: libraries, apps, data pipelines, research code and its reports. For a quick prototype or a throwaway script, the checks cost more than they save. And three jobs stay mine whatever the setup does: approve the plan, review each small diff, and decide which listed findings matter.
