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
   choices after delivery, and no agent stops work to ask.
3. **Each item is the whole brief.** The next agent has nothing else, so each phase hands over
   everything the next one needs.
4. **Fix every defect you meet in the same pull request.** File a follow-up only when the fix
   belongs in another repo.
5. **Evidence, not votes.** A claim rests on a run, a test or a check, and a suspected cause stays
   labelled as suspected.
6. **Done means proven.** A pull request is done when its checks are green on the latest push and
   every review finding is fixed or answered.
7. **Agents don't idle.** An agent session ends when its own work is done. boxxy waits on CI, which
   costs nothing.

The owner hears from the pipeline in three cases only:

- an attended design;
- a hold that boxxy raises, such as a refused action or used-up attempts;
- a sign-off that `rules.yaml` lists, such as a skill or a README.
