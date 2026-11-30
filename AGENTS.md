# Agent guidelines

Read [the pipeline contract](docs/pipeline.md), then every prompt, every part and `rules.yaml` in
full, before you change any of them. A change in one place often breaks another. Change the
contract first, then make every other change agree with it.

Before a change to `rules.yaml` merges, run `bun scripts/dry-run-rules.ts` from the repo root. It
prints where each open item stands now and where it would stand under the changed file, and writes
nothing. Expect `"kind": "loaded"`, and read each item with `"moved": true`. The script opens its own
SSH forward to the boxxy server's owner listener and closes it when it exits, so open no forward by
hand. It needs `ssh root@geoffcloud` and the `boxxy` CLI on your path.
