# Plug-ins

hq's plug-ins serve the steps that need no agent. `@zgeoff/boxxy-noslop` serves `review` with a
process that runs noslop on the pull request, and `@zgeoff/boxxy-paths` serves `changed-paths` with
a function that asks GitHub which paths the pull request changed. Each plug-in declares its step,
the way `@boxxy/github` declares `merge`, and the deployment lists the plug-in, so the step's
schemas live in the plug-in and keep the contract rules in [Steps](./steps.md). Each plug-in has two
entries. The main entry declares the step, the process or function, and the plug-in, and does no
I/O, so the deployment's bundle can import it. The `/server` entry holds every command, network call
and credential, and only the owner's server install imports it.

```mermaid
flowchart LR
  deployment --> noslopMain["@zgeoff/boxxy-noslop"]
  deployment --> pathsMain["@zgeoff/boxxy-paths"]
  install[server install] --> noslopServer["@zgeoff/boxxy-noslop/server"]
  install --> pathsServer["@zgeoff/boxxy-paths/server"]
  noslopServer -->|"noslop review --report github --json"| noslop
  pathsServer -->|"REST, read-only token"| github[GitHub]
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
head. Otherwise it reads the files list, 100 files to a page, and then the pull request again.
GitHub lists the files of the pull request's current head and takes no head to list, so the second
read ends the function `failed` when a push moved the head while it listed. A renamed file lists its
old path and its new path. The function ends `listed` with the requested head, and with
`truncated: true` when GitHub counts more changed files than it listed, because GitHub lists at most
3000 files of a pull request. Both outcomes report the pull request as touched, as
`github:pull_request:<id>` with GitHub's own id. Put the listed head in the merge's `heads`, so the
merge refuses a head pushed after the function listed.

## The server install

Pass the review body from `buildNoslopReviewBody({ env })` to the process worker's `workerProcess`,
with the other process bodies. Add `paths({ token })` to the install's plug-ins as `@boxxy/github`'s
server plug-in is added. Give it a token that reads the pull requests of every repo a flow names,
and writes nothing.

## Tests

The tests fake noslop with the JSON it prints, and GitHub at the HTTP boundary. `mocks/network.ts`
is the test process's one mock network, from the bun test preload, with the fake GitHub that
`@zgeoff/boxxy-paths/test-utils/github-handlers` exports. A test seeds the pull requests that the
fake answers with.
