# The owner's plug-ins

Read this before you build one of the owner's plug-ins. The plug-ins connect boxxy to his own
tools: atc runs his agents and carries reports to his lead agent, noslop reviews, GitHub lists the
paths a head changed, impz proves which machine called, a passkey opens the door from
anywhere, and pepys keeps the record. Each is a package in this repo, published under `@zgeoff`
with boxxy's two entries: a main entry the deployment imports, and a `/server` entry only his server
install imports.

## Shape

```mermaid
flowchart LR
  dispatch[boxxy dispatch] -->|"WorkerPort"| atcWorker[atc worker]
  atcWorker -->|"fleet contract"| atc[atc daemon]
  atc --> imp[Claude Code in an imp]
  dispatch -->|"WorkerPort"| review[noslop review worker]
  dispatch -->|"WorkerPort"| paths[changed-paths worker]
  outbox[boxxy outbox] -->|"ReporterPort"| atcReporter[atc reporter]
  atcReporter --> lead[the lead agent's session]
  outbox -->|"FactSink"| pepys[pepys sink]
```

## Contracts

### The atc worker

`@zgeoff/boxxy-atc` runs each agent attempt as a headless Claude Code session that atc hosts in an
imp. It joins boxxy to atc: boxxy sees an attempt and its outcome, and atc owns the session, its
turns and its machine.

```ts
// @zgeoff/boxxy-atc
export const atcSession = defineWorker({
  name: 'atc-session',
  settings: z.object({
    agent: z.string(), // an atc agent entry: the harness, its credential and its defaults
    target: z.string(), // the atc target the session runs on, such as an imp target
    model: z.string(),
    effort: z.enum(['low', 'medium', 'high', 'max']),
    prompt: deploymentFile(), // a prompt file in the deployment; its template reads the run's input
    skills: z.array(z.string()), // skill names from the pinned skills source, as atc's `skills`
    tools: z.array(z.string()), // the agent's whole built-in tool inventory, as atc's `tools`
  }),
  can: { continue: true },
  effects: 'write',
});

// the deployment's settings for the plug-in, by plug-in name
{ 'boxxy-atc': { skills: { source: 'zgeoff/skills', ref: '<commit>' } } }
```

