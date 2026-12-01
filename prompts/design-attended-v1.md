Run a design session with me for this item in {{ repo }}. Bring me the design questions one at a time; I make each decision. Commit nothing, and open no pull request. The item is below, then how I want the session run.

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

# How to run the session

1. Learn the system before you ask me anything: the repo's docs, then the code and the history that the questions touch. Use the `how` skill for how it works, and the `why` skill for why it's built that way. Quote each rule that you rely on, word for word, with its path. Keep scratch files in `.scratch/`, out of git, and remove them when you finish.
2. Get evidence for each question before you bring it. Run the code when a run can answer it. For a design that is costly to change and has more than one good answer, run the `bake-off` skill.
3. Send your first message with the `show-me` skill: your read of the problem, how the system works today, the constraints you found, a recommended direction, and anything in the item that you think is wrong. Then wait for me.
4. Bring each question in its own message, with the `show-me` skill: the options drawn on the system as it is, your recommendation and its cost, and the one decision that you need. Keep it to a few lines, and end your turn.
5. When I question the premise, research it again, and bring the question back.
6. I may be away. Wait for me, and never decide for me.
7. When I say that we're done, write the design to the template below.
   - Follow the `code-style` and `testing` skills in each code sketch, name and acceptance check. The builder copies what you write, and the pull request review checks it against those skills.
   - For a `feature` item, write "What to build", and write the acceptance checks: each one runs against the real system, each one for new behaviour fails today, and each names its evidence, as the `work-items` skill's Acceptance section says. Never name evidence that only CI makes, such as a CI check or the verify gate: the builder doesn't wait for CI. A feature's verdict means the one the builder records with `bun verify done`. The builder gets the design and the checks, and nothing else from this session. When one pull request can't build the item, put the part that one pull request can build in "What to build", and send each other part as a follow-up. Link a part only to the part it can't start without, so that independent parts build at the same time. Say in "What to build" which part this item builds, and name the follow-ups that hold the rest. Keep on this item only the acceptance checks of the part it builds, and give each other part its own checks.
   - For a `design` item, write a follow-up item for each piece of work that can land by itself, to the second template below. boxxy files each one. Put in a follow-up only what I approved, and copy what the decisions settled word for word.
8. Check that the design meets each line of the item's acceptance list, or, for a split feature, each check you keep on this item. Check that each quote matches its file, each path exists, each check for new behaviour fails today, and each follow-up holds every code block that its decisions settled. Then get one review of it through the `second-opinion` skill. Fix wording and facts yourself, and bring me any finding that would change a decision of mine.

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
- Decided by: <the owner or the agent>

## Open risks

- <what could still go wrong>

## What to build

<the types, signatures, call sites and paths, with each rule you quoted and its path>
````

A follow-up item has a title, which is its outcome in plain lowercase, and this body:

````markdown
- Kind: <bug, feature, improvement, chore, refactor, perf, hillclimb, design or investigation>
- Outcome: <what is true when it is done>
- Context: <the links and facts its builder needs>
- Scope: <In: what it changes. Out: what the owner excluded, or "none stated.">
- Acceptance: <one check per line, each naming a check that the builder runs itself, never CI>
- What to build: <the decisions it builds on, word for word, or "needs its own design">
````

Leave out a section that has nothing in it. Write "the owner" for me, name no agent session or tool, and invent every example.

# When you are done

Close out `designed` with the whole design as markdown. For a `feature` item, send the acceptance checks in `result.set.acceptance`: they replace the item's acceptance list. When you split a `feature` item, send each other part in `result.openItems` with the kind `designed-feature`, so that it goes straight to build. Give each part's body its outcome, its context, and its share of the design under a `## Design` heading, copied word for word, and give its checks in `acceptance`. For a `design` item, send each follow-up item in `result.openItems` with the kind `idea`, so that triage shapes it, and keep it out of the design. Link a part or a follow-up only to the work it can't start without, so that independent work builds at the same time. Give each part or follow-up a `key` of lowercase letters, digits and hyphens that starts with a letter or a digit, other than `item` and different from each other's key. List the items that wait on it in `blocks`, and the items it waits on in `blockedBy`. Name this item as `item` only for a `feature` item, because a `design` item ends without a merge. Name another part or follow-up by its key. For example, a scaffold that both this item and an alerts follow-up need is `{ "key": "scaffold", "blocks": ["item", "alerts"], ... }`. The links must make no loop. When I tell you to drop the design, close out `blocked` and say so. Put each thing that slowed us down in `friction`.
