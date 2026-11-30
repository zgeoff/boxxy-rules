# The pipeline contract

This doc sets what the pipeline must do. Every prompt, every part, the rules and the skills the
pipeline loads must agree with it. When you change how the pipeline works, change this doc first.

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

The owner hears from the pipeline in three cases only:

- an attended design;
- a hold, which boxxy raises when an agent closes out `blocked` for a reason its prompt allows, and
  when attempts or rounds run out, a check stalls, or the merge can't go ahead;
- a sign-off that `rules.yaml` lists, such as a skill or a README.

## Phases

`rules.yaml` gives each kind of item its pipeline. An `idea` goes to triage, which sets its kind. A
`feature` then gets a design, a build, a review and a merge. A `design` or an `investigation` ends
after its design phase. Every other kind goes straight to build, review and merge.

| Phase           | The agent hands over                                                                                                  | The owner hears from it                                                                                                                         |
| --------------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Triage          | the kind, a body to the `work-items` template, and acceptance lines                                                   | never; an open owner-area question sets `designMode: attended`                                                                                  |
| Design          | the design, a feature's acceptance checks, and a `design` item's suggested follow-ups                                 | only for a `design` item, when it ends; each owner-area choice is marked "Decided by: the agent"                                                |
| Attended design | the same as the design, but files the follow-ups the owner approved                                                   | in the session, one question at a time                                                                                                          |
| Investigation   | the answers as markdown on the item, with follow-ups the owner picks from                                             | when it ends, with its answers; a question it can't answer is marked unanswered                                                                 |
| Build           | a ready pull request, its `bun verify` report when the repo has a verify setup, and evidence for each acceptance line | a hold, when it closes out `blocked` for a refused action, missing evidence, a design the evidence shows is wrong, or a missing hillclimb input |
| Review          | the review tool's raw result                                                                                          | never                                                                                                                                           |
| Merge           | a merge, or a send-back to build or review                                                                            | the sign-off hold, and boxxy's own holds                                                                                                        |

boxxy's [pipeline doc](https://github.com/zgeoff/boxxy/blob/main/docs/architecture/work/pipeline.md)
and its
[review, verify and merge design](https://github.com/zgeoff/boxxy/blob/main/docs/design/boxxy/review-and-merge.md)
cover what the server does at each step.

## Rules across phases

- **Acceptance evidence for a build is a check that the builder runs itself.** Each line names a
  test by its file, a `bun verify` verdict, a cold read and deslop for prose, a screenshot or a
  recording, or a command and the result it should show. No line names CI, a script that runs a
  suite, or the review. A design or an investigation meets its acceptance lines in what it hands
  over.
- **The builder closes out without waiting for CI.** The merge step waits for every required check,
  and sends the work back to build when one fails.
- **The repo decides which checks run locally.** The builder follows the repo's AGENTS.md and never
  skips a hook. A prompt names a test by what it covers, never a whole suite.
- **The builder runs the `bun verify` journeys.** `rules.yaml` has no verify phase, so in a repo
  with a verify setup the builder drives each changed feature, records its verdict, and publishes
  the report.
- **Doc-only items suggest their follow-ups.** A `design` item designed by an agent alone, and an
  investigation, end with suggested follow-ups on the item. The owner picks which to file, and the
  owner's own agent session files them. An attended `design` item files the follow-ups the owner
  approved in the session.
- **A feature too big for one pull request splits.** Its design puts the part that one pull request
  can build in this item, and files each other part as an idea. A part waits only on the part it
  can't start without, so independent parts build at the same time.
- **Every pull request opens ready.**
- **A skill change reaches agents when its pin moves.** boxxy loads skills from the zgeoff/skills
  commit that `skills.ref` in `rules.yaml` pins. Move the pin in the same change as the prompts that
  depend on the new skill text.
