---
title: How I make Claude Code check its own work, and when I make it stop
description: Why I built claude-config, how hooks and read-only reviewers catch what Claude misses, and why every review has a fixed number of rounds.
date: 2026-12-24
tags: [claude-code, tooling]
---

I write code with Claude Code every day. Over time I packaged the way I work into [claude-config](https://github.com/lykimq/claude-config): eleven plugins and a starter `~/.claude` config. This post explains why I needed it, how it works, and why I limit how many times Claude may review its own work. It is for developers who already use an AI coding agent and want what it hands back to be tested and reviewed, without the session running forever. The [README](https://github.com/lykimq/claude-config#readme) has the full reference.

## Why I built it

Three things kept happening in my sessions:

- Claude said "done" when the work was not done. The tests had not run, or a step was skipped.
- Claude agreed with itself. When I asked it to review code it had just written, it accepted the same reasoning that had produced the code, so the review found nothing.
- Claude sometimes ignored a rule in `CLAUDE.md`, the instruction file Claude Code loads at the start of every session.

Writing more rules did not fix any of these. So I split the jobs: Claude writes the code. Reviewers that cannot edit check it, a second AI from another vendor reads the risky parts, and scripts enforce the few limits that must always hold.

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

## Docs get their own checks

A generated doc can read well and still carry a number without its conditions, or a summary stronger than the result. After Claude writes a doc, two agents that cannot edit read it: `doc-reviewer` reads it as someone who has not seen the code and lists undefined terms and skipped steps, and for a doc with results, `verifier` traces every number and claim to the command, file or paper page behind it. The `doc-style` skill gives every Markdown doc one format and a checklist of signs of AI-written prose. A generic sentence is replaced by a fact from a source, or cut.

## When it is worth it

I use it on real repositories where a wrong change costs more than a slower session: libraries, apps, data pipelines, research code and its reports. For a quick prototype or a throwaway script, the checks cost more than they save.

The rest of this post is a reference: what is in the repository, how to install it, how to change it, and how to use it with other agents.

## What is inside

The repository has two parts. The plugins hold the skills, agents and hooks; you install each one on its own from inside Claude Code. The starter is a set of plain files (rules and guides) that a script copies into `~/.claude`.

A skill is a written procedure that you start with a slash command, or that Claude loads when your request matches its description. An agent is a helper Claude starts for one job, with its own model and its own list of tools. Table 1 lists the plugins.

**Table 1: The eleven plugins.**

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

`verify` calls the agents in `auditors`, so installing `verify` installs `auditors` with it. Table 2 lists the starter files and when each one loads.

**Table 2: The starter files, copied into `~/.claude`.**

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

Table 3 lists the five packages.

**Table 3: Skill packages built for other agents.**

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
