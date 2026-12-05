# boxxy-rules

The rules [boxxy](https://github.com/zgeoff/boxxy) runs my agents by.

Merge a change to `main`, and boxxy picks it up within a couple of minutes. When boxxy refuses a
commit, the old rules stay live, and `boxxy runner status` says why.

## What's inside

- [`rules.yaml`](./rules.yaml): the pipelines, the kinds of work, the recipes, the merge policy and
  the limits, plus the pin of [zgeoff/skills](https://github.com/zgeoff/skills).
- [`prompts/`](./prompts): one prompt per recipe, from triage through build, review and merge.
- [`parts/`](./parts): the shared build text and one playbook per kind of work. Run
  `python3 parts/assemble.py` to rebuild `prompts/build-*.md` from them.
- [`docs/pipeline.md`](./docs/pipeline.md): the contract every prompt and rule has to agree with.
- [`scripts/dry-run-rules.ts`](./scripts/dry-run-rules.ts): shows where each open item would move
  under a changed `rules.yaml`, and writes nothing.
