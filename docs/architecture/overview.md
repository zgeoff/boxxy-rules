# How hq fits together

hq is the owner's deployment of [boxxy](https://github.com/zgeoff/boxxy): the steps, recipes, flows
and policy that his boxxy server runs. The deployment is code written with boxxy's kit, and the
server builds it from `main`, so a merge to `main` changes what boxxy runs with no server deploy. CI
builds and checks the deployment on every pull request, so a change that fails to build or that
`boxxy check` faults can't merge. A change that narrows a live contract can still merge; read the
next section for why. The deployment declares its steps, the recipes that run them, the item types
with their flows, and the limits and pools. [The deployment design](../design/deployment/README.md)
holds the parts still to build.

## The path a change takes

Each pull request runs the shared checks and the package scripts listed in `.github/ci.yml`. Among
them, `boxxy:build` bundles the deployment as the server would, and `boxxy:check` checks its
declarations with no live version to compare against. The main run repeats the same checks on the
merged tree. CI can't see the live version, so a change that narrows a live contract can still reach
`main`. The server builds and checks `main` again when it loads a new version, against the live
version's contracts, and keeps the live version when the check fails.

## The deployment

The `deployment` package is the bundle the server builds. `deployment/deployment.ts` is the file
`boxxy build` starts from, and it re-exports the declaration in `src/index.ts`. The deployment
imports only `@boxxy/kit`, zod, and the main entries of `@boxxy/github`, `@boxxy/worker-agent-sdk`,
`@boxxy/reporter-jsonl` and the main entries of this repo's plug-ins. The two doors have no main
entry, so the deployment imports neither. The server's check refuses a bundle that imports a
`/server` entry. Read [Steps](./steps.md) for the steps it declares and the rules their contracts
keep, and [Flows](./flows.md) for the item types, flows, recipes, limits and pools.

## Prompts and parts

`deployment/prompts/` holds the prompt text of the agent recipes, and `deployment/parts/` the parts
the build prompts are assembled from. The prompts sit under `deployment/`, because a version holds
only the files under the folder that `boxxy build` runs in. `python3 deployment/parts/assemble.py`
rebuilds each `prompts/build-*.md` from the shared build text and the playbook of its item type, so
edit the parts and rebuild, never a built prompt. The `-v1` prompts are the text that boxxy's old
rules ran, and no recipe reads them.

## Plug-ins and releases

Put each plug-in for the owner's own tools in `plugins/<tool>/`, under the npm name
`@zgeoff/boxxy-<tool>`. Read [Plug-ins](./plugins.md) for `@zgeoff/boxxy-noslop`,
`@zgeoff/boxxy-paths`, `@zgeoff/boxxy-atc`, `@zgeoff/boxxy-pepys` and the two doors. The owner
publishes each plug-in's first version by hand. Once the `RELEASE_ENABLED` repo variable is `true`,
the main run packs each public plug-in with no credential, release-please opens and merges a release
pull request, and the publish job sends each version npm lacks through trusted publishing, from the
tarballs the run tested. Add each new plug-in to `release-please-config.json` and
`.release-please-manifest.json` before its first automated release.
