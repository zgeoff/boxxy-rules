# The pipeline contract

Make every prompt, every part, the rules and the skills the pipeline loads agree with this doc. When
you change how the pipeline works, change this doc first.

## Principles

1. **Ask the owner for authority, not labour.** Agents file items, link them, rebase, fix and clean
   up. The owner decides and approves.
2. **Agents decide.** The owner sets what the project does, its architecture patterns, its stack and
   how cautious it is. When an item leaves one of those open, or triage can't make sense of it,
   triage routes it to an attended design. Every other agent makes each choice itself and records it
   with its reason. The owner reviews choices after delivery, and no agent stops work to ask. In an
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
- a sign-off that `rules.yaml` lists, such as a skill or a README;
- the suggested follow-ups of a doc-only item, for the owner to pick from.

## Writing the prompts

1. **Leave the how to the agent.** Tell it what the work is and what done means. Name the skill that
   sets the shape of each output, such as `design-docs` for a design, and have the agent follow it.
2. **Put only boxxy's own rules in a prompt:** the item, how to close out and how to record
   evidence. Leave every other rule in the repo's AGENTS.md, a skill or the pull request template,
   and point the agent at it. When a prompt would need to override a skill, fix the skill.
3. **Fix the tool.** When agents trip on a tool, change the tool so the mistake can't happen. Treat
   a prompt line that works around a tool as a bug in the tool.
4. **Add a line only on evidence.** Add one when transcripts show agents making the mistake without
   it, and remove it once you fix the cause.
5. **Write the rule.** Leave out the incident behind it and its chain of exceptions.
6. **Keep notes to facts about the item,** such as why an earlier attempt failed. Keep instructions
   about tools out of notes.

## Phases

Each kind of item has its pipeline in `rules.yaml`. An `idea` goes to triage, which sets its kind. A
`feature` then gets a design, a build, a review and a merge. A `design` or an `investigation` ends
after its design phase. Every other kind goes straight to build, review and merge. That includes a
`designed-feature`, one part of a split feature that the agent who designed the feature filed ready
to build.

| Phase           | The agent hands over                                                                                                  | The owner hears from it                                                                                                                         |
| --------------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Triage          | the kind, a body to the `work-items` template, and acceptance criteria                                                | never; triage sets `designMode: attended` for an open question in the owner's areas, or an item it can't make sense of                          |
| Design          | the design, a feature's acceptance criteria, and a `design` item's suggested follow-ups                               | never; the agent marks each choice in the owner's areas "Decided by: the agent"                                                                 |
| Attended design | the same as the design, but files the follow-ups the owner approved                                                   | in the session, one question at a time                                                                                                          |
| Investigation   | the answers as markdown on the item, with follow-ups the owner picks from                                             | never; the agent marks a question it can't answer as unanswered                                                                                 |
| Build           | a ready pull request, its `bun verify` report when the repo has a verify setup, and evidence for each acceptance criterion | a hold, when it closes out `blocked` for a refused action, missing evidence, a design the evidence shows is wrong, or a missing hillclimb input |
| Review          | the review tool's raw result                                                                                          | never                                                                                                                                           |
| Merge           | a merge, or a send-back to build or review                                                                            | the sign-off hold, and boxxy's own holds                                                                                                        |

For what the server does at each step, read boxxy's own docs.

## Acceptance and proof

Triage and design write each acceptance criterion as one plain sentence about what someone would see when the work is done, with one result per criterion. They write a criterion for each result the work changes, and for each behaviour the work must keep that nothing in the repo proves yet. They never say how to prove a criterion, because the builder picks the proof after it reads the code.

The builder proves each criterion with exactly one proof, and records it with `boxxy attempt evidence` before it hands back. It picks any proof that shows the result, such as:

- A test it writes or changes, or one that already shows the result. It records the test's file and name as `test` evidence. When the repo's pre-push hook runs the tests related to the change, the builder needs no separate test run to prove it.
- The result of a journey, for a feature it changed. It records the result as `live-check` evidence, with the feature and the commit.
- A command and what it printed, such as the version a lockfile resolves, lint flagging a sample file, or a search that finds no caller of a removed function. It records both as `live-check` evidence.
- A screenshot or a recording of something a person sees on a screen. It uploads it as the `pr-evidence` skill says, and records its link as `live-check` evidence.
- A before-and-after measurement, for work that makes something faster or moves a number. It uploads the raw output, and records its link as `live-check` evidence.
- A log line or an output file from a local run of what it changed, such as a server's startup line. It records it as `live-check` evidence.
- One cold read and one deslop, for a criterion about prose. It records what each pass found as `live-check` evidence.
- A CI check, when only CI can show the result, such as a VM boot or an end-to-end test. The builder writes the proof, cites the check by name as `check` evidence, and hands back without waiting for it. boxxy records the check as pending, and the merge step requires every check a builder cited.

The builder runs the journey of each feature it changed, once, as its last step, because the verify gate needs each result. It adds a journey only for a new feature that no journey covers. It never runs lint, typecheck or the docs checks over the repo by hand when the pre-push hook runs them. It never waits for CI.

## Rules across phases

- **The builder runs the local checks listed in the repo's AGENTS.md.** It never skips a hook.
  Name a test in a prompt by what it covers, never a whole suite.
- **The builder runs a long command in the background.** boxxy stops a session that shows no activity for 45 minutes, and a turn ending or a background task's notice counts as activity while a long foreground command does not. The builder runs any command that may take more than a couple of minutes in the background, and carries on or waits for its notice.
- **The builder runs the `bun verify` journeys.** `rules.yaml` has no verify phase, so in a repo
  with a verify setup the builder drives each changed feature, records its verdict, and publishes
  the report.
- **The builder runs the journeys last.** In each round, it finishes every code and doc change,
  including the review's fixes, and rebases onto the base branch before it runs a journey, so each
  journey runs once on the code it pushes.
- **Split a feature too big for one pull request.** Keep one part for this item in its design, and
  file each other part as a `designed-feature`, ready to build. Link a part only to the part it
  can't start without, so independent parts build at the same time.
- **End a doc-only item with suggested follow-ups.** When an agent designs a `design` item without the owner, or answers an investigation, it ends by listing the work items its result calls for. It writes them on the item, as suggestions, and files none of them. The owner picks which to file, and the owner's own session files those. In an attended design, the agent files the ones the owner approved in the session.
- **Open every pull request ready.**
- **Give a change one cold read and one deslop.** When an agent changes a doc or a skill, it runs
  one cold read across every doc and skill file the change touches, then one deslop across the same
  files. It fixes everything each one finds, and runs neither again over the whole change. A later fix gets a deslop of
  only its own lines, which the PR-body check needs. The builder records each pass once, and that
  record serves each acceptance criterion about prose.
- **A skill change reaches agents when its pin moves.** boxxy loads skills from the zgeoff/skills
  commit that `skills.ref` in `rules.yaml` pins. Move the pin in the same change as the prompts that
  depend on the new skill text.
