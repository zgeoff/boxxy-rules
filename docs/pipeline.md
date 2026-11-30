# The pipeline contract

Make every prompt, every part, the rules and the skills the pipeline loads agree with this doc. When
you change how the pipeline works, change this doc first.

## Principles

1. **Ask the owner for authority, not labour.** Agents file items, link them, rebase, fix and clean
   up. The owner decides and approves.
2. **Agents decide.** The owner sets what the project does, its architecture patterns, its stack and
   how cautious it is. When an item leaves one of those open, or triage can't make sense of it,
   triage routes it to an attended design, and every other agent decides and records the choice with
   its reason. The owner reviews choices after delivery, and no agent stops work to ask. In an
   attended design, the agent brings the owner each question in the owner's areas.
3. **Each item is the whole brief.** The next agent has nothing else, so hand over everything it
   needs in the item.
4. **Fix every defect you meet in the same pull request.** File a defect as a follow-up only when
   its fix belongs in another repo.
5. **Evidence, not votes.** Rest each claim on a run, a test or a check, and label a suspected cause
   as suspected.
6. **Done means proven.** A pull request is done when its checks are green on the latest push and
   every review finding is fixed or answered.
7. **Agents don't idle.** End an agent session when its own work is done. boxxy waits on CI, which
   costs nothing.

The owner hears from the pipeline only in these cases:

- an attended design;
- a hold, which boxxy raises when an agent closes out `blocked` for a reason its prompt allows, and
  when attempts or rounds run out, a check stalls, or the merge can't go ahead;
- a sign-off that `rules.yaml` lists, such as a skill or a README.

## Phases

Each kind of item has its pipeline in `rules.yaml`. An `idea` goes to triage, which sets its kind. A
`feature` then gets a design, a build, a review and a merge. A `design` or an `investigation` ends
after its design phase. Every other kind goes straight to build, review and merge. That includes a
`designed-feature`, which is one part of a split feature that the feature's design filed ready to
build.

| Phase           | The agent hands over                                                                                                  | The owner hears from it                                                                                                                         |
| --------------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Triage          | the kind, a body to the `work-items` template, and acceptance lines                                                   | never; triage sets `designMode: attended` for an open question in the owner's areas, or an item it can't make sense of                          |
| Design          | the design, a feature's acceptance checks, and a `design` item's suggested follow-ups                                 | never; the agent marks each choice in the owner's areas "Decided by: the agent"                                                                 |
| Attended design | the same as the design, but files the follow-ups the owner approved                                                   | in the session, one question at a time                                                                                                          |
| Investigation   | the answers as markdown on the item, with follow-ups the owner picks from                                             | never; the agent marks a question it can't answer as unanswered                                                                                 |
| Build           | a ready pull request, its `bun verify` report when the repo has a verify setup, and evidence for each acceptance line | a hold, when it closes out `blocked` for a refused action, missing evidence, a design the evidence shows is wrong, or a missing hillclimb input |
| Review          | the review tool's raw result                                                                                          | never                                                                                                                                           |
| Merge           | a merge, or a send-back to build or review                                                                            | the sign-off hold, and boxxy's own holds                                                                                                        |

For what the server does at each step, read boxxy's own docs.

## Rules across phases

- **Acceptance evidence for a build is a check that the builder runs itself.** In each line, name a
  test by its file, a `bun verify` verdict, a cold read and deslop for prose, a screenshot or a
  recording, or a command and the result it should show. Never name CI, a script that runs a suite,
  or the review. Meet the acceptance lines of a design or an investigation in what it hands over.
- **The builder closes out without waiting for CI.** The merge step waits for every required check,
  and sends the work back to build when one fails.
- **The builder runs the local checks that the repo's AGENTS.md asks for.** It never skips a hook.
  Name a test in a prompt by what it covers, never a whole suite.
- **The builder runs the `bun verify` journeys.** `rules.yaml` has no verify phase, so in a repo
  with a verify setup the builder drives each changed feature, records its verdict, and publishes
  the report.
- **Split a feature too big for one pull request.** Keep one part for this item in its design, and
  file each other part as a `designed-feature`, ready to build. Link a part only to the part it
  can't start without, so independent parts build at the same time.
- **Doc-only items end with suggested follow-ups.** End a `design` item that an agent designed
  alone, and an investigation, with suggested follow-ups on the item. The owner picks which to file,
  and the owner's own agent session files them. In an attended `design` item, file the follow-ups
  the owner approved in the session.
- **Open every pull request ready.**
- **A skill change reaches agents when its pin moves.** boxxy loads skills from the zgeoff/skills
  commit that `skills.ref` in `rules.yaml` pins. Move the pin in the same change as the prompts that
  depend on the new skill text.