Each port call is one of
[atc's fleet calls for a job queue](https://github.com/zgeoff/atc/blob/main/docs/design/headless-sessions.md#what-a-job-queue-calls):

- **`start`** spawns a headless session with `target` from the recipe and
  `workspace: { kind: 'git', url, sha }` for the run's repo and start commit. It passes the prompt from
  the request's `files`, rendered from the run's input, the skill folders at the pin as `skills`, the recipe's tools, and
  the request's `outcomes` as the output schema. A start with `continues` submits the prompt to the earlier attempt's session in place of a spawn. Either way
  the attempt keeps the turn number atc answers.
- **`read`** reads the attempt's own turn: `going` while it runs, `done` with the structured output
  on a result, and `failed` on any failed end, `process_lost` after a daemon restart included.
- **`stop`** stops the session, and the session stays listed with its workspace.
- **`forget`** forgets the session.
- The session's GitHub credential is a repo-scoped grant: atc grants the impz broker's GitHub App
  secret to the session's imp, filtered to the run's repo's git and REST paths. The grant refuses
  `/graphql`, which `gh pr` and `gh issue` call, so the prompts tell agents to reach pull requests
  through git and `gh api` on REST paths until the owner settles
  [the GraphQL question](https://github.com/zgeoff/atc/blob/main/docs/design/imp-github-app.md#open-questions).
- `read` maps the turn's usage by model to boxxy's usage, and reports it `unavailable` when the
  turn carries none. It reports no `touched`: an agent's outcome names a pull request by repo and
  number, never by GitHub's own id. atc answers each turn's own usage, so the worker subtracts
  nothing.
- The `recorded` bag holds `repo`, `startCommit`, `sessionId`, `turn` and `imp`.
- The worker passes the request's `outcomes` to atc unchanged: boxxy's dispatch already builds it
  as the draft-07 object whose one property, `result`, is the union. `read` takes the turn's
  `output.result`.
- `RanWith.inputs` names the prompt's content hash and the skills source at its pin.

#### What the atc worker needs from atc

atc's own design owns these; this list is what the worker calls.

[atc's headless sessions design](https://github.com/zgeoff/atc/blob/main/docs/design/headless-sessions.md)
builds what the worker calls, in this order:

1. **A headless spawn through the typed fleet contract,** with a prompt, a model, an effort, skills,
   tools, an output schema and a git workspace, answering the turn it started.
2. **A typed turn end** with the structured output and usage by model, read by turn number.
3. **Headless sessions on an imp target,** with a repo-scoped GitHub grant. The atc agent entry,
   not the worker, sets the agent's permission mode.
4. **A submit that continues the session** and answers its turn number.

The deployment starts on boxxy's built-ins, and the atc worker replaces `worker-agent-sdk` once
atc ships these four, as step 3 of the [build order](./README.md#build-order) says.

#### Recipes on either worker

A recipe names its worker, so moving a step to the atc worker is a new recipe for the same step,
with the same prompt and the same outcomes. The two workers' settings differ in four fields:

| Setting  | `worker-agent-sdk`                                         | atc worker                                |
| -------- | ---------------------------------------------------------- | ----------------------------------------- |
| `agent`  | an entry in boxxy's server install configuration           | an atc agent entry                        |
| `target` | none: the agent runs on the boxxy server's host            | the atc target, such as an imp target     |
| `skills` | skill folders inside the deployment, as `deploymentFile()` | skill names from the pinned skills source |
| `tools`  | the tools approved without a prompt                        | the agent's whole built-in tool inventory |

`model`, `effort` and `prompt` are the same in both. On `worker-agent-sdk`, a recipe runs with no
skills from the skills source, since that source lives in another repo.

### The atc reporter

```ts
// @zgeoff/boxxy-atc
export const atcMessage = defineReporter({
  name: "atc-message",
  settings: z.object({ session: z.string() }), // the atc session that receives the message
});
```

The reporter renders each delivery as one atc message: the item, its type, the report's name, its
value as plain text, and the command that answers it when the report names a reply. It sends it to
the named session through the fleet contract, and drops a repeat by the delivery's `sequence`. A
delivery for an `item.held` fact renders the hold's reason and the commands that retry, edit or
close the item.

### The review worker

`@zgeoff/boxxy-noslop` serves the `review` step with a process worker: it runs noslop on the pull
request and parses its result.

```ts
// @zgeoff/boxxy-noslop
export const noslopReview = defineProcessWorker({
  name: "noslop-review",
  step: review,
  settings: z.object({}),
  effects: "write", // noslop posts its review on the pull request
});
```

The `/server` entry runs `noslop review --pr <number> --repo <owner/name>`, with `--full` on round 1
and `--fixes-only` on every later round. noslop refuses `--head` beside `--pr` and reviews the pull
request's current head, so the worker passes no head. It gives noslop an environment with a
read-only clone token and a token that may post a review, both from the server install's
configuration. It parses noslop's result into `passed` or `changes-requested` with the findings, and
ends `failed` when the result covers a head other than the requested one. A `--fixes-only` result
that judges no fix counts as not covered, so the review ends `failed`.

On a draft, the server install gives the review worker the scratch repos as its try target, as it
does the merge. Draft reviews run on a process-worker host of their own, whose fixed environment
holds the scratch token in place of the live one, so boxxy's process worker needs no per-attempt
credential: noslop runs with the scratch token, and a pull request outside the try target ends
the review `failed` before noslop runs. With no try target, boxxy fails the review on a draft as
`write refused on a draft`.

### The changed-paths worker

`@zgeoff/boxxy-paths` serves the `changed-paths` step with a function worker: it asks GitHub for
the paths the pull request changed at the requested head, with a read-only token from the server
install's configuration. A renamed file lists both its old and its new path. It ends `listed` with
the head it read, and `failed` when the pull request's head is no longer the requested one. It
reports `touched` as the pull request's entity id, `github:pull_request:` with GitHub's own id,
which the same call returns.

### The doors and the sink

- **`@zgeoff/boxxy-imp-auth`** is an owner auth: a call that carries an impz broker identity token
  for an imp the configuration lists counts as the owner. The lead agent, which runs in an imp,
  files items and sends messages this way.
- **`@zgeoff/boxxy-passkey`** is an owner auth that opens `@boxxy/auth-oauth`'s OAuth door with the
  owner's passkey, so his assistant reaches boxxy's MCP tools from anywhere.
- **`@zgeoff/boxxy-pepys`** is a fact sink that sends the record to pepys, and the pepys plug-in
  that stores it. It stores each fact with its whole envelope, drops a repeat by the outbox
  sequence, and passes each `touched` id through as a pepys entity id: boxxy's workers already
  report them in pepys's form, such as `github:pull_request:<GitHub's own id>`. Joined with the
  attempt's `boxxy:attempt:<id>`, an agent can ask what a pull request cost.

## Constraints

- The deployment imports only each plug-in's main entry. Every network call and credential lives in
  a `/server` entry.
- The atc worker never starts a session on a target other than the recipe's, except on a draft:
  there it starts the server install's try agent, whatever agent the recipe names, against the
  try's scratch repo only.
- The atc reporter never sends a report or fact about a try item: boxxy delivers none.
- The review worker passes only when noslop's result covers the pull request's current head.
- The changed-paths worker's `listed` names the head it read, and the flow merges only that head.
- The pepys sink acknowledges a batch only once pepys has stored it.

## Decisions

- **The owner's tools plug in from this repo.** boxxy's repo ships only parts with next to no
  opinions.
- **Agent attempts run in atc, on imps,** where the owner runs his agents. A durable runtime such as
  pi-durable runs behind atc's agent port, so in boxxy it is the same atc worker with another atc
  agent.
- **Each session's GitHub credential is a repo-scoped grant.**

## Designer's calls and assumptions

- **Review is a process worker that posts through noslop itself,** because noslop posts its review
  already, and the worker only checks the head and parses. The option turned down is a review
  agent that runs one command and judges nothing, which costs a session for no judgement.
- **noslop's result names the head it reviewed,** as boxxy's existing review parser reads it.

## Accepted risks

- **A daemon restart loses each headless turn in flight.** It reaches the owner as attempts that
  end `failed` with `process_lost` and run again within the recipe's attempts, each shown in the
  record.
- **The outcome file can be written by a confused agent before its work is done.** It reaches the
  owner as a step whose outcome the next step disproves, such as a review of a head that wasn't
  pushed, which sends the item back.

- **noslop can post its own review on a newer head before the worker refuses the result.** The
  review is of real code on the pull request, so it reaches the owner as one extra review comment,
  and the next round reviews the head again.
- **A stopped turn's tokens count on the session's next turn.** atc adds a stopped turn's usage to
  the next turn of the same session, which is the next attempt of the same item. The item's cost in
  the record stays right, and only the split between its attempts shifts. An agent reading the
  record sees the stopped attempt as `unavailable`.

## Builder decides

- The prompt's template syntax, and how the worker renders it.
- How the reporter words each message.
- The packages' internal layout.

## Out of scope

- atc's headless sessions, its fleet contract and its restore: atc's design.
- The broker's token minting: impz.
- How pepys stores and answers queries over the facts: pepys.
