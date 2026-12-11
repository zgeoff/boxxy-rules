# How hq fits together

hq is the owner's deployment of [boxxy](https://github.com/zgeoff/boxxy): the steps, and in time the
recipes, flows and policy, that his boxxy server runs. The deployment is code written with boxxy's
kit, and the server builds it from `main`, so a merge to `main` changes what boxxy runs with no
server deploy. CI builds and checks the deployment on every pull request, so a change that fails to
build or holds a faulty declaration can't merge. Today the deployment declares its steps and lists
the plug-ins that serve `review`, `changed-paths` and `merge`, with no recipe, no flow and no item
type. [The deployment design](../design/deployment/README.md) holds the parts still to build.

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
imports only `@boxxy/kit`, zod, and the main entries of `@boxxy/github` and of this repo's plug-ins.
The server's check refuses a bundle that imports a `/server` entry. Read [Steps](./steps.md) for the
steps it declares and the rules their contracts keep.

## Prompts and parts

`prompts/` and `parts/` hold the prompt text that the agent recipes will use. No recipe reads them
yet. `python3 parts/assemble.py` rebuilds each `prompts/build-*.md` from the shared build text and
the playbook of its item type, so edit the parts and rebuild, never a built prompt.

## Plug-ins and releases

Each plug-in for the owner's own tools goes in `plugins/<tool>/` and publishes to npm as
`@zgeoff/boxxy-<tool>`. Read [Plug-ins](./plugins.md) for `@zgeoff/boxxy-noslop` and
`@zgeoff/boxxy-paths`. The owner publishes each plug-in's first version by hand. Once the
`RELEASE_ENABLED` repo variable is `true`, the main run packs each public plug-in with no
credential, release-please opens and merges a release pull request, and the publish job sends each
version npm lacks through trusted publishing, from the tarballs the run tested. release-please
releases only the packages that `release-please-config.json` and `.release-please-manifest.json`
list. Both files list no plug-in yet, so add each plug-in to them before the first automated
release.
