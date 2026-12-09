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
  dispatch -->|"WorkerPort"| review["proc: noslop-review"]
  dispatch -->|"WorkerPort"| paths["fn: changed-paths"]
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

The worker calls atc's fleet API through the gateway, with `connectGateway({ url, token })` from
`@atcx/client`. The server install's configuration holds the gateway's URL and the bearer token. The
token's grant holds the `spawn`, `read`, `kill` and `message` scopes. Each port call is one of [atc's fleet calls for a job queue](https://github.com/zgeoff/atc/blob/main/docs/design/headless-sessions.md#what-a-job-queue-calls):

| Port call              | Fleet call                                                                         |
| ---------------------- | ---------------------------------------------------------------------------------- |
| `start`                | `session.spawn` with `mode: 'headless'` and `idempotencyKey` set to the attempt id |
| `start` with continues | `session.submit` to the earlier attempt's session, keyed by the new attempt's id   |
| `read`                 | `session.get` for the attempt's session, read at the attempt's own turn            |
| `stop`                 | `session.kill`, which the fleet always sends stop-only, so the session stays listed |
| `forget`               | `session.forget` with `stop: true`                                                 |

- The spawn passes the recipe's `agent`, `target`, `model` and `effort`, and
  `workspace: { kind: 'git', url, sha }` for the run's repo and start commit. It passes the prompt
  from the request's `files`, rendered from the run's input, as `prompt`; each recipe skill as the
  folder `<skillsRoot>/<ref>/skills/<name>`; the recipe's `tools`; and the request's `outcomes`, unchanged, as `outputSchema`.
  boxxy's dispatch builds `outcomes` as the draft-07 object whose one property, `result`, is the
  union.
- An item has one atc session for each chain of attempts that continue each other. A fresh start
  spawns a session, and a start with `continues` submits a turn to the session of the attempt it
  continues. An attempt is one turn: the worker keeps the turn number that the spawn or the submit
  answers, and `read` reads that turn alone, also after a later submit.
- The worker reads with `session.get`. It doesn't subscribe to `turn.ended`, because dispatch calls
  `read` on its own schedule.
- `read` answers by the turn's state and its `turn.ended`:

  | The turn                                     | `read` answers                                                     |
  | -------------------------------------------- | ------------------------------------------------------------------ |
  | still running                                | `going`, with the session's last activity and usage `unavailable`  |
  | ended `result`                               | `done`, with `output.result`'s outcome and value, and the usage    |
  | ended `failed` with `agent_error`            | `failed`, with the `detail` and the usage when the end carries one |
  | ended `failed` with `usage_limit`            | `usage-limit`, with the usage when the end carries one             |
  | ended `failed` with `no_result`              | `failed`, as `agent_error`                                         |
  | ended `failed` with `stopped`                | `failed`; only boxxy's own `stop` ends a turn this way             |
  | ended `failed` with `process_lost`           | `gone`, so dispatch returns the attempt as `lost`                  |
  | the session isn't listed (`no_such_session`) | `gone`                                                             |
  | the attempt has no session yet               | `gone`, so dispatch sends the start again under the same key       |

- `read` maps the turn's usage by model, `usage.models`, to boxxy's usage. atc answers each turn's
  own usage, so the worker subtracts nothing. `costUsd` is a list price, and the worker passes it as
  one. `read` reports no `touched`: an agent's outcome names a pull request by repo and number,
  never by GitHub's own id.
- A start maps atc's refusals to boxxy's start outcomes:
  - `target_unavailable`, `host_unavailable`, `broker_not_ready`, `github_unavailable` and
    `clone_failed` refuse with `host-unavailable`, so the attempt is returned and spends nothing.
  - `daemon_unavailable`, `connection_lost`, `timeout`, `outcome_unknown` and
    `idempotency_key_unknown` answer `unknown`. Dispatch reads the attempt, which has no session
    yet, so `read` answers `gone`, and dispatch sends the start again under the same attempt id. atc
    answers a resent spawn or submit with the turn the first one started, or starts it when the
    first never arrived.
  - Every other code refuses with `other`, so the attempt fails and the item goes on hold. These are
    faults in the agent entry, the target or the grant, such as `unknown_target`,
    `unsupported_operation`, `credential_missing` and the `auth_` codes, and a retry repeats them.
  - A submit to a session that is gone, `no_such_session` or `session_dead`, spawns a fresh session
    under the same key instead, from the run's input, and sets `fresh: 'true'` in `recorded`.
- `stop` answers `absent`, and `forget` answers `absent`, for `no_such_session`. When `forget`
  answers with a confirm token, because the forget would destroy the session's host, the worker
  sends the token back.
- The session's GitHub credential is a repo-scoped grant: atc grants the impz broker's GitHub App
  secret to the session's imp, filtered to the run's repo's git and REST paths. The grant refuses
  `/graphql`, which `gh pr` and `gh issue` call, so the prompts tell agents to reach pull requests
  through git and `gh api` on REST paths until the owner settles
  [the GraphQL question](https://github.com/zgeoff/atc/blob/main/docs/design/imp-github-app.md#open-questions).
- The `recorded` bag holds `repo`, `startCommit`, `sessionId`, `turn` and `imp`.
- `RanWith.inputs` names the prompt's content hash and the skills source at its pin.

#### What the atc worker needs from atc

atc's own design owns these; this list is what the worker calls. atc's fleet contract already takes
`agent`, `model`, `effort`, `prompt`, `target`, `workspace` and `idempotencyKey` on a spawn,
`stop` on a forget, and a keyed `session.message`, and it sends every kill stop-only.

[atc's headless sessions design](https://github.com/zgeoff/atc/blob/main/docs/design/headless-sessions.md)
builds what the worker calls, in this order:

1. **A headless spawn through the typed fleet contract,** with a prompt, a model, an effort, skills,
   tools, an output schema and a git workspace, answering the turn it started.
2. **A typed turn end** with the structured output and usage by model, read by turn number.
3. **Headless sessions on an imp target,** with a repo-scoped GitHub grant. The atc agent entry,
   not the worker, sets the agent's permission mode.
4. **A submit that continues the session,** keyed by an idempotency key, and answers its turn
   number.

The deployment starts on boxxy's built-ins, and the atc worker replaces `worker-agent-sdk` once
atc ships these four, as step 3 of the [build order](./README.md#build-order) says.

#### Recipes on either worker

A recipe names its worker, so moving a step to the atc worker is a new recipe for the same step,
with the same prompt and the same outcomes. `model`, `effort`, `prompt`, `skills` and `tools` mean
the same on both workers: `skills` names skills from the pinned skills source, and `tools` is the
agent's whole tool inventory. Each worker's plug-in settings pin the same skills source. Two fields
differ:

| Setting  | `worker-agent-sdk`                               | atc worker                            |
| -------- | ------------------------------------------------ | ------------------------------------- |
| `agent`  | an entry in boxxy's server install configuration | an atc agent entry                    |
| `target` | none: the agent runs on the boxxy server's host  | the atc target, such as an imp target |

### The atc reporter

```ts
// @zgeoff/boxxy-atc
export const atcMessage = defineReporter({
  name: "atc-message",
  settings: z.object({ session: z.string() }), // the atc session that receives the message
});
```

The reporter renders each delivery as one atc message: the item, its type, the report's name, its
value as plain text, and the command that answers it when the report names a reply. It sends it with
the fleet's `session.message`, to the named session, with `idempotencyKey` set to
`boxxy-report-<sequence>`, so a resent delivery posts one message. It connects as the atc worker
does, with a grant that holds the `message` scope.

- A sent message answers `delivered`.
- `daemon_unavailable`, `connection_lost`, `timeout` and `outcome_unknown` answer `retry`. The keyed
  resend posts nothing twice.
- `no_such_session` and every other code answer `refused`, which stops the reporter's stream until
  the owner names a live session.

A delivery for an `item.held` fact renders the hold's reason and the commands that retry, edit or
close the item.

### The review process

`@zgeoff/boxxy-noslop` serves the `review` step with a process: it runs noslop on the pull request
and parses its result. A recipe runs it as `worker: proc(noslopReview)`.

```ts
// @zgeoff/boxxy-noslop: the declaration, which the deployment imports
export const noslopReview = defineProcess({
  name: "noslop-review",
  step: review,
  settings: z.object({}),
  effects: "write", // noslop posts its review on the pull request
});

// @zgeoff/boxxy-noslop/server
export const noslopReviewBody = hostProcess(noslopReview, {
  // the plug-in's own script: one noslop review, as below
  command: (input) => ["boxxy-noslop-review", input.pullRequest.repo, String(input.pullRequest.number), String(input.round)],
  // from the server install's configuration
  env: (input, { tryTarget }) => (tryTarget === null ? liveEnv : scratchEnv),
  // → { result: passed, changes-requested or failed; usage: noslop's model calls }
  outcome: async (input, context, folder, exit) => readNoslopResult(input, exit.stdout),
});
```

- The script runs `noslop review --pr <number> --repo <repo> --json`, with `--full` on round 1 and
  `--fixes-only` after it. When a `--fixes-only` result judges no fix, with no `fixChecks`, such as
  after a CI repair or the owner's changes, the script runs one plain review in its place, as
  today's review adapter does. It prints the last result, and nothing else, to stdout.
- noslop refuses `--head` beside `--pr` and reviews the pull request's current head, so the script
  passes no head. noslop's result names the head it reviewed, as `head`, and the review ends
  `failed` when that head is not the input's.
- `readNoslopResult` maps each of the result's model `calls` to one `ModelUsage`, with `cost: null`,
  because noslop prices no call.
- The environment is the whole of noslop's environment: `PATH`; the App's keys as
  `NOSLOP_GITHUB_APP_ID`, `NOSLOP_GITHUB_APP_PRIVATE_KEY` and `NOSLOP_GITHUB_APP_INSTALLATION_ID`;
  and the sign-in of the model adapter that noslop's config names, such as `CODEX_HOME` for Codex.
  noslop reads the pull request and posts its review as its GitHub App, and posts nothing without
  the App's keys. It removes every `NOSLOP_GITHUB_` variable before it starts a model CLI or git.
- On a draft, the server install gives the review the scratch repos as its try target, as it does
  the merge. `env` then answers with the App installation on the scratch repos, which can't read a
  pull request outside them, so noslop fails and the review ends `failed`. With no try target, boxxy
  fails the review on a draft as `write refused on a draft`.

### The changed-paths function

`@zgeoff/boxxy-paths` serves the `changed-paths` step with a function, which its recipe runs as
`worker: fn(changedPaths)`: it asks GitHub for
the paths the pull request changed at the requested head, with a read-only token from the server
install's configuration. A renamed file lists both its old and its new path. It ends `listed` with
the head it read, and `failed` when the pull request's head is no longer the requested one. It
reports `touched` as the pull request's entity id, `github:pull_request:` with GitHub's own id,
which the same call returns.

### The doors and the sink

Both doors are [boxxy server middleware](https://github.com/zgeoff/boxxy/blob/main/docs/design/boxxy/plugins.md#middleware): each names the caller of a call it recognises, and passes on any other call.

- **`@zgeoff/boxxy-imp-auth`** names the caller for an agent in an imp, such as the lead agent,
  which files items and sends messages this way. A call carries the imp's identity token in the
  `imp-identity` header. The middleware checks it with
  `verifyImpIdentity(header, { issuers, audience, nowSeconds })` from `@impz/client/identity`, where
  `issuers` are the trust documents of each impd the configuration pins and `audience` is boxxy's
  host. When the token passes, the middleware sets the caller to the name the configuration gives
  that imp, listed by issuer and id, such as `lead-agent`. A name never counts, because impz frees a
  name when it destroys the imp. The configuration never maps an imp to `owner`.
- **`@zgeoff/boxxy-passkey`** opens `@boxxy/auth-oauth`'s OAuth door with the owner's passkey, so
  his assistant reaches boxxy's MCP tools from anywhere. A call through the door names the caller
  `owner`.
- **`@zgeoff/boxxy-pepys`** is a fact sink that sends the record to pepys, and the pepys source
  plug-in that stores it. The sink POSTs each batch to the boxxy path of pepys's ingest, with the
  server's service token in the path's delivery-check header. The plug-in's `read` turns each fact
  into one pepys envelope:

  | Envelope field | From the boxxy fact                                                  |
  | -------------- | -------------------------------------------------------------------- |
  | `id`           | `event:boxxy:<sequence>`, so a resent fact keeps its id              |
  | `type`         | `boxxy.<type>`, such as `boxxy.attempt.started`                      |
  | `v`            | `1`                                                                  |
  | `api`          | `boxxy/1`                                                            |
  | `entity`       | `boxxy:attempt:<id>`, `boxxy:item:<item>`, or `boxxy:version:<hash>` |
  | `at`           | the fact's `at`                                                      |
  | `payload`      | the whole fact, its envelope included                                |

  Each `touched` id passes through as a pepys entity id: boxxy's workers already report them in
  pepys's form, such as `github:pull_request:<GitHub's own id>`. Joined with the attempt's
  `boxxy:attempt:<id>`, an agent can ask what a pull request cost. The plug-in's `read` ignores no
  delivery. The sink maps ingest's answer: 200 with `status: 'stored'` is `stored`; any other 2xx,
  such as 202 `ignored`, is `refused-batch`; 503 is `retry`; 401 is `refused-sink`; and 400, 413, 415, 422 and 500 are
  `refused-batch`, because a resend of the same bytes fails the same way.

## Constraints

- The deployment imports only each plug-in's main entry. Every network call and credential lives in
  a `/server` entry.
- The atc worker never starts a session on a target other than the recipe's, except on a draft:
  there it starts the server install's try agent, whatever agent the recipe names, against the
  try's scratch repo only.
- The atc reporter never sends a report or fact about a try item: boxxy delivers none.
- The review passes only when noslop's result covers the pull request's current head.
- The changed-paths function's `listed` names the head it read, and the flow merges only that head.
- The pepys sink acknowledges a batch only once pepys has stored it.

## Decisions

- **The owner's tools plug in from this repo.** boxxy's repo ships only parts with next to no
  opinions.
- **Agent attempts run in atc, on imps,** where the owner runs his agents. A durable runtime such as
  pi-durable runs behind atc's agent port, so in boxxy it is the same atc worker with another atc
  agent.
- **Each session's GitHub credential is a repo-scoped grant.**

## Designer's calls and assumptions

- **Review is a process that posts through noslop itself,** because noslop posts its review
  already, and the worker only checks the head and parses. The option turned down is a review
  agent that runs one command and judges nothing, which costs a session for no judgement.
- **The atc daemon reads skill folders from a checkout it shares with boxxy.** atc takes skills as
  folder paths on the daemon's host, and stages them for the guest. The server install's
  configuration names `skillsRoot`, a folder both hosts see at the same path, and the worker keeps
  each pinned ref checked out under `<skillsRoot>/<ref>`. Before building, the builder checks that
  the daemon reads a folder there; when it can't, the worker's start refuses with `other`, naming the
  path.
- **A fact about no item takes the entity `boxxy:version:<hash>`,** the deployment version it was
  decided under. pepys defines no boxxy entity yet, so the pepys plug-in defines these ids.

## Accepted risks

- **A daemon restart loses each headless turn in flight.** It reaches the owner as attempts that
  are returned as `lost` and run again, each shown in the record.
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
