1. Build what the design decides. The design is in `design`, or under the `## Design` heading of the `body` when `design` is null. When evidence shows one of its decisions is wrong, change it, and say in the pull request what you changed, why, and the evidence.
2. When the change crosses a module boundary, write the signatures and the calling code first.
3. When the repo has a `bun verify` setup and you add a feature, add it to the registry and write its map, as the `verify` skill says.
