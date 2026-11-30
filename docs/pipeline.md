# The pipeline contract

Every prompt in `prompts/`, every part in `parts/`, `rules.yaml`, and the `work-items` skill in
zgeoff/skills must agree with this doc. When you change how the pipeline works, change this doc
first, then each file it names.

## Principles

1. **Ask the owner for authority, not labour.** Agents file items, link them, rebase, fix and clean
   up. The owner decides and approves.
2. **Agents decide.** The owner sets what the project does, its architecture patterns, its stack and
   how cautious it is. When an item leaves one of those open, triage routes it to an attended
   design, and every other agent decides and records the choice with its reason. The owner reviews
   choices after delivery, and no agent stops work to ask. An attended design is the one exception:
   there the agent brings the owner each owner-area question.
3. **Each item is the whole brief.** The next agent has nothing else, so each phase hands over
   everything the next one needs.
4. **Fix every defect you meet in the same pull request.** File a defect as a follow-up only when
   its fix belongs in another repo.
5. **Evidence, not votes.** A claim rests on a run, a test or a check, and a suspected cause stays
   labelled as suspected.
6. **Done means proven.** A pull request is done when its checks are green on the latest push and
   every review finding is fixed or answered.
7. **Agents don't idle.** An agent session ends when its own work is done. boxxy waits on CI, which
   costs nothing.

The owner hears from the pipeline in four cases only:

- an attended design;
- the result of a design or an investigation item, which boxxy stores on the item when it ends;
- a hold, which boxxy raises when an agent closes out `blocked` for a reason its prompt allows, and
  when attempts or rounds run out, a check stalls, or the merge can't go ahead;
- a sign-off that `rules.yaml` lists, such as a skill or a README.

## Phases

`rules.yaml` gives each kind of item its pipeline. An `idea` goes to triage, which sets its kind. A
`feature` then gets a design, a build, a review and a merge. A `design` or an `investigation` ends
after its design phase. Every other kind goes straight to build, review and merge.

| Phase           | Prompt                                      | The agent hands over                                                                                                  | The owner hears from it                                                                                                                         |
| --------------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Triage          | `prompts/triage-v1.md`                      | the kind, a body to the `work-items` template, and acceptance lines                                                   | never; an open owner-area question sets `designMode: attended`                                                                                  |
| Design          | `prompts/design-v1.md`                      | the design, a feature's acceptance checks, and follow-ups in `openItems`                                              | only for a `design` item, when it ends; each owner-area choice is marked "Decided by: the agent"                                                |
| Attended design | `prompts/design-attended-v1.md`             | the same as the design                                                                                                | in the session, one question at a time                                                                                                          |
| Investigation   | `prompts/investigation-v1.md`               | the answers as markdown on the item, with follow-ups the owner picks from                                             | when it ends, with its answers; a question it can't answer is marked unanswered                                                                 |
| Build           | `prompts/build-*-v1.md`, made from `parts/` | a ready pull request, its `bun verify` report when the repo has a verify setup, and evidence for each acceptance line | a hold, when it closes out `blocked` for a refused action, missing evidence, a design the evidence shows is wrong, or a missing hillclimb input |
| Review          | `prompts/review-run.md`                     | the review tool's raw result                                                                                          | never                                                                                                                                           |
| Merge           | none; the server merges                     | a merge, or a send-back to build or review                                                                            | the sign-off hold, and boxxy's own holds                                                                                                        |

boxxy's [pipeline doc](https://github.com/zgeoff/boxxy/blob/main/docs/architecture/work/pipeline.md)
and its
[review, verify and merge design](https://github.com/zgeoff/boxxy/blob/main/docs/design/boxxy/review-and-merge.md)
cover what the server does at each step.

## Rules across phases

Each rule names the files that must agree with it.

- **Acceptance evidence for a build is a check that the builder runs itself.** Each line names a
  test by its file, a `bun verify` verdict, a cold read and deslop for prose, a screenshot or a
  recording, or a command and the result it should show. No line names CI, a script that runs a
  suite, or the review. A design or an investigation meets its acceptance lines in what it hands
  over. Files: the Acceptance section of the `work-items` skill, step 8 of `prompts/triage-v1.md`,
  the step of both design prompts that writes the design, and step 4 of "When you are done" in
  `parts/build-tail.md`.
- **The builder closes out without waiting for CI.** The merge step waits for every required check,
  and sends the work back to build when one fails. Files: step 6 of "When you are done" and "When
  findings come back" in `parts/build-tail.md`, and the merge steps in `rules.yaml`.
- **The repo decides which checks run locally.** The builder follows the repo's AGENTS.md and never
  skips a hook. A prompt names a test by what it covers, never a whole suite. Files: "While you
  work" in `parts/build-tail.md`.
- **The builder runs the `bun verify` journeys.** `rules.yaml` has no verify phase, so in a repo
  with a verify setup the builder drives each changed feature, records its verdict, and publishes
  the report. Files: steps 2 and 3 of "When you are done" in `parts/build-tail.md`, step 4 of
  `parts/playbook-feature.md`, and the pipelines in `rules.yaml`.
- **Designs file their follow-ups, and investigations suggest them.** Both design prompts send each
  follow-up in `openItems`, so boxxy files it as an idea for triage. An investigation lists its
  follow-ups in its answers, and the owner picks which to file, and the owner's own agent session
  files them. Files: "When you are done" in both design prompts and in
  `prompts/investigation-v1.md`.
- **Every pull request opens ready.** Files: "The pull request" in `parts/build-tail.md`, and the
  playbooks in `parts/`.
- **A skill change reaches agents when its pin moves.** boxxy loads skills from the zgeoff/skills
  commit that `skills.ref` in `rules.yaml` pins. Move the pin in the same change as the prompts that
  depend on the new skill text.
