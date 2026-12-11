# Plug-ins

hq's plug-ins serve two of the steps that need no agent, and `@boxxy/github` serves the third,
`merge`. `@zgeoff/boxxy-noslop` serves `review` with a process that runs noslop on the pull request,
and `@zgeoff/boxxy-paths` serves `changed-paths` with a function that asks GitHub which paths the
pull request changed. Each plug-in that serves a step declares that step, the way `@boxxy/github`
declares `merge`, so the step's schemas live in the plug-in. List each plug-in that serves a step in
the deployment. Keep those schemas to the contract rules in [Steps](./steps.md).
`@zgeoff/boxxy-noslop`, `@zgeoff/boxxy-paths` and `@zgeoff/boxxy-atc` each have two entries. The
main entry declares the step, the process or function, and the plug-in, and does no I/O, so the
deployment's bundle can import it. The `/server` entry holds every command, network call and
credential, and only the owner's server install imports it. Two more plug-ins, with a `/server`
entry only, are [the doors](#the-doors), which name the caller of each server call.

`@zgeoff/boxxy-atc` serves no step. Its reporter, `atc-message`, sends boxxy's reports to an atc
session, such as the lead agent's, as atc messages. The server install doesn't add it yet, so its
edge in the diagram is dashed.

```mermaid
flowchart LR
  deployment --> noslopMain["@zgeoff/boxxy-noslop"]
  deployment --> pathsMain["@zgeoff/boxxy-paths"]
  install[server install] --> noslopServer["@zgeoff/boxxy-noslop/server"]
  install --> pathsServer["@zgeoff/boxxy-paths/server"]
  install -.-> atcServer["@zgeoff/boxxy-atc/server"]
  noslopServer -->|"noslop review --report github --json"| noslop
  pathsServer -->|"REST, read-only token"| github[GitHub]
  atcServer -->|"session.message, message scope"| gateway[atc's gateway]
  install --> impAuth["@zgeoff/boxxy-imp-auth/server"]
  install --> passkey["@zgeoff/boxxy-passkey/server"]
```

`@zgeoff/boxxy-pepys` serves no step. Its server entry adds a sink that sends boxxy's record to
pepys. Its main entry declares a pepys plug-in, which the pepys deployment imports and boxxy's
deployment never does. Read [the pepys record](#the-pepys-record).

Read [Overview](./overview.md) for how a plug-in reaches npm and the server.

## The pull request shape

Both steps take the pull request as `@boxxy/github`'s merge step shapes it, read from that step's
input, and the deployment's other steps take it from the same place. So a pull request that any step
names passes to the merge unchanged. Give no plug-in a copy of the shape: a copy can drift from the
merge's.

## The review process

The process runs `noslop review --pr <number> --repo <repo>`, with `--fixes-only` when the input's
`fixes` is true and `--full` otherwise, then `--report github --json`. noslop runs the reporters its
config lists, and by default it posts nothing, so the command names the GitHub reporter. It passes
no head, because noslop refuses `--head` beside `--pr` and reviews the pull request's current head.
The process can't compare that head with the requested one either: the process worker hands the
result reader the command's exit and output, never the step's input. So `passed` and
`changes-requested` carry the head noslop names. Put that head in the merge's `heads` beside the
build's, so the merge refuses a head that review didn't cover.

The command gets the environment from the server install's configuration and nothing else: `PATH`,
noslop's GitHub App keys, and the sign-in of the model adapter that noslop's config names. noslop
posts its review on the pull request as its App.

The result reader parses only the fields of noslop's result that it uses, so a field that noslop
adds changes nothing. It ends the review this way:

| noslop's result                                                            | Outcome                                                  |
| -------------------------------------------------------------------------- | -------------------------------------------------------- |
| unreadable, such as on a failed run                                        | `failed`, with the exit code and the last line of stderr |
| readable, with a failed exit, because a reporter failed to post            | `failed`, with the exit code and the last line of stderr |
| a failed model call, which leaves the review partial                       | `failed`, which a recipe can run again                   |
| a finding, a fix that noslop judged not fixed, or a fix it could not judge | `changes-requested`, with one line for each              |
| none of these                                                              | `passed`                                                 |

A fix that is not fixed and a fix that noslop could not judge both leave the pull request's noslop
check open, so both ask for changes. A fixes-only review checks only the findings answered as fixed,
so it passes while a finding has no answer, and noslop's check stays red. Name noslop's check in the
merge's `checks`, so the merge sends that pull request to repair. The reader sums the model calls
into one usage entry per provider and model, with no cost, because noslop prices no call. noslop
counts an input token read from the cache apart from its input count, and boxxy counts it inside, so
the reader adds the two.

## The changed-paths function

The function reads the pull request, and ends `failed` at once when its head is not the requested
head. Otherwise it asks GitHub to compare the pull request's base with the requested head, so a push
after that first read can't change the list. A renamed file lists its old path and its new path. The
function ends `listed` with the requested head, and with `truncated: true` when the pull request
counts more changed files than the comparison lists, because a comparison lists at most 300 files.
Both outcomes report the pull request as touched, as `github:pull_request:<id>` with GitHub's own
id. Put the listed head in the merge's `heads`, so the merge refuses a head pushed after the
function listed.

## The atc reporter

In a flow, bind a report, or the `item.held` and `item.ended` facts of the flow's items, to
`atcMessage` with the settings `{ session }`. Set `session` to the qualified ID of the atc session
that receives each message, in the `<daemon>.<incarnation>.<local-id>` form that atc's
`session.list` returns. The reporter renders each delivery as one plain-text message:

- For a report, the message holds the item, its type and the report's name, then each field of its
  value on its own line. When the value's `reply` is a string, the message ends with the
  `boxxy item send` command that answers it, in place of the `reply` line.
- For an `item.held` fact, the message holds the item and the hold's reason, then the commands that
  retry, edit and close the item. `boxxy run retry` retries only the run whose attempts the hold
  used up, so a hold that names no run gets no retry command.
- For an `item.ended` fact, the message holds the item, the reason, and the value the item ended
  with, when there is one.

The reporter sends the message with the fleet's `session.message` through atc's gateway, with
`idempotencyKey` set to `boxxy-report-<sequence>-<session>`. atc holds each key once per grant,
whichever session the message is for, so the reporter puts the session in the key. A delivery resent
while atc holds its key then posts one message, and a fact bound to two sessions posts one to each.
The reporter stops waiting for an answer after a time limit, because the server runs its reporters
one after another. It answers boxxy by the gateway's answer:

| The gateway's answer                                                                | The reporter answers |
| ----------------------------------------------------------------------------------- | -------------------- |
| the message is sent                                                                 | `delivered`          |
| `daemon_unavailable`, `connection_lost` or `timeout`                                | `retry`              |
| no answer in the time limit, or a 5xx that names no atc code, such as a proxy's 503 | `retry`              |
| `no_such_session`, a refused token, a grant without the scope, any other code       | `refused`            |

On `outcome_unknown`, the reporter sends again under a new key made from the delivery's key, because
atc never clears an unknown key. A report may then reach the lead agent twice, and a report is never
lost. When the second send also answers `outcome_unknown`, the reporter answers `retry`, and boxxy's
resend takes the same path. The reporter answers any other result of the second send by the table.
atc keeps the key of a sent message for a day, so a delivery that boxxy resends after that can also
post a second copy of the message.

A `refused` answer stops the reporter's stream until the server starts again. To start the stream
again, name a live session or fix the token, then restart the server. boxxy delivers no report or
fact about a try item, so a try never reaches the session.

## The server install

Pass the review body from `buildNoslopReviewBody({ env })` to the process worker's `workerProcess`,
with the other process bodies. Add `paths({ token })` to the install's plug-ins the way you add
`@boxxy/github`'s server plug-in. Give it a token that reads the pull requests and the contents of
every repo a flow names, and writes nothing. Add `atc({ url, token })` with atc's gateway URL and a
bearer token whose atc grant holds the `message` scope.

## The doors

`@zgeoff/boxxy-imp-auth` names an agent in an imp, and `@zgeoff/boxxy-passkey` names the owner. Each
is
[boxxy server middleware](https://github.com/zgeoff/boxxy/blob/main/docs/design/boxxy/plugins.md#middleware),
and has only a `/server` entry, because a deployment ships no middleware. Each leaves a call whose
caller is already set as it is, so a call made through `call.boxxy` keeps its caller.

### The imp door

Store a secret for boxxy in impz with `--identity`, and grant it to each imp that calls boxxy. The
`--hosts` name of the secret is the host the agent in the imp sends to, such as
`boxxy.imp.internal`. The broker then adds the imp's identity token to each call as the
`imp-identity` header, with that name as the token's audience, and drops any copy the guest sends.
On a secret without `--identity`, the broker adds no header, and the middleware names no imp.

The middleware checks the token with `verifyImpIdentity` from `@impz/client/identity`. It checks
against the trust document of each impd that the configuration pins, with the configuration's
`audience` as the audience. Set `audience` to the secret's `--hosts` name, never to the upstream
that the broker forwards to.

- When the token verifies, the middleware names the caller that the configuration gives the imp,
  such as `lead-agent`. The configuration lists each imp by its issuer and its id, never by its
  name, because impz frees a name when it destroys the imp.
- The middleware refuses a call whose token fails, such as an expired token, a token addressed to
  another host, or one that an impd the configuration doesn't pin signed.
- It passes on a call with no header, and a call from an imp that the configuration doesn't list.

`makeImpAuthMiddleware` throws at start on a configuration that maps an imp to `owner`, lists an imp
by its name, or pins no trust document. Only the passkey door names the owner.

### The passkey door

`@boxxy/auth-oauth` serves the door: the OAuth routes, the owner's passkey sign-in and MCP. The door
hands each `/mcp` request to the `serveMCP` handler that the server install gives it, so the owner's
assistant reaches only the tools that handler serves. The middleware checks a call's bearer token
with the door's `auth.verify`:

- A token from a grant the owner approved with his passkey names the caller `owner`. The middleware
  refuses the call when the grant holds no scope for the call's effect, so a read-only grant never
  writes.
- A service client signs in with its secret and no passkey, so its call passes on, as does a call
  with a token the door never issued. Put `door.middleware` after the passkey middleware, and it
  names a service client `service:<name>`.

## The pepys record

```mermaid
flowchart LR
  outbox[boxxy outbox] -->|"FactSink"| sink["pepysSink, @zgeoff/boxxy-pepys/server"]
  sink -->|"POST /boxxy/facts, service token"| ingest[pepys ingest]
  ingest -->|"read: one envelope per fact"| log[pepys fact log]
  log --> consumer["boxxy_attempt consumer"]
  consumer --> query["boxxy_cost query"]
```

The sink, named `pepys`, posts each batch to `/boxxy/facts` on pepys's ingest: the batch's facts as
one JSON list, in sequence order, with `authorization: Bearer <token>`. Ingest checks the token
against `PEPYS_BOXXY_TOKEN`, so give the server install and pepys the same token. The plug-in's
`read` turns each fact into one pepys envelope, and refuses the whole batch with 422 when one fact
doesn't parse with boxxy's fact schema:

| Envelope field | From the boxxy fact                                                         |
| -------------- | --------------------------------------------------------------------------- |
| `id`           | `event:boxxy:<sequence>`, so a resent fact keeps its ID                     |
| `type`         | `boxxy.<type>`, such as `boxxy.attempt.started`                             |
| `v`            | `1`                                                                         |
| `api`          | `boxxy/1`                                                                   |
| `entity`       | `boxxy:attempt:<attempt ID>`, `boxxy:item:<item>` or `boxxy:version:<hash>` |
| `at`           | the fact's `at`                                                             |
| `payload`      | the whole fact as boxxy sent it                                             |

An attempt's fact is about the attempt, any other fact about an item is about the item, and a fact
about no item is about the deployment version it was decided under. Each fact type goes to one
stream: the attempt facts and `decision.recorded` to `facts.boxxy.attempt`, the deployment version's
facts to `facts.boxxy.version`, and every other type to `facts.boxxy.item`. A `call.refused` fact
about no item keeps the item stream and takes its version as its entity, or `boxxy:version:none`
when boxxy refused it before any version was live. A boxxy release that adds a fact type needs a
release of this plug-in, because until then pepys refuses every batch that holds the new type.

The sink answers by ingest's answer, and only `stored` moves the sink's cursor:

| Ingest answers                             | The sink answers                                                       |
| ------------------------------------------ | ---------------------------------------------------------------------- |
| 200 with `status: 'stored'`                | `stored`                                                               |
| any other 2xx, such as 202 `ignored`       | `refused-batch`                                                        |
| 400, 413, 415, 422 or 500                  | `refused-batch`, because a resend of the same bytes fails the same way |
| 503, any other 5xx, a timeout or no answer | `retry`                                                                |
| 401, or any other 4xx                      | `refused-sink`, because the owner must put the token or the URL right  |

After `refused-batch` or `refused-sink`, boxxy's server logs the refusal and sends pepys nothing
more until it restarts. The facts wait in the outbox, and the restarted server sends the same batch
again, so fix the cause before you restart it.

### The cost query

The `boxxy_attempt` consumer reads `facts.boxxy.attempt` and keeps one row for each attempt that
settled or was returned, with its usage, its price and the entity IDs it touched. Workers report
each touched ID in pepys's form, such as `github:pull_request:<GitHub's own ID>`, so the ID joins
the attempt to the pull request's own row.

The `boxxy_cost` query takes one entity ID. For `boxxy:item:<item>` it returns every attempt of the
item, and for any other ID every attempt that touched it, from any item. It returns each attempt's
step, outcome, tokens by model and price, and the totals. An attempt whose usage is `unavailable`,
or whose model calls carry no price, counts in `attemptsWithoutCost` and never as 0. When that count
is above 0, `costUSD` is a lower bound. A returned attempt that never started spent nothing.

The consumer runs in pepys's host as a WebAssembly module, so its entry file in `consumers/` imports
only files under `src`, as
[pepys's build doc](https://github.com/zgeoff/pepys/blob/main/docs/architecture/consumers/plug-ins-and-build.md#writing-an-entry-file)
says. `pepys build` writes the consumer's glue into `src/generated/`. After a change to the
consumer's declaration, run `bun run glue` in `plugins/pepys` and commit the glue, because a test
fails on stale glue.

## Tests

The tests fake noslop with the JSON it prints, and GitHub at the HTTP boundary. `mocks/network.ts`
is the test process's one mock network, from the bun test preload, with the fake GitHub that
`@zgeoff/boxxy-paths/test-utils/github-handlers` exports. In each test, seed the pull requests that
the fake answers with.

The atc reporter's tests run the real gateway client against a stand-in gateway that
`@zgeoff/boxxy-atc/test-utils/atc-gateway-handlers` exports. The stand-in serves `session.message`
through atc's own fleet contract. Like atc, it posts one message per grant and idempotency key,
answers `idempotency_conflict` for a key resent with another session or text, and answers
`no_such_session` for a session ID that isn't qualified. In each test, seed the grant and the
sessions it answers for.

The pepys plug-in's tests run pepys's real ingest routes over a fact log in memory, with
`createIngestStandIn`, and its cost query reads only what ingest stored, through pepys's test store.
A sink test points the sink at the stand-in through the mock network.
