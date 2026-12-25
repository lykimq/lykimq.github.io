---
title: How I make Claude Code check its own work, and when I make it stop
description: What went wrong when I let an AI agent write code fast, the plan, checks, reviewers and review limit I use now, and how far I trust the result.
date: 2026-12-24
tags: [claude-code, tooling]
---

I write code with Claude Code every day. Over time I packaged the way I work into [claude-config](https://github.com/lykimq/claude-config): eleven plugins (packages of skills, agents and hooks that Claude Code installs) and a starter config for `~/.claude`. This post is what I learned along the way: what went wrong, what I changed and why, and how far I trust the code that comes out. The [README](https://github.com/lykimq/claude-config#readme) has the reference.

## Fast code I could not review

An AI agent writes code faster than I can review it, and that speed was my problem:

- Volume: one request produced hundreds of lines. I can review a small diff (the lines a change touches) line by line; a large one I can only skim.
- Tests that prove nothing: written after the code, by the same reasoning, they checked what the code does, not what it should do.
- "Done" without proof: Claude said "done" when the tests had not run, and when asked to review its own code it accepted the reasoning that had produced it.
- Drift: without a plan, each change solved the problem in front of it, and logic got duplicated.
- Tokens and memory: everything Claude reads stays in the context (the text the model sees on each turn) and is paid for again each turn. A new session remembers nothing, and a long one is compacted into a summary that loses what earlier steps decided.

The usual fixes did not help. A persona prompt ("You are a senior engineer") changed how the agent sounded, not what it handed back. More rules in `CLAUDE.md`, the instruction file loaded at the start of every session, were sometimes ignored. Many shared skills (written procedures for the agent) filled the context with advice that did not fit the project.

So I made the process slower at the right places. Every change that reaches me should be planned, small enough to check, readable, tested, reviewed by someone other than the writer, and reported with the commands that ran.

## A plan before any code

For a large task (more than about 3 files or 100 changed lines, shared code or a public interface), my rules send Claude to Plan mode, where it can read but not edit. It writes the steps in order, the files each one touches and the check that proves each step. For a plan that commits the project to a design, Codex CLI (OpenAI) and Antigravity (Google) read the draft and list its weak points.

After I approve, Claude writes code in small steps, each with its own check. If a small step's check fails, the bug is in the few lines it changed; after a large change it could be anywhere. The plan file records what is done and decided, so a new session picks up from the file. I review the design once, in the plan, and then each small diff against it.

## Rules are text, hooks are scripts

A rule in `CLAUDE.md` is text: Claude reads it and can decide it does not apply this time. A hook is a script that Claude Code runs on its own, whether Claude agrees or not. So the few limits I never want broken are hooks:

- `git-safety` checks every shell command and denies push, rebase, amend, `--no-verify`, `git add .` and commands that delete work.
- A Stop hook sends Claude back once when it tries to end its turn after editing code without finishing the check below.
- `comment-limit` sends Claude back to shorten a comment over two lines in Python, Kotlin, Rust, OCaml, TypeScript, JavaScript, Astro, shell or C.

When I give the same instruction twice, it becomes one line in `CLAUDE.md`; when a rule turns out to have no exceptions, it becomes a hook.

## One check before every hand-off

`/verify:verify-change` is a skill that Claude follows after every code change: the project's formatter, linter, type checker and tests; a readability pass; a test for each new behaviour; a code review of the final diff; and, by what the diff touches, a performance, security, real-run or docs check. It ends with a table, one row per step with the command and its exit code, and the line `verify-change: done`, written only when no step failed or was skipped. That table is why I no longer take "done" on trust.

Tests get the strictest rules, because an agent left alone writes many, and all of them pass:

- Critical behaviour only: what would silently corrupt results or data if it broke. One test per behaviour, not per code path.
- A new test must fail without the change. Claude shows the failure first, then the pass.
- In core logic such as a parser, a general rule (a round-trip, an order, a range) gets a property test, which checks it on many generated inputs.
- A test is never weakened to make it pass.

## A reviewer that did not write the code

An agent is a helper Claude starts for one job, with its own model and tools. My review and audit agents (security, design, code, tests, docs, performance) have no Edit or Write tool: a reviewer reports, and the code stays as it was until Claude, the writer, fixes it. Each gets the code and the spec, not Claude's conclusion, because a reviewer handed the conclusion tends to confirm it.

Claude reviewing Claude still shares blind spots, so I ask a second vendor, Codex CLI or Antigravity, where a mistake costs the most: a complex plan, complex core logic, a bug that two fixes did not solve, and a diff that touches input, files, network or secrets. Claude checks each of their findings in the code before acting on it.

## Why I stopped reviewing forever

This is the part I got wrong for longest. My first way was a loop: review, fix one finding, review again. A review always finds something, often a rare input that would almost never happen or a sentence that could read a little better. Every round reread the whole change, the diff grew, and the session cost time and tokens without the change getting any safer.

The review inside that check now has three moves (Figure 1). Claude reviews the whole diff once and collects every finding. It fixes them together, in one batch. Then it reviews only the fix, and that second review is the last; docs get one round. If the last round still finds something that must be fixed, Claude stops and asks me.

![Flow of a change through checks and at most two review rounds](../../assets/blog/claude-config/review-budget.svg)

**Figure 1: How a code change is checked.** A change gets at most two review rounds; then Claude stops and asks me.

- Marks: square boxes are steps, rounded boxes are yes or no questions, the dashed box is where the other findings go.

Findings are split in two. A must-fix finding makes a check fail, breaks the behaviour the change adds on an input Claude can name, or opens a security hole in the changed lines. Those are always fixed. The rest (style, a bug in code the change did not touch, a problem with no concrete failing input) never starts another round: Claude fixes what it can in the same batch and lists the others for me.

The review reads the diff, not the whole repository: the diff is what this change can have broken. A reviewer of a small diff looks at every line, while a reviewer of a whole codebase skims and reports old code. The whole repository gets its own read, less often, with `/auditors:audit`. And a finished step is closed: later steps do not review it again.

## A tester that looks at the screen

The tester came from a bug that no test and no review caught. In my Bible app, a chapter's People list showed "Ephraim, aged 1737": the data had linked the town Ephraim of John 11:54 to Joseph's son, and nothing put an upper bound on an age. The code was correct and the value was absurd. Only someone looking at the screen would see it.

So `/qa:explore` hands a finished feature to an agent that works like a human tester. It reruns the checks saved from earlier bugs. Then it computes every value the feature's screens would show, for every item, and asks of each whether it makes sense: an age within a human life, a person and not a town. Last, it walks the UI on an emulator or a phone as a user would.

The tester never fixes anything. Each bug becomes a row in a file, and its pattern (a bug class) goes to every later code review, so new code is checked against the bugs the project has already had.

## A small context, and memory in files

`CLAUDE.md` stays in the context for the whole session, so every line costs tokens on every turn. Claude makes it worse: asked to add a rule, it writes a paragraph with a reminder in capitals. In a long file some rules get followed and others missed, and two rules written months apart contradict each other. So my global file stays under 50 lines, language rules load only when a file of that language opens, and `/config-audit:config-audit` looks for duplicates and contradictions.

A skill or agent also loads only when it is called, and the heavy ones only when I type their command. An agent answers in a fixed shape, such as "at most 5 findings, each with file:line", and long logs go to a file.

And because Claude forgets, nothing that must last stays only in the chat: the tester's bug classes and a log of mistakes found in docs keep past mistakes, and a session with work left ends with a hand-off prompt I can paste into a new one.

## Code I can review

Review is easier when the code is easy to read, so one rule file tells Claude how to write it. It reuses before it writes: code already in the repository, then the standard library, and only then new code. A function is named with a verb and what it acts on (`parse_invoice`). Variables use the domain's words (`order_count`, not `oc`), and a value carries its unit (`timeout_s`). A function does one thing and fits on about 30 lines, but Claude splits by meaning, not to reach a number. There is one copy of each piece of logic and no dead code. The global rules name no formatter or test runner; each language rule does, so the same setup works in my Python, Rust, OCaml and Kotlin repositories.

Changing code that already works is where an AI change breaks things without any error showing. So a refactor, a speed-up (`/verify:speedup`) and a deletion (`/verify:shrink`) follow one loop: pin the behaviour with tests or saved outputs of the old code, change one thing, show the behaviour is the same, and only then keep the step. A speed-up must also show its gain in a benchmark.

## Papers and docs: quote the source

Claude also reads papers for my research code, and this is where it goes wrong most quietly, because the answer reads well whether or not it is true. After a compaction it remembers that a paper said something but not the sentence, the page or the conditions behind a number. So the `researcher` agent must quote the sentence behind each point with its page, report only numbers the source states, and say plainly when the literature does not answer the question.

Docs get the same treatment: one doc is the source of each number, a reviewer reads the doc cold, and a verifier agent traces every number to the command, file or page behind it.

## How far I trust the result

None of this makes the AI faster. What it gives me is a change I can trust to a known degree. When one reaches me with `verify-change: done`, I know the checks ran and passed, each new behaviour has a test that failed without it, a reviewer that did not write the code read every changed line, and a large change follows a plan I approved.

That is evidence, not proof. It does not tell me that behaviour without a test is right, that the change works with code outside the diff, or that the reviewer saw what the writer missed: unless a second vendor is called, both are Claude. So a passed change is checked and reviewed code, not proven code, and I still review each small diff myself.

The setup also has weak points:

- Only hooks and permission settings can stop an action; the rest is guidance Claude can skip.
- The Stop hook is a reminder, not a gate. It looks for the `done` line, not for the commands behind it, and sends Claude back only once. So I check the table.
- The writer sorts the findings. Claude decides what is must-fix, so a wrong sort leaves a real bug in the list. So I read the list.
- The limits (2 review rounds, 100 lines before a plan, 30 lines per function) are numbers that fit my projects, not measured optima.
- It costs tokens and time. One Codex review took about 35,000 tokens and 1.5 minutes (standard setting, a 4-file text diff), so I keep outside reviews for the risky cases.
- `git-safety` guards against mistakes, not a hostile command, and the hooks exist only in Claude Code.

So I use it where a wrong change costs more than a slower session: libraries, apps, data pipelines, research code. For a throwaway script the checks cost more than they save. And three jobs stay mine: approve the plan, review each small diff, and decide which findings matter.
