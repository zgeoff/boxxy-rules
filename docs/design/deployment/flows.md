# Flows, item types and policy

Read this before you build a flow, an item type or the policy; build it in the
[build order](./README.md#build-order). The flows put the [steps](./steps.md) in order: triage, an optional
design, then rounds of build, review and merge until the work lands or needs the owner. The item
types route each item to a flow, each flow binds its own recipes and reporters, and the policy sets the limits, the pools and
the schedules. Most items end silently: the owner hears of one only through a report this doc lists,
or a hold.

## Shape

```mermaid
flowchart LR
  idea[idea flow] -->|"files an item of the type triage set"| build[build flow]
  idea --> designOnly[design-only flow]
  build --> round["round: build, review, changed-paths"]
  round -->|"steering path"| goAhead[go-ahead report, await message]
  round --> merge
  goAhead --> merge
  rollout[rollout flow] -->|"files one item per repo"| build
```

## Contracts

### The item types

- `idea` runs the `idea` flow, and reports `question` when triage needs the owner.
- `bug`, `improvement`, `chore`, `refactor`, `perf`, `hillclimb` and `designed-feature` each run
  their own build flow, `build-<type>`, and report `designWanted`, `goAheadNeeded` and `landed`.
- `feature` runs `build-feature`, which designs first, and reports the same.
- `design` and `investigation` run the `design-only` flow, and report `designWanted` and
  `followUps`.
- `rollout` runs the `rollout` flow, and reports `summary`.
- `audit` runs the `audit` flow, and reports `followUps`.

Every flow also binds boxxy's `item.held` fact to the lead agent, so each hold reaches the owner.
Each binding uses [the atc reporter](./plugins.md#the-atc-reporter), whose settings name the lead
agent's session.

Each item type owns its items' fields and routes each item to its flow. Each item type that runs the
build flow gets its own build flow, because each has its own build recipe; one function makes them
all, so they differ only in that recipe. A build flow's `input` names only the fields it reads, so
`urgent`, which only the pools read, stays out of it.

```ts
// deployment/src/flows/build-flows.ts
const toLead = { via: atcMessage, settings: { session: 'lead' } };

// one build flow per item type, named `build-<type>`, with that type's build recipe
export function makeBuildFlow(type: string, buildRecipe: Recipe<typeof build, AnyWorker>) {
  return defineFlow({
    name: `build-${type}`,
    input: buildInput, // repo, tell, designMode, body, acceptance, waitsFor, rollout
    steps: { design, build, review, changedPaths, merge },
    recipes: {
      design: designV2,
      build: buildRecipe,
      review: reviewNoslopV1,
      changedPaths: changedPathsV1,
      merge: mergeSquashV1,
    },
    reports: { designWanted, goAheadNeeded, landed },
    receives: { designed, goAhead },
    reporters: { designWanted: toLead, goAheadNeeded: toLead, landed: toLead },
    facts: { 'item.held': [toLead] },
    run: runBuild, // the outline below
  });
}

export const buildBugFlow = makeBuildFlow('bug', buildBugV2);

// deployment/src/flows/item-types.ts
const buildFields = buildInput.extend({ urgent: z.boolean().default(false) });

export const bug = defineItemType({ name: 'bug', schema: buildFields, flow: buildBugFlow });
```

### The idea flow

Triage shapes a rough idea, then files the item it becomes, keyed from the idea's own key, and ends.

- `accepted` files one item of the type triage set. Its fields carry triage's outcome, as below.
- `split` files each part as an `idea`.
- `duplicate` and `declined` end the item with that reason.
- `needs-owner` sends a `question` report and awaits an `answer` message, then runs triage again
  with the answer, under the next key.

```ts
// deployment/src/flows/idea.ts, the `accepted` branch
const { type, designMode, body, acceptance, waitsFor } = triaged.value;
const { repo, tell } = item.fields;
// not awaited: a hand-off, so the idea ends now, whatever the new item does
items.file(type, `${item.key}/${type}`, {
  title: item.title,
  fields: { repo, tell, designMode, body, acceptance, waitsFor, rollout: null },
});
return end('accepted');
```

### The build flow

```ts
// deployment/src/flows/build.ts, in outline
async run(item, { design, build, review, changedPaths, merge }, { items, reports, messages }) {
  // wait for each item triage said this one waits for
  for (const waited of item.fields.waitsFor) {
    await items.file(waited.type, waited.key, waited.filing);
  }

  let designed: Designed | null = null; // { location, acceptance }
  if (item.fields.designMode === 'attended') {
    const { title } = item;
    const { repo, body, acceptance } = item.fields;
    const wanted = { title, repo, body, acceptance, reply: 'designed' };
    reports.designWanted.send('design-wanted', wanted);
    designed = await messages.next('designed'); // the session files its own parts
  } else if (item.type === 'feature') {
    designed = await runDesign(design, item); // the design step; the flow files its parts
  }

  let findings: string[] = [];
  let findingsFromReview = false; // true only when review's `changes-requested` sent the round back
  let earlierHead: string | null = null;
  // by pull request and head: a go-ahead is read once, and never reused for another pull request
  const goAheads = new Map<string, GoAhead>();
  for (let round = 1; round <= 13; round += 1) {
    const built = await build.start(`build/${round}`, { ...brief(item, designed), findings },
      { continues: round > 1 ? `build/${round - 1}` : null });
    if (built.outcome !== 'built') return hold(`build ${built.outcome}`);
    fileOpenItems(items, item, built.value.openItems);

    const { pullRequest, head, unusual } = built.value;
    if (item.fields.rollout !== null && unusual !== null) {
      return end('flagged', { pullRequest, note: unusual }); // before review, unmerged
    }

    const [reviewed, changed] = await Promise.all([
      // `fixes`: the last review requested changes, so this one judges the fixes
      review.start(`review/${round}`, { pullRequest, head, earlierHead, fixes: findingsFromReview }),
      changedPaths.start(`changed-paths/${pullRequest.repo}/${pullRequest.number}/${head}`,
        { pullRequest, head }),
    ]);
    earlierHead = head;
    // `changes-requested`: findings = reviewed.value.findings; findingsFromReview = true; continue
    // (counted per cause). Every other send-back sets findingsFromReview = false.

    if (needsGoAhead(changed.value)) {
      const paths = changed.value.paths;
      // keyed like the lookup: a repair round on the same pull request and head reuses the answer
      const at = `${pullRequest.repo}/${pullRequest.number}/${head}`;
      reports.goAheadNeeded.send(`go-ahead/${at}`, { pullRequest, head, paths, reply: 'goAhead' });
      const answer = goAheads.get(at) ?? (await nextGoAhead(messages, pullRequest, head));
      goAheads.set(at, answer);
      // `stop`: end('stopped'). `changes`: findings = answer.findings; continue (counted per cause)
    }

    const checks = cited(built);
    // keyed by round too: a repair round on an unchanged head starts a fresh merge
    const merged = await merge.start(`merge/${head}/${round}`, { pullRequest, heads: [head, reviewed.value.head, changed.value.head], checks });
    // `merged`: report `landed` when the item asked to hear, then end('merged')
    // `repair`, `stale`: send back with the cause; anything else: hold with the outcome's name
  }
  return hold('rounds used up');
}
```

Each send-back cause has its own budget of 3: a review's `changes-requested`, a merge's `repair`, a
merge's `stale`, and the owner's `changes`. The fourth send-back of one cause holds the item with
`rounds used up`. The loop bound of 13 is one first round plus four causes of 3.

### The design-only flow

A `design` item runs the `plan` recipe and an `investigation` item the `investigation` recipe, each
on the `design` step; an attended one sends `designWanted` and awaits `designed`, as the build flow
does. The flow then sends `followUps` with the suggestions, files none of them, and ends
`designed`. The owner picks which to file, and his lead agent files them.

### The rollout flow

A rollout makes one change across many repos and reports once. Its fields name the repos, the item
type each child takes, and the change: a title, a body and acceptance lines.

- The flow files one child per repo, keyed `<rollout key>/<repo>`, with the field `rollout` set to
  its own key, and awaits them all.
- Each child runs as an ordinary item of its type. When its builder's `built` names something
  `unusual`, the child ends `flagged` before review, with its pull request open and unmerged, and
  the value `{ pullRequest, note }`.
- Once every child has ended, the flow sends `summary` from the children's results: the repos that
  merged, each flagged repo with the pull request and the note from its end value, and each other
  end with its reason. It then ends `reported`.

A child that holds keeps the rollout waiting, and its hold reaches the owner like any other.

### The audit flow and the schedules

The audit flow and its schedule land after the first build, as
[the build order](./README.md#build-order) says.

```ts
// deployment/src/policy/schedules.ts
const audits = ['architecture', 'ci', 'cost', 'delivery', 'docs', 'mistakes', 'verification'];

export const weeklyAudits = defineSource({
  name: 'weekly-audits',
  on: schedule('0 6 * * 1', { timezone: 'UTC' }),
  file: ({ firedAt }) =>
    audits.map((name) => ({
      key: `audit/${name}/${firedAt.slice(0, 10)}`,
      type: 'audit',
      title: `Weekly ${name} audit`,
      fields: { skill: `audit-${name}` },
    })),
});
```

The `audit` flow runs one `audit` step, sends `followUps` with the report's location, its summary
and its suggestions, and ends `reported`. The cost and delivery audits read the record through
pepys, so the agent that reviews how the factory runs is ordinary work, measured like the rest.

### Reports and messages

The reports:

- **`question`**, when triage ends `needs-owner`: the question, and the message that answers it.
- **`designWanted`**, when an item needs an attended design: the title, the repo, the body, the
  acceptance lines, and the message that answers it.
- **`goAheadNeeded`**, when a head changed a steering path: the pull request, the head and the
  steering paths.
- **`landed`**, when an item filed with `tell: true` merged: the pull request and the merge commit.
- **`followUps`**, when a doc-only item or an audit ends: the location and each suggested item.
- **`summary`**, when a rollout's children have all ended: what merged, what was flagged and why,
  and every other end.

The messages:

- **`answer`**, from the lead agent for the owner: the answer to triage's question.
- **`designed`**, from the attended design session: the design's location and its acceptance lines.
  The session files the design's parts itself.
- **`goAhead`**, from the owner or his lead agent, which sends one only on his word: the pull
  request as `{ repo, number }`, the head, and `merge`, `changes` with findings, or `stop`.

### The steering paths

```ts
// deployment/src/policy/steering.ts: a plain module the flows import
export function isSteering(path: string): boolean;
// true for: every SKILL.md and skill reference, except the verify skill's own folder; every
// README.md; and AGENTS.md and CLAUDE.md anywhere
```

`needsGoAhead` is true when any changed path is steering, or when `changed-paths` was truncated.

### Limits and pools

```ts
// deployment/src/policy/limits.ts
export const limits = [
  defineLimit({ name: 'agent-sessions', max: 7, counts: { worker: [agentSession, atcSession] } }),
  defineLimit({ name: 'reviews', max: 4, counts: { step: review } }),
  defineLimit({ name: 'merges', max: 20, counts: { step: merge } }), // a merge waiting on CI holds no session
];

// urgent work first, then the oldest item, then the run wanted first
export const pools = [triage, design, build, review, changedPaths, merge, audit].map((step) =>
  definePool({
    name: step.name,
    takes: { step },
    order: (run) => [run.item.urgent ? 0 : 1, run.filedAt, run.wantedAt],
  }),
);
```

- Every item type's schema has `urgent: z.boolean().default(false)`, which the pools read through
  `run.item` and no flow's `input` declares. The owner, or the lead agent
  for him, marks an item urgent by editing that field.

## Constraints

- Every filing a flow makes is keyed from the filing item's key, so a second evaluation files none
  twice.
- An open item names its repo when its fix belongs in another; the flow files it there with that
  repo in its fields, and in the item's own repo otherwise.
- The flow merges only a head that review passed, that `changed-paths` listed, and, when a path
  steers, that the owner's `goAhead` named. Each of those heads goes in the merge's `heads`.
- A `goAhead` message for another pull request or head is skipped, never applied.
- A `goAhead` message whose sender (`by`) is neither the owner nor his lead agent is skipped, never
  applied. The server install's middleware names every agent as its own caller, so the agent that
  built a change can't give it a go-ahead. The owner trusts his lead agent to speak for him.
- A `changes` answer sends the build back with the owner's findings, and a later head needs its own
  go-ahead.
- Every `check` evidence the build cited goes in the merge's `checks`.
- A rollout child never merges a head its builder flagged.
- An attended design adds no seat: the owner's capacity is his own.

## Decisions

- **The owner hears only through these reports and holds.** Everything else ends silently, as 90 in
  100 of his items should.
- **The go-ahead reads git's changed paths** for what steers the system.
- **The steering list is skills, readmes, `AGENTS.md` and `CLAUDE.md`.** A change to
  `.github/workflows/` merges without a go-ahead: the owner asks for those changes himself.
- **Triage's `needs-owner` sends a question and awaits the answer,** which reaches triage's next
  run as input. The option turned down is a hold and a retry, which loses the answer.
- **A rollout reports once,** with the flagged remainder, so the owner looks only at what the agents
  found unusual.

## Designer's calls and assumptions

- **Waiting on another item binds to it through a filing under its key.** A filing under a key the
  store holds files nothing and binds the handle to that item, which resolves when it ends. Triage
  names the waited item's key and type, read from boxxy. The option turned down is a hold the owner
  releases, which would reach him for every dependency.
- **The steering list adds `AGENTS.md` and `CLAUDE.md` to the skill and readme paths of
  `rules.yaml`'s sign-off rules,** because agent instructions steer the agents as skills do.
- **Audits run weekly at 06:00 UTC on Mondays.** The owner moves the cron with a one-line change.
- **A `landed` report needs `tell: true` on the item.** The owner asks to hear when he files it.

## Accepted risks

- **A triage that names a wrong key for a waited item files a new item under it.** It reaches the
  owner as an unexpected item of the waited type, which he closes; the waiting item then carries on.
- **A child that holds keeps its rollout open.** The owner sees the child's hold, and the summary
  arrives once he settles it.

## Builder decides

- The helpers `runDesign`, `fileOpenItems`, `nextGoAhead`, `cited` and `brief`, the
  `isSamePullRequest` check `nextGoAhead` uses, and the round loop's
  structure, within the constraints.
- Hold reasons' wording.

## Out of scope

- The steps' contracts and prompts: [steps](./steps.md).
- How a report reaches the lead agent, and how the lead agent sends a message:
  [plug-ins](./plugins.md) and the lead agent's own skill.
- A mechanical rollout that needs no agent, such as a file sync: another recipe for the child's
  `build`, run as a process through `proc`, added when one is needed.
