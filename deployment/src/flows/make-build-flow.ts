import { merge } from '@boxxy/github';
import { defineFlow, end, hold } from '@boxxy/kit';
import type { AnyWorker, FlowItem, FlowTools, Recipe } from '@boxxy/kit';
import { review } from '@zgeoff/boxxy-noslop';
import { changedPathsStep } from '@zgeoff/boxxy-paths';
import { z } from 'zod';
import { goAheadSenders, noslopCheck } from '../policy/constants.ts';
import { isSteering } from '../policy/is-steering.ts';
import { changedPathsV1 } from '../recipes/changed-paths-v1.ts';
import { designV2 } from '../recipes/design-v2.ts';
import { mergeSquashV1 } from '../recipes/merge-squash-v1.ts';
import { reviewNoslopV1 } from '../recipes/review-noslop-v1.ts';
import { build } from '../steps/build.ts';
import { design } from '../steps/design.ts';
import type { evidence } from '../steps/evidence.ts';
import type { openItem } from '../steps/open-item.ts';
import { pullRequest } from '../steps/pull-request.ts';
import { buildInput } from './build-input.ts';
import { toJsonl } from './constants.ts';

const lines = z.array(z.string());

const reports = {
  designWanted: z.object({
    title: z.string(),
    repo: z.string(),
    body: z.string(),
    acceptance: lines,
    reply: z.literal('designed'),
  }),
  goAheadNeeded: z.object({
    pullRequest,
    head: z.string(),
    paths: lines,
    reply: z.literal('goAhead'),
  }),
  landed: z.object({ pullRequest, commit: z.string() }),
};

const goAhead = z.object({
  pullRequest,
  head: z.string(),
  decision: z.enum(['merge', 'changes', 'stop']),

  // what the owner wants changed; empty unless the decision is `changes`
  findings: lines,
});

type GoAhead = z.output<typeof goAhead>;

const receives = {
  designed: z.object({ location: z.string(), acceptance: lines }),
  goAhead,
};

const sendBackBudget = 3;
const sendBackCauses = ['review', 'repair', 'stale', 'owner'] as const;
const roundsMax = 1 + sendBackCauses.length * sendBackBudget;

type SendBackCause = (typeof sendBackCauses)[number];

