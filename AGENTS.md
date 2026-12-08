# Agent guidelines

This repo is being rebuilt into a deployment of the rebuilt boxxy, by
[the deployment design](docs/design/deployment/README.md). Until that is built, `rules.yaml`, the
prompts and the parts on `main` are what boxxy runs.

Read every prompt, every part and `rules.yaml` in full before you change any of them. A change in
one place often breaks another. Keep each prompt and part to
[the prompt contract](docs/design/deployment/steps.md#the-prompt-contract).

Before a change to `rules.yaml` merges, run `bun scripts/dry-run-rules.ts` from the repo root. It
prints where each open item stands now and where it would stand under the changed file, and writes
nothing. Expect `"kind": "loaded"`, and read each item with `"moved": true`. The script opens its own
SSH forward to the boxxy server's owner listener and closes it when it exits, so open no forward by
hand. It needs root SSH access to the boxxy server's host and the `boxxy` CLI on your path.
