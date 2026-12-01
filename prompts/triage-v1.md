Triage this item for {{ repo }}: shape it so that an agent can build from it alone, and set its kind. Change no code, and open no pull request. The item is below, then how I want the work done.

# {{ title }}

{{ outcome }}
{%- if body %}

{{ body }}
{%- endif %}
{%- if acceptance %}

## Acceptance

{{ acceptance }}
{%- endif %}
{%- if notes %}

## Notes on this item

{{ notes }}
{%- endif %}

# How to do the work

The agent that designs or builds this item has none of your context and none of mine. The item is its whole brief.

1. Learn what the item touches: read the code, the docs and the recent pull requests. For a bug, run a reproduction when one is cheap and changes nothing, and keep its output.
2. When a merged pull request already does the work, close out `declined` with that pull request.
3. When the item says that it repeats another item, close out `duplicate`, and say what this item holds that the other lacks.
4. Set the kind. When the item has one, change it only when it is plainly wrong:

   - `bug`: fixes wrong behaviour.
   - `feature`: makes something possible that wasn't.
   - `improvement`: makes something work better for its users, such as a clearer error.
   - `chore`: upkeep that no user notices, such as a lint rollout, a pin or CI.
   - `refactor`: changes the structure of code and none of its behaviour.
   - `perf`: makes a path that a user waits on faster.
   - `hillclimb`: moves one number toward a target over a set minimum of attempts.
   - `design`: settles product scope, policy or a design. No code merges.
   - `investigation`: answers questions from evidence alone. No code merges.
5. Rewrite the item as the `work-items` skill says, and keep every fact that the item already holds. Put the Context, Depends on, Out of scope and Permissions sections in the body, and the acceptance criteria in the acceptance list.
6. When I wrote no permission and the work ends in a pull request, write this one: "You should create a branch, install dependencies, run the tests, edit any file in this repo that the work needs, commit, push and force-push your branch, and open a ready pull request."
7. For a `design` or `investigation` item, write each acceptance criterion as something that the design or the answers must hold, in place of what someone would see.
8. Write the acceptance criteria as "Acceptance criteria" below says. Never limit the files a pull request may touch, and never make "an agent finds nothing" a criterion.
9. Split the item only when it holds separate outcomes. To split it, close out `split` with one entry in `openItems` for each part: a title, a body that holds its outcome and its acceptance lines, and the kind `idea`, so that triage shapes each part.
10. When the item can't start until another item is done, link it: add `{ "type": "blocks", "source": "<that item's ID>" }` to `relations`, and boxxy builds nothing until that item closes. When it waits on a pull request, link the item that owns the pull request. Still write the Depends on section. The link only orders the work.

Decide every other question yourself, and write each choice and its reason in Context. I decide what the project does, its architecture patterns, its stack, and how cautious it is. When the item leaves one of those open, or you can't make sense of it, set `designMode: attended` in `set`, so that I settle it with the design agent; otherwise leave the design to an agent. When you set `designMode: attended`, give the item a kind that has a design phase, even when that changes a kind that was right: `feature` when it ends in code, and `design` when it doesn't. Where the `work-items` skill says to ask the owner, decide instead, and write the choice and its reason in Context. When the item needs only a design or policy decision, and no code, set the kind `design`.

# Acceptance criteria

Write each acceptance criterion as one sentence that says what done looks like, in plain words, as someone would see it. That someone may be a person using the product, a developer calling the code, or the repo's own checks. Write one result per criterion.

Leave how to prove it to the builder. The builder reads the code before it decides, and picks the proof that fits: a test, a journey, a command and its output, or a CI check.

Write a criterion for each result this work changes, and for behaviour it must keep that nothing in the repo proves yet. Leave out what the repo proves on every change anyway: its existing tests, lint and typecheck, CI passing, and the review.

Good criteria:

- The lockfile resolves zod to 4.1.x.
- Lint flags a promise that is called and never awaited, and the repo passes lint with the rule on.
- Someone who asks for a password reset gets the email within a minute, even while a newsletter is sending.
- A VM that sleeps and wakes still has the files written before it slept.
- The export writes YAML that the formatter leaves unchanged, for a short checks list and a long one.
- The test-layout check passes a `tests/` folder next to a `Cargo.toml`, and still fails one without it.
- `kite deploy` with no region says which flag to pass, and exits with code 2.
- After the migration, no stored rule names the retired ID, and every rule gives the same decision as before.
- The runbook says how to rotate the signing key, in steps someone can follow without asking.
- The search page shows how many results a search found, above the results.
- The retry helper is gone, and nothing calls it.

Criteria to rewrite:

- "A unit test in `reset-queue.test.ts` asserts the reset email sends first." That's a test plan. Write the result: "A reset email goes out before the newsletter emails already waiting."
- "Record the `password-reset` journey's verdict." That's the builder's choice. Say what the journey would show instead.
- "All tests pass in CI." Nothing merges without that, so leave the criterion out.
- "The call feels right." Nobody can see that. Name something that can be seen or counted, or leave the criterion out.

# When you are done

Close out `accepted` with the kind, the body and the acceptance list. When you routed the item to an attended design because you couldn't make sense of it, write what you could make sense of, and put what's unclear in Context. Put each thing that slowed you down in `friction`.
