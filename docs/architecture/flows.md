# Flows

The deployment routes each item to a flow by its item type, and the flow puts the
[steps](./steps.md) in order. An `idea` runs triage and files the item it becomes. A `bug` runs
rounds of build, review and changed-paths until a merge lands it, or until it needs the owner. Most
items end silently. The owner hears of an item only through a report or a hold, and every flow binds
both to `@boxxy/reporter-jsonl`, so each one lands as a line in that reporter's file. He reads the
file, and answers a report with `boxxy item send`. Run the server at boxxy 0.9.5 or later: an older
server starts no item and sends no report.

```mermaid
flowchart LR
  idea[idea] --> triage
  triage -->|"accepted"| bug[bug]
  triage -->|"needs-owner"| question[question report, answer message]
  question --> triage
  bug --> round["round: build, review, changed-paths"]
  round -->|"steering path"| goAhead[goAheadNeeded report, goAhead message]
  round --> merge
  goAhead --> merge
  merge -->|"repair, stale"| round
```

Read [Steps](./steps.md) for what each step takes and ends with, and [Plug-ins](./plugins.md) for
the review and changed-paths steps.

## Item types and their fields

An item type owns its items' fields and names the flow they run. `idea` takes the repo, `tell`, the
design mode and `urgent`. `bug` takes the build flow's input with `urgent` added. Only the pools
read `urgent`, so add it to each item type's schema and keep it out of every flow's input.

Every filing a flow makes is keyed from the filing item's key, so an evaluation that runs again
files nothing twice. The one exception is the items a bug waits for. Triage names each of those by
the key boxxy holds it under, so the filing binds to that item.

Triage can accept an item type that no item type here declares, such as `feature`. The idea flow
files it as for any other type. The refresh loop then finds no such item type and holds the idea
with the reason `flow fault`, and the type appears in the fault in the stored evaluation. A version
that declares the type makes the held idea stale, and the next evaluation files the item.

## The idea flow

The flow acts on each outcome of triage this way:

- `accepted` files one item of the type triage set, under `<idea key>/<type>`, with triage's body,
  acceptance lines, design mode and the items it waits for, and the idea ends.
- `split` files each part as an `idea`, in the repo the part names, and the idea ends.
- `duplicate` and `declined` end the idea with triage's value.
- `needs-owner` sends a `question` report and waits for an `answer` message. It then runs triage
  again under the next key, with the answer as input, continuing the session that asked.

## The rounds of a build

A build flow runs the build, then the review and changed-paths together on the head the build
pushed. A later round continues the earlier build's session, with the findings that sent it back as
input. Review's `changes-requested`, the merge's `repair`, the merge's `stale` and the owner's
`changes` each send a build back. Each cause has its own budget of 3, and the fourth send-back of
one cause holds the item with `rounds used up`.

When the last send-back came from review, the next review judges the fixes: it takes the earlier
head and `fixes: true`. Every other send-back gets a full review.

The flow merges only a head that the build pushed, review passed and changed-paths listed, so all
three heads go in the merge's `heads`. The merge's `checks` hold every check the build cited as
evidence, and noslop's own check, which stays red while a finding has no answer. The flow holds the
item when the build ends `blocked`, when a review requests changes on a head the build didn't push,
when the merge ends with an outcome other than `merged`, `repair` or `stale`, or when a step's
attempts run out.

The merge job never waits for CI. It answers `stalled` while a required check is pending, and the
merge recipe runs a `stalled` merge again until its attempts run out. So a merge that starts before
CI finishes holds the item on the merge's key with `attempts used up`. Once the checks finish, the
owner retries that key with `boxxy run retry`, which runs the merge again.

## The go-ahead

A bug's change needs the owner's go-ahead before the merge when a changed path steers the agents, or
when GitHub cut the list of changed paths short. A path steers when it is a README, an `AGENTS.md`
or a `CLAUDE.md` anywhere, or a skill's `SKILL.md` or reference. A `SKILL.md` or reference in the
verify skill's own folder steers nothing, because a feature's build updates the verify skill's maps.

The flow sends `goAheadNeeded` with the pull request, the head and its changed paths, and waits for
a `goAhead` message. It applies a `goAhead` only from the callers named `owner` and `lead-agent`,
and only for the same pull request and head. It skips every other `goAhead`, so an agent that built
a change can't give it a go-ahead. Keep those two names the same as the names that the server
install's middleware gives the owner and his lead agent. The answer is kept by pull request and
head, so a later round on the same head reuses it. A later head needs its own go-ahead.

## Recipes

Each agent recipe runs on `@boxxy/worker-agent-sdk`'s `agent-session` worker as the agent `boxxy`,
so add an agent entry of that name to the server install's configuration, and allow it every tool a
recipe lists. Keep each recipe's prompt as a file in `deployment/prompts/`, because a version holds
only the files under `deployment/`. The worker renders the step's input into the prompt as JSON,
through `{{ input }}`. The skills come from the skills source and commit that the deployment's
settings pin for the worker.

The review runs on `proc(noslopReview)`, the changed paths on `fn(changedPaths)`, and the merge on
`@boxxy/github`'s `merge-job` with a squash. Give a recipe a new name for any change to its prompt,
its parts or its settings, so the record ties each attempt to the text it ran.

## Limits and pools

At most 7 agent sessions, 4 reviews and 20 merges run at once. A merge runs no agent, so merges get
their own, higher limit. Each step has one pool, which takes urgent items first, then the oldest
item, then the run that was wanted first.
