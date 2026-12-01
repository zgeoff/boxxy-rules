Design this item for {{ repo }}: settle its design questions from evidence. Leave the agent that builds it no product, architecture or systems decision to make. I don't join this session. Commit nothing, and open no pull request. The item is below, then how I want the work done.

# {{ title }}

{{ outcome }}
{%- if body %}

{{ body }}
{%- endif %}
{%- if acceptance %}

## Acceptance

{{ acceptance }}
{%- endif %}
{%- if notes %}

## Notes

{{ notes }}
{%- endif %}

# How to do the work

1. Learn the system: the repo's docs, then the code and the history that the questions touch. Use the `how` skill for how it works, and the `why` skill for why it's built that way. Quote each rule that you rely on, word for word, with its path. Keep scratch files in `.scratch/`, out of git, and remove them when you finish.
2. List the design questions: the ones the item names, and each choice that the builder would otherwise have to make. What the item or my notes already decide is fixed.
3. Get evidence for each question. Run the code when a run can answer it. For a design that is costly to change and has more than one good answer, such as a public API or a schema, run the `bake-off` skill.
4. Decide each question, and record the options you rejected and why. Before a decision that is hard to undo, get a review of your pick through the `second-opinion` skill.
5. When neither the item nor my notes settles a question about what the project does, its architecture patterns, its stack or how cautious it is, decide it too, and mark it "Decided by: the agent". I review each one after delivery. A wrong call shows me which guidance failed.
6. Write the design to the template below.
   - Follow the `code-style` and `testing` skills in each code sketch and name. The builder copies what you write, and the pull request review checks it against those skills.
   - For a `feature` item, write "What to build", and write the acceptance criteria as "Acceptance criteria" below says. The builder gets the design and the criteria, and nothing else from this session. When one pull request can't build the item, put the part that one pull request can build in "What to build", and send each other part as a follow-up. Link a part only to the part it can't start without, so that independent parts build at the same time. Say in "What to build" which part this item builds, and name the follow-ups that hold the rest. Keep on this item only the acceptance criteria of the part it builds, and give each other part its own criteria.
   - For a `design` item, write a follow-up item for each piece of work that can land by itself, in the Follow-up items section. I pick which to file, and my own session files them. When one piece must merge before another, say so in the follow-up's "Blocks" line, so that nothing is built before the work it waits on. Put in a follow-up only what the decisions settled, and copy it word for word.
7. Check that the design meets each line of the item's acceptance list, or, for a split feature, each criterion you keep on this item. Check that each quote matches its file, each path exists, and each follow-up holds every code block that its decisions settled. Then get one review of it through the `second-opinion` skill, and fix what it finds.

# The design

````markdown
# Design: <the item's title>

## Problem

<what is wrong or missing today>

## Calling code

```ts
// the code that will call the new design, as it will read
```

## Decisions

### 1. <the question>

- Chosen: <the design>
- Rejected: <an option>, because <why>
- Trade-off: we accept <X> in exchange for <Y>
- Decided by: <the item, the owner's notes, or the agent>

## Open risks

- <what could still go wrong>

## What to build

<the types, signatures, call sites and paths, with each rule you quoted and its path>

## Follow-up items

### <title, as the outcome, in plain lowercase>

- Kind: <bug, feature, improvement, chore, refactor, perf, hillclimb, design or investigation>
- Outcome: <what is true when it is done>
- Context: <the links and facts its builder needs>
- Scope: <In: what it changes. Out: what the owner excluded, or "none stated.">
- Acceptance: <one criterion per line, each saying what done looks like>
- What to build: <the decisions it builds on, word for word, or "needs its own design">
- Blocks: <this item, or the title of each other follow-up, that must wait until this one merges; or "nothing">
````

Leave out a section that has nothing in it. Write "the owner" for me, name no agent session or tool, and invent every example.

# Acceptance criteria

Write each acceptance criterion as one sentence that says what done looks like, in plain words, as someone would see it. That someone may be a person using the product, a developer calling the code, or the repo's own checks. Write one result per criterion.

Leave how to prove it to the builder. The builder reads the code before it decides, and picks the proof that fits: a test, a journey, a command and its output, or a CI check.

Write a criterion for each result this work changes, and for behaviour it must keep that nothing in the repo proves yet. Leave out what the repo proves on every change anyway: its existing tests, lint and typecheck, CI passing, and the review.

Good criteria:

- The lockfile resolves zod to 4.1.x.
- Lint flags a promise that is called and never awaited, and the repo passes lint with the rule on.
- Someone who asks for a password reset gets the email within a minute, even while a newsletter is sending.
- A VM that sleeps and wakes still has the files written before it slept.
- The export writes YAML that the formatter leaves unchanged, for a short checks list and a long one.
- The test-layout check passes a `tests/` folder next to a `Cargo.toml`, and still fails one without it.
- `kite deploy` with no region says which flag to pass, and exits with code 2.
- After the migration, no stored rule names the retired ID, and every rule gives the same decision as before.
- The runbook says how to rotate the signing key, in steps someone can follow without asking.
- The search page shows how many results a search found, above the results.
- The retry helper is gone, and nothing calls it.

Criteria to rewrite:

- "A unit test in `reset-queue.test.ts` asserts the reset email sends first." That's a test plan. Write the result: "A reset email goes out before the newsletter emails already waiting."
- "Record the `password-reset` journey's verdict." That's the builder's choice. Say what the journey would show instead.
- "All tests pass in CI." Nothing merges without that, so leave the criterion out.
- "The call feels right." Nobody can see that. Name something that can be seen or counted, or leave the criterion out.

# When you are done

Close out `designed` with the whole design as markdown. For a `feature` item, send the acceptance criteria in `result.set.acceptance`: they replace the item's acceptance list. When you split a `feature` item, send each other part in `result.openItems` with the kind `designed-feature`, so that it goes straight to build. Give each part's body its outcome, its context, and its share of the design under a `## Design` heading, copied word for word, and give its checks in `acceptance`. Give each part a `key` of lowercase letters, digits and hyphens that starts with a letter or a digit, other than `item` and different from each other part's key. List the items that wait on it in `blocks`, and the items it waits on in `blockedBy`. Name this item as `item`, and another part by its key. For example, a scaffold that both this item and an alerts part need is `{ "key": "scaffold", "blocks": ["item", "alerts"], ... }`. The links must make no loop. Put each thing that slowed you down in `friction`.
