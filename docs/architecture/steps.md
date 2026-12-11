# Steps

A step is one unit of work that a flow starts: its input schema, and the outcomes it can end with,
each with its own schema. The deployment declares the steps of the owner's coding engine, and each
one is a published contract. The server stores each outcome as its parse returned it and never
parses it again, so a later version's flows read old outcomes as they were stored. Once a version
that holds a step is live, the step's schemas only grow, so no schema promises a field an old
outcome lacks. A change of meaning takes a new step name. Every outcome of an agent step carries
`friction`: what slowed the agent down, and the change that would fix it.

```mermaid
flowchart LR
  triage --> design
  triage --> build
  design --> build
  build --> review
  build --> changed[changed-paths]
  review --> merge
  changed --> merge
```

[Overview](./overview.md) shows how the deployment reaches the server. The flows that put these
steps in order are still a design, in [flows](../design/deployment/flows.md).

## Who serves each step

No recipe runs a step yet. Once the recipes are built, an agent runs `triage`, `design` and `build`,
and returns its outcome as structured output, which the step's schemas check, and a worker of the
owner's plug-ins, still to build, serves `review` and `changed-paths`, so neither of their outcomes
carries `friction`. `review` takes the head its last round read as `earlierHead`, and `fixes: true`
when that round requested changes, so it judges the fixes. `merge` is not declared here: it comes
with `@boxxy/github`. Its input is the `pullRequest` shape every step here uses, the heads that must
all be current, and the checks required beside the base branch's own, so a pull request one step
names passes to the merge unchanged. A step the deployment declares under the name of a plug-in's
step takes that step's place, so a step named `merge` here would replace `@boxxy/github`'s.

The `design` step serves the design, the plan and the investigation recipes, which all end with a
text, its location, criteria and follow-ups. `audit` is not declared until the audit flow is built.

## The head a build pushed

`build` ends `built` with the head it pushed, and `review` and `changed-paths` each name the head
they covered, so a flow can tie the review, the changed paths and the merge to one head, and a
result for an older head never lets a newer one merge. `changed-paths` reads the paths from git, and
a flow trusts that list over the builder's own account. It ends `listed` with `truncated: true` when
GitHub cut the list short, so a flow can treat the change as touching a steering path.

## The shapes steps share

The steps share four shapes, each in its own module under `deployment/src/steps/`: a pull request,
an open item, a piece of evidence, and the friction list. A piece of evidence is the proof a builder
chose for one criterion, and its `ref` names a test's file and name, a command and its output, or a
CI check. Change a shared shape and every outcome that holds it changes, so a field added to one
only grows each of those outcomes. An open item is work an agent found and didn't do, which the flow
files as an `idea`; its `repo` names the repo the fix belongs in, when that isn't the item's own.
Triage's `accepted` names one of the item types the `triage` step lists in
`deployment/src/steps/triage.ts`.
