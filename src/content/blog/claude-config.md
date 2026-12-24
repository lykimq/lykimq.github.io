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

So every step now has a fixed budget, written in a guide that Claude reads before its first review:

- Code gets at most 2 review rounds. Claude reviews, fixes every blocking finding in one batch, then reviews only that fix, once. If the second round still finds something blocking, Claude stops and asks me.
- Docs and content get 1 review round. After the blocking findings are fixed, only the checks run again (links, sources, quotes), not another reviewer.
- If the first review finds nothing blocking, the review ends there.

Figure 1 shows the path a code change takes.

![Flow from writing a change through checks and at most two review rounds to a commit or a question to me](/images/blog/claude-config/review-budget.svg)

**Figure 1: How a code change is checked.** A change gets at most two review rounds; after that, Claude stops and asks me instead of reviewing again.

- Marks: square boxes are steps, rounded boxes are yes or no questions, the dashed box is where non-blocking findings go.

The budget only works if "blocking" is narrow. In code, a finding blocks when it makes a project check fail, breaks the behaviour the change adds on an input Claude can name, or opens a security hole in the changed lines. In docs, it blocks when the text says something its source does not, gives a wrong number or command, has a broken link, breaks a content rule of the project, or could harm a reader who follows it. Everything else (style, a smoother sentence, a bug in code the change did not touch, a problem with no concrete failing input) is listed in the report with its level and left alone. I read the list and pick by number what I want fixed.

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

## When it is worth it, and how to start

I use it on real repositories where a wrong change costs more than a slower session: libraries, apps, data pipelines, research code and its reports. For a quick prototype or a throwaway script, the checks cost more than they save.

The plugins install one at a time, so you can start with `verify` and `git-safety`:

```text
/plugin marketplace add lykimq/claude-config
/plugin install verify@checked-work
/plugin install git-safety@checked-work
```

`verify` uses the agents in `auditors`, so installing `verify` installs `auditors` with it.

## Using the skills in other agents

The repository has a script, `scripts/build_zips.py`, that builds five ZIP files of plain skills into `dist/` (such as `doc-style`, `repo-audit` and `verify-before-handoff`). They keep only the standard `name` and `description` fields, and each agent becomes a brief inside the skill. Other agents that read the same `SKILL.md` format can load them: per their docs, [Cursor](https://cursor.com/docs/skills) reads `.cursor/skills/` and also `.claude/skills/`, and [Antigravity](https://antigravity.google/docs/skills) reads `.agents/skills/`. I have not tried them there.

The hooks and the tool limits do not carry over, because they are Claude Code features. In another agent, "reviewers cannot edit" is only an instruction in the brief, and nothing enforces it.