// One build flow per item type, named `build-<type>`, which differ only in the build recipe.
export function makeBuildFlow(type: string, buildRecipe: Recipe<typeof build, AnyWorker>) {
  return defineFlow({
    name: `build-${type}`,
    input: buildInput,
    steps: { design, build, review, changedPaths: changedPathsStep, merge },
    recipes: {
      design: designV2,
      build: buildRecipe,
      review: reviewNoslopV1,
      changedPaths: changedPathsV1,
      merge: mergeSquashV1,
    },
    reports,
    receives,
    reporters: { designWanted: toJsonl, goAheadNeeded: toJsonl, landed: toJsonl },
    facts: { 'item.held': [toJsonl] },
    async run(item, steps, tools) {
      for (const waited of item.fields.waitsFor) {
        await tools.items.file(waited.type, waited.key, waited.filing);
      }

      const designed =
        item.fields.designMode === 'attended' ? await readAttendedDesign(item, tools) : null;

      const sendBacks = new Map<SendBackCause, number>();
      const goAheads = new Map<string, GoAhead>();

      let findings: string[] = [];
      let findingsFromReview = false;
      let earlierHead: string | null = null;

      const canSendBack = (cause: SendBackCause): boolean => {
        const spent = (sendBacks.get(cause) ?? 0) + 1;

        sendBacks.set(cause, spent);

        return spent <= sendBackBudget;
      };

      for (let round = 1; round <= roundsMax; round += 1) {
        const built = await steps.build.start(
          `build/${round}`,
          {
            repo: item.fields.repo,
            title: item.title,
            body: item.fields.body,
            acceptance: designed?.acceptance ?? item.fields.acceptance,
            design: designed?.location ?? null,
            findings,
            notes: [],
          },
          { continues: round > 1 ? `build/${round - 1}` : null },
        );

        if (built.outcome !== 'built') {
          return hold(`build ${built.outcome}`);
        }

        const builtPullRequest = built.value.pullRequest;
        const head = built.value.head;

        fileOpenItems(item, round, built.value.openItems, tools);

        if (item.fields.rollout !== null && built.value.unusual !== null) {
          return end('flagged', { pullRequest: builtPullRequest, note: built.value.unusual });
        }

        const [reviewed, changed] = await Promise.all([
          steps.review.start(`review/${round}`, {
            pullRequest: builtPullRequest,
            head,
            earlierHead,
            fixes: findingsFromReview,
          }),
          steps.changedPaths.start(
            `changed-paths/${builtPullRequest.repo}/${builtPullRequest.number}/${head}`,
            { pullRequest: builtPullRequest, head },
          ),
        ]);

        earlierHead = head;

        // review's contract: a result for another head ends failed, which the process can't check
        if (reviewed.outcome === 'changes-requested' && reviewed.value.head === head) {
          if (!canSendBack('review')) {
            return hold('rounds used up');
          }

          findings = reviewed.value.findings;
          findingsFromReview = true;
          continue;
        }

        if (reviewed.outcome !== 'passed' || changed.outcome !== 'listed') {
          return hold('review or changed-paths failed');
        }

        findingsFromReview = false;

        if (changed.value.truncated || changed.value.paths.some(isSteering)) {
          const at = `${builtPullRequest.repo}/${builtPullRequest.number}/${head}`;

          tools.reports.goAheadNeeded.send(`go-ahead/${at}`, {
            pullRequest: builtPullRequest,
            head,
            paths: changed.value.paths,
            reply: 'goAhead',
          });

          let answer = goAheads.get(at);

          if (answer === undefined) {
            answer = await readGoAhead(tools, builtPullRequest, head);

            goAheads.set(at, answer);
          }

          if (answer.decision === 'stop') {
            return end('stopped');
          }

          if (answer.decision === 'changes') {
            if (!canSendBack('owner')) {
              return hold('rounds used up');
            }

            findings = answer.findings;
            continue;
          }
        }

        const merged = await steps.merge.start(`merge/${head}/${round}`, {
          pullRequest: builtPullRequest,
          heads: [head, reviewed.value.head, changed.value.head],
          checks: [...collectCitedChecks(built.value.evidence), noslopCheck],
        });

        if (merged.outcome === 'merged') {
          if (item.fields.tell) {
            tools.reports.landed.send('landed', {
              pullRequest: builtPullRequest,
              commit: merged.value.commit,
            });
          }

          return end('merged');
        }

        if (merged.outcome === 'repair') {
          if (!canSendBack('repair')) {
            return hold('rounds used up');
          }

          findings = buildRepairFindings(merged.value.cause, merged.value.failed);
          continue;
        }

        if (merged.outcome === 'stale') {
          if (!canSendBack('stale')) {
            return hold('rounds used up');
          }

          findings = [
            `The pull request's head moved to ${merged.value.head} before the merge. Check the head, then push once for the round.`,
          ];

          continue;
        }

        return hold(`merge ${merged.outcome}`);
      }

      return hold('rounds used up');
    },
  });
}

type BuildItem = FlowItem<z.output<typeof buildInput>>;

type BuildTools = FlowTools<typeof reports, typeof receives>;

async function readAttendedDesign(item: BuildItem, tools: BuildTools) {
  tools.reports.designWanted.send('design-wanted', {
    title: item.title,
    repo: item.fields.repo,
    body: item.fields.body,
    acceptance: item.fields.acceptance,
    reply: 'designed',
  });

  const received = await tools.messages.next('designed');

  return received.value;
}

// Files each open item as an idea, in the repo its fix belongs in, without waiting on it.
function fileOpenItems(
  item: BuildItem,
  round: number,
  openItems: readonly z.output<typeof openItem>[],
  tools: BuildTools,
): void {
  for (const [index, found] of openItems.entries()) {
    void tools.items.file('idea', `${item.key}/build/${round}/open-item-${index + 1}`, {
      title: found.title,
      body: found.body,
      fields: { repo: found.repo ?? item.fields.repo },
    });
  }
}

type PullRequest = z.output<typeof pullRequest>;

// The next go-ahead for this pull request and head, from the owner or his lead agent. Every other
// go-ahead is skipped, never applied.
async function readGoAhead(tools: BuildTools, target: PullRequest, head: string) {
  for (;;) {
    const received = await tools.messages.next('goAhead');

    if (goAheadSenders.includes(received.by) && isSameHead(received.value, target, head)) {
      return received.value;
    }
  }
}

function isSameHead(answer: GoAhead, target: PullRequest, head: string): boolean {
  return (
    answer.pullRequest.repo === target.repo &&
    answer.pullRequest.number === target.number &&
    answer.head === head
  );
}

function collectCitedChecks(cited: readonly z.output<typeof evidence>[]): string[] {
  return cited.filter((proof) => proof.kind === 'check').map((proof) => proof.ref);
}

function buildRepairFindings(cause: 'conflict' | 'checks-red', failed: readonly string[]) {
  return cause === 'conflict'
    ? ['The pull request conflicts with its base branch. Rebase, fix the conflict, then push once.']
    : [
        `These required checks failed at the head: ${failed.join(', ')}. Fix each one, then push once.`,
      ];
}
