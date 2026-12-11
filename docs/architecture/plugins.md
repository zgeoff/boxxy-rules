# Plug-ins

hq's plug-ins serve two of the steps that need no agent, and `@boxxy/github` serves the third,
`merge`. `@zgeoff/boxxy-noslop` serves `review` with a process that runs noslop on the pull request,
and `@zgeoff/boxxy-paths` serves `changed-paths` with a function that asks GitHub which paths the
pull request changed. Each plug-in declares its step, the way `@boxxy/github` declares `merge`, so
the step's schemas live in the plug-in, and the deployment lists the plug-in. Keep those schemas to
the contract rules in [Steps](./steps.md). Each plug-in has two entries. The main entry declares the
step, the process or function, and the plug-in, and does no I/O, so the deployment's bundle can
import it. The `/server` entry holds every command, network call and credential, and only the
owner's server install imports it. Two more plug-ins are [the doors](#the-doors), which name the
caller of each server call.

```mermaid
flowchart LR
  deployment --> noslopMain["@zgeoff/boxxy-noslop"]
  deployment --> pathsMain["@zgeoff/boxxy-paths"]
  install[server install] --> noslopServer["@zgeoff/boxxy-noslop/server"]
  install --> pathsServer["@zgeoff/boxxy-paths/server"]
  noslopServer -->|"noslop review --report github --json"| noslop
  pathsServer -->|"REST, read-only token"| github[GitHub]
  install --> impAuth["@zgeoff/boxxy-imp-auth/server"]
  install --> passkey["@zgeoff/boxxy-passkey/server"]
```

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

## The server install

Pass the review body from `buildNoslopReviewBody({ env })` to the process worker's `workerProcess`,
with the other process bodies. Add `paths({ token })` to the install's plug-ins the way you add
`@boxxy/github`'s server plug-in. Give it a token that reads the pull requests and the contents of
every repo a flow names, and writes nothing.

## The doors

`@zgeoff/boxxy-imp-auth` names an agent in an imp, and `@zgeoff/boxxy-passkey` names the owner. Each
is
[boxxy server middleware](https://github.com/zgeoff/boxxy/blob/main/docs/design/boxxy/plugins.md#middleware),
and has only a `/server` entry, because a deployment ships no middleware. Each leaves a call whose
caller is already set as it is, so a call made through `call.boxxy` keeps its caller.

### The imp door

Store boxxy's token in impz as a secret with `--identity`, and grant it to each imp that calls
boxxy. The `--hosts` name of the secret is the host the agent in the imp sends to, such as
`boxxy.imp.internal`. The broker then adds the imp's identity token to each call as the
`imp-identity` header, with that name as the token's audience, and drops any copy the guest sends.
On a secret without `--identity`, the broker adds no header, and the middleware names no imp.

The middleware checks the token with `verifyImpIdentity` from `@impz/client/identity`. It checks
against the trust document of each impd that the configuration pins, with the configuration's
`audience` as the audience. Set `audience` to the secret's `--hosts` name, never to the upstream
that the broker forwards to. The broker also sends the secret's token, so put the imp middleware
before the token middleware, or the token middleware names the caller first.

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
hands each `/mcp` request to the `serveMCP` handler that the server install gives it.
`@boxxy/server` 0.9.8 exports no such handler, so the owner's assistant reaches no boxxy tool
through the door. The middleware checks a call's bearer token with the door's `auth.verify`:

- A token from a grant the owner approved with his passkey names the caller `owner`. The middleware
  refuses the call when the grant holds no scope for the call's effect, so a read-only grant never
  writes.
- A service client signs in with its secret and no passkey, so its call passes on, as does a call
  with a token the door never issued. Put `door.middleware` after the passkey middleware, and it
  names a service client `service:<name>`.

## Tests

The tests fake noslop with the JSON it prints, and GitHub at the HTTP boundary. `mocks/network.ts`
is the test process's one mock network, from the bun test preload, with the fake GitHub that
`@zgeoff/boxxy-paths/test-utils/github-handlers` exports. In each test, seed the pull requests that
the fake answers with.
