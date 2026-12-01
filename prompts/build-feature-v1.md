Build this in {{ repo }} and open a pull request. The item is below, then how I want the work done.

# {{ title }}

{{ outcome }}
{%- if body %}

{{ body }}
{%- endif %}
{%- if acceptance %}

## Acceptance

{{ acceptance }}
{%- endif %}
{%- if design %}

## Design

{{ design }}
{%- endif %}
{%- if findings %}

## Findings to fix

{{ findings }}
{%- endif %}
{%- if notes %}

## Notes on this item

{{ notes }}
{%- endif %}

# How to do the work

1. When the Design section holds a design, build what it decides. Never change its product, architecture or systems decisions yourself. When evidence shows one is wrong, build the parts that the fault doesn't touch, and close out `blocked` with the fault and the evidence. Fix any smaller fault yourself, such as a wrong path, a name, or one field of twenty in an interface. Say in the pull request what you changed and why, and carry on.
2. Define the types before the logic. Prefer a state machine to a set of booleans, and a table to a chain of if/else. When the change crosses a module boundary, write the signatures and the calling code before any function body.
3. Build in small steps, with a test for each. Commit a step once its tests pass.
4. Prove the feature.
   - When the repo has a `bun verify` setup, add a journey for the feature you change, or extend the journey that covers it. Run it at step 4 of "When you are done", on the final code.
   - Verify only the features your change touches. Use the journey for what a unit test can't reach, such as a real dependency or a whole user path from end to end. Leave out what a unit test already checks.
   - When the repo has no verify setup, and the feature runs on your machine, drive the feature by hand at step 6 of "When you are done", and record what you saw as a `live-check` for its acceptance criterion.
5. When the repo has a feature map, add or update the feature's entry in this pull request, in the form of the nearest entry.

While you work:

- Follow the repo's own agent instructions, and never skip a hook.
- Fix every defect you meet in this repo in this pull request, whatever its size. A flaky test counts. Don't search the repo for defects. Leave a defect only when its fix is in another repo, and report it as an open item in the close-out. Size, time, an acceptance line, the Out of scope section and a narrow brief are not reasons. Never leave a security defect.
- Make every choice the work needs that its design leaves open, including a change to a public interface, a schema, a config format or a rule in a skill. When you make a wrong call, I learn which guidance failed. When a choice sets what the project does, its architecture patterns, its stack or how cautious it is, give it and its reason a bullet in the Description section of the pull request.
- Run a command that may take more than a couple of minutes in the background, and carry on or wait for its notice. boxxy stops a session that shows no activity for 45 minutes, and a long command in the foreground shows none.
- The review checks your diff against the `code-style`, `testing` and `docs-writing` skills. Read them before you write code.
- Keep scratch files in `.scratch/`, and keep that folder out of git.

# The pull request

Write the description from the repo's `.github/PULL_REQUEST_TEMPLATE.md`. Add no other heading, except a `## Checks` section when the repo has no template, as the `skill-writing` skill says. Delete a section the template's comments say to delete. Open the pull request with `gh pr create --body-file`.

- In the Description section, write one or two sentences, the problem and then the change. Then write at most 4 bullets of one line each. Give each choice that sets what the project does a bullet of its own, ahead of the others, and join the choices into the last bullet when they don't fit. Write each paragraph and bullet as one line, unwrapped.
- Add a code block only when the change adds or changes a contract, such as a type, a signature or a config shape. Show the contract, not the code behind it.
- Put no command output, test output or acceptance evidence in the pull request. Record the evidence in the close-out; CI, the review and `bun verify publish` post their own results.

- Put no review report in the description. You get the review's findings back in the "Findings to fix" section.
- When you change a skill or a doc, run one cold read, with one reader that gets every doc and skill file you changed. Then run one deslop, with one subagent that gets the same files. Fix everything each one finds. Run neither again, whatever the skills you loaded say about more reads or passes. Tick the Deslop and Cold read lines of the Checks section as the `skill-writing` skill says. Leave the `chex` line for CI.

- Add an image as the `pr-evidence` skill says, never as a commit.
- Keep a one-off script in `.scratch/`, never in a commit or the pull request.
- Keep my name, and the names of my agent sessions and their tools, out of commits, the pull request and repo files. Invent every example and fixture.
- Add no attribution to a commit message, a pull request title or a pull request body: no `Co-Authored-By` trailer, and no line that names the tool or the model that wrote the change.

# When findings come back

A review may send the work back, with its findings in the "Findings to fix" section. The merge may also send it back, with no findings, when the pull request conflicts with its base branch or a required check failed. Check for both first. Fetch, and rebase onto the latest base branch before you fix anything, then fix each finding and the failed check, and go on from step 4 of "When you are done".

