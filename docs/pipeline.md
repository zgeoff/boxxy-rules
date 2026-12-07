# The pipeline contract

Make every prompt, every part, the rules and the skills the pipeline loads agree with this doc. When
you change how the pipeline works, change this doc first.

## Principles

1. **Ask the owner for authority, not labour.** Agents file items, link them, rebase, fix and clean
   up. The owner decides and approves.
2. **Agents decide.** The owner sets the high-level architecture and the stack. When an item leaves
   either open, triage can't tell what outcome it asks for, or its fix belongs in a repo boxxy
   doesn't manage, triage routes it to an attended design. Otherwise triage keeps the design mode
   the item was filed with, and never moves an attended item back to an agent. Every other agent makes each choice itself and records it
   with its reason. The owner reviews choices after delivery, and no agent stops work to ask the owner a question. An agent closes out `blocked` only for a reason its prompt allows. In an
   attended design, the agent brings the owner each question in the owner's areas.
3. **Each item is the whole brief.** The next agent has nothing else, so hand over everything it
   needs in the item.
4. **Fix every defect you meet in the same pull request, whatever its size.** Report work as an
   open item only when it needs a design of its own or its fix belongs in another repo. boxxy files
   each open item for triage, which sets its kind and whether it gets a design. A builder names the
   repo on an open item whose fix belongs in another repo. boxxy files it in that repo when boxxy
   manages it. Otherwise boxxy files it in the item's own repo, with the repo named in its body.
5. **Evidence, not votes.** Rest each claim on a run, a test or a check, and label a suspected cause
   as suspected.
6. **Done means proven.** A pull request is done when its checks are green on the latest push and
   every review finding is fixed or answered.
7. **Lean the way the engineering principles say.** Every design, plan and build agent loads the
   `engineering-principles` skill. A design lists the risks it accepts. A builder answers a finding
   about a listed risk `accepted-risk` and cites the design's entry, unless the build changed whom
   the failure reaches or whether they would notice. For a risk the design doesn't list, or work
   with no design, the builder applies the skill's risk test, answers `accepted-risk` when it
   accepts the risk, and records the risk and its reason in the pull request.
8. **Agents don't idle.** End an agent session when its own work is done. boxxy waits on CI, which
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
2. **Put only boxxy's own rules in a prompt:** the item, the playbook for its kind, how to close
   out and how to record evidence. Leave every other rule in the repo's AGENTS.md, a skill or the pull request template,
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
after its design phase. Every other kind goes straight to build, review and merge, unless it is
routed to an attended design, which then runs before its build. That includes a
`designed-feature`, one part of a split feature that the agent who designed the feature filed ready
to build.

| Phase           | The agent hands over                                                                                                            | The owner hears from it                                                                                                                                                                                 |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Triage          | the kind and the design mode; for a kind with no design phase, also a body to the `work-items` template and acceptance criteria | never; triage sets `designMode: attended` when an item leaves the high-level architecture or the stack open, or when it can't tell what outcome the item asks for                                       |
| Design          | the design with the risks it accepts, a feature's acceptance criteria, and a `design` item's suggested follow-ups               | the suggested follow-ups of a `design` item; the agent lists each choice in the owner's areas under Designer's calls and assumptions                                                                    |
| Attended design | the same as the design, but files the follow-ups the owner approved                                                             | in the session, one question at a time                                                                                                                                                                  |
| Investigation   | the answers as markdown on the item, with follow-ups the owner picks from                                                       | the follow-ups it suggests; the agent marks a question it can't answer as unanswered                                                                                                                    |
| Build           | a ready pull request, its `bun verify` report when the repo has a verify setup, and evidence for each acceptance criterion      | a hold, when it closes out `blocked` for a refused action, missing evidence, a decision the request or the notes make, outside a design, that the evidence shows is wrong, or a missing hillclimb input |
| Review          | the review tool's raw result                                                                                                    | never                                                                                                                                                                                                   |
| Merge           | a merge, or a send-back to build or review                                                                                      | the sign-off hold, and boxxy's own holds                                                                                                                                                                |

For what the server does at each step, read boxxy's own docs.

## Acceptance and proof

Design writes the acceptance criteria, and triage writes them for a kind with no design phase. Each criterion is one plain sentence about what someone would see when the work is done, with one result per criterion. Write a criterion for each result the work changes, and for each behaviour the work must keep that nothing in the repo proves yet. Never say how to prove a criterion, because the builder picks the proof after it reads the code. A `design` or `investigation` item has no build, so each of its criteria says what the design or the answers must hold.

The builder proves each criterion with one proof that shows the result, and records it with `boxxy attempt evidence` before it hands back:

- a test, as `test` evidence, with its file and name;
- a command and its output, a screenshot, a measurement or a log line, as `live-check` evidence;
- a CI check, when only CI can show the result, such as a VM boot. The builder cites the check's name as `check` evidence right after it pushes, before the check finishes. boxxy records it as pending, and merges only once every check a builder cited passes.

## Rules across phases

- **The builder runs a long command in the background.** boxxy stops a session that shows no activity for 45 minutes, and a long command in the foreground shows none.
- **The builder pushes once, after it verifies.** Each push runs the repo's pre-push checks, so the builder finishes the work, reviews it, fixes the findings, rebases, verifies its change as the repo's `verify` skill says, stops the app, then pushes once and opens the pull request. It publishes the verify report after the push, because publish needs an open pull request. When review or CI sends the work back, the builder fixes every failed check and every finding it doesn't answer `accepted-risk` or `deferred`, then pushes once for the round. After a fix, the builder verifies again only what the fix changed.
- **Split a feature too big for one pull request.** Keep one part for this item in its design, and
  file each other part as a `designed-feature`, ready to build. Link a part only to the part it
  can't start without, so independent parts build at the same time.
- **End a doc-only item with suggested follow-ups.** When an agent designs a `design` item without the owner, or answers an investigation, it ends by listing the work items its result calls for. It writes them on the item, as suggestions, and files none of them. The owner picks which to file, and the owner's own session files those. In an attended design, the agent files the ones the owner approved in the session.
- **Open every pull request ready.**
- **A skill change reaches agents when its pin moves.** boxxy loads skills from the zgeoff/skills
  commit that `skills.ref` in `rules.yaml` pins. Move the pin in the same change as the prompts that
  depend on the new skill text.
