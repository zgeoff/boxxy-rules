<div align="center">
  <h1>hq</h1>

  <p>
    <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license"></a>
  </p>

  <p>
    <a href="./docs/README.md">Documentation</a>
  </p>
</div>

**hq** is the owner's deployment of [boxxy](https://github.com/zgeoff/boxxy), the engine that runs
his coding agents.

boxxy's server builds the deployment from `main`, so a merge here changes what boxxy runs, with no
server deploy. The deployment is TypeScript written with boxxy's kit. It declares the engine's steps
and their outcomes, and no recipe runs them yet.
[The deployment design](./docs/design/deployment/README.md) holds the recipes, flows and plug-ins
that will triage, design, build, review and merge an idea.

## Packages

- [`@zgeoff/boxxy-noslop`](./plugins/noslop/README.md): serves the `review` step by running noslop
  on the pull request.
- [`@zgeoff/boxxy-paths`](./plugins/paths/README.md): serves the `changed-paths` step by asking
  GitHub which paths a pull request changed.

## Quick start

```bash
bun install
bun run boxxy:check
```

## Checks

CI runs `deadcode`, `format:check`, `lint:full`, `typecheck`, `test`, `boxxy:build` and
`boxxy:check` on each pull request and on `main`, beside the shared checks of
[zgeoff/tools](https://github.com/zgeoff/tools).

## Layout

- `deployment/`: the deployment that boxxy builds, with the steps and their schemas.
- `plugins/`: the plug-ins for the owner's own tools, which serve the noslop review and the changed
  paths.
- `prompts/` and `parts/`: the prompt text for the agent recipes, and the parts the build prompts
  are assembled from.
- `scripts/`: the knip runner and the CI step scripts.
- `docs/`: the architecture docs, and the design of the parts still to build.

## Documentation

Read [`docs/`](./docs/README.md) to see how the deployment fits together.