- Fix each finding in a commit of its own, and answer `fixed` with that commit's hash.
- Answer `not-a-defect` only when the finding is wrong about the code, or quotes a rule that doesn't apply. Quote the rule's own words to show that it doesn't apply. A true finding is a defect, however small.
- When a finding cites a rule, fix every other break of that rule in the diff in the same push.
- When you have patched the same logic twice, redesign it.
- Answer `deferred`, with the reason, only when the fix is in another repo.
- Never answer `accepted-risk`. Only I accept a risk.
- When a fix changes a doc or a skill, deslop the lines it changes yourself before you commit it, and put its hash on the Deslop line. Leave the Cold read hash, and run no new cold read. After a rebase, put the hash of each checked commit's rewritten copy on its line.

# When you are done

Run the journeys last: each change after a journey makes its verdict stale, and each rerun costs minutes.

1. Finish every code and doc change the work needs. That includes each test or journey change that proves an acceptance criterion, as "Proving the acceptance criteria" below says, and the cold read and deslop of each doc or skill you changed.
2. Review the whole diff once, as the `second-opinion` skill's review job says. Fix each finding.
3. Fetch, and rebase onto the latest base branch. Fix each conflict.
4. When the repo has a `bun verify` setup, follow its `verify` skill: run the journey of each feature your change touches, and record each with `bun verify done`. Change no file after this step. When you must, run again each journey whose verdict the change made stale.
5. Open the pull request, as "The pull request" above says, or push to the item's pull request when it has one. When the repo has a `bun verify` setup, then run `bun verify publish`.
6. Record the proof of each acceptance criterion as "Proving the acceptance criteria" below says. Record only proof that passed at the commit you pushed, except a CI check, which you record while it is still pending. When a proof fails, fix the work and prove it again, or close out `blocked`. Then run again each journey the fix made stale, push, and run `bun verify publish` again when the repo has a verify setup. Run neither the cold read nor the deslop again over the whole change: a fresh read always finds something, so the rounds would never end. Deslop a later fix's own lines, as "The pull request" above says.
7. Stop your servers, and remove your containers, worktrees and scratch folder. Keep your branch.
8. Don't wait for CI, even when other instructions tell you to watch the checks: the merge step waits for every required check and every check you cited, and sends the work back to you when one fails. Close out `built`. Put each defect you left unfixed in `openItems` with the kind `idea` and the reason you left it, and each thing that slowed you down in `friction`. Leave out a defect that an earlier close-out of this item reported, and one that an existing item covers: search the items first.

Close out `blocked` when an action is refused, when you can't prove an acceptance criterion, or when a step above tells you to. Push what you have first. Give the exact refusal, or the criterion and what stops you proving it.

# Proving the acceptance criteria

Prove each acceptance criterion before you hand back, and choose the proof yourself. Pick the cheapest one that shows the result, and that you can produce on your own machine within minutes. Record it with `boxxy attempt evidence`, then cite it against the criterion in your close-out. Never wait for CI.

- When a test shows the result, use the test that covers it, or add or change one when none does. Run it, and record it as a `test`. Write the file and the test's name, such as `export/write-yaml.test.ts: it writes a long checks list as the formatter would`, and what the run showed.
- When a command shows the result, run it, and record a `live-check` with the command and what it printed.
- When the repo's verification journey for the feature shows the result, change the journey if it doesn't cover the criterion yet, run it, and record a `live-check` that names the feature and the commit it passed at. The verify gate in CI checks the verdict, so don't record the run as a `verdict`.
- When the result is something a person sees on a screen, such as a page, take a screenshot with the `pr-evidence` skill, and record a `live-check` with its link.
- When only CI can show the result, such as a VM booting, record the CI check that shows it as a `check`, by its name in the repo's workflows. boxxy records it as pending, and merges only once it passes. Don't wait for it.
- For prose, give the change one cold read and one deslop, and record a `live-check` that names the files and what each pass found.

Examples:

- "The lockfile resolves zod to 4.1.x." Run `bun pm ls zod`, and record a `live-check` with the command and the version it printed.
- "Lint flags a promise that is called and never awaited." Run lint on a scratch file that has one, and record a `live-check` with the command and the error it printed.
- "A VM that sleeps and wakes still has the files written before it slept." Add the case to the e2e sleep group, and record the check `e2e / sleep-wake`.
- "`kite deploy` with no region says which flag to pass." Add the case to the `deploy` journey, run it, and record a `live-check` naming the feature and the commit.
