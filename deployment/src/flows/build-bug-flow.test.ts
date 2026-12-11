import { expect, test } from 'bun:test';
import { buildHistory, evaluate } from '@boxxy/testing';
import { atc } from '@zgeoff/boxxy-atc/server';
import {
  atcGatewayURL,
  endAtcTurn,
  seedAtcGrant,
  seedAtcRepo,
  spawnRequests,
} from '@zgeoff/boxxy-atc/test-utils/atc-gateway-handlers';
import { buildMockTurnUsage } from '@zgeoff/boxxy-atc/test-utils/build-mock-turn-usage';
import { seedRepo } from '@zgeoff/boxxy-paths/test-utils/github-handlers';
import { buildBugV2 } from '../recipes/build-bug-v2.ts';
import { triageV2 } from '../recipes/triage-v2.ts';
import { loadHistoryWithSenders } from '../test-utils/load-history-with-senders.ts';
import { readAtcStartRequest } from '../test-utils/read-atc-start-request.ts';
import { buildBugFlow } from './build-bug-flow.ts';
import { ideaFlow } from './idea-flow.ts';

function setupTest() {
  const worker = atc({
    url: atcGatewayURL,
    token: 'boxxy-token',
    skillsRoot: '/srv/skills',
    githubToken: 'github-token',
  }).hosts['atc-session'];

  return { worker };
}

test('it carries a bug from filed to merged, and reports it landed when the item asked to hear', async () => {
  const item = {
    key: 'idea/empty-titles/bug',
    type: 'bug',
    title: 'Refuse empty note titles',
    body: '',
    fields: {
      repo: 'example/notes',
      tell: true,
      designMode: 'agent',
      body: 'Saving a note with an empty title stores it with no title.',
      acceptance: ['A note with an empty title is refused with a message that says why.'],
      waitsFor: [],
      rollout: null,
    },
  };

  const history = buildHistory(buildBugFlow)
    .done('build', 'build/1', 'built', {
      pullRequest: { repo: 'example/notes', number: 12 },
      head: 'aaa1111',
      evidence: [],
      openItems: [],
      unusual: null,
      friction: [],
    })
    .done('review', 'review/1', 'passed', { head: 'aaa1111' })
    .done('changedPaths', 'changed-paths/example/notes/12/aaa1111', 'listed', {
      head: 'aaa1111',
      paths: ['src/save-note.ts'],
      truncated: false,
    })
    .done('merge', 'merge/aaa1111/1', 'merged', { commit: 'f0e1d2c' });

  const evaluation = await evaluate({ flow: buildBugFlow, item, history });

  expect({ intents: evaluation.intents, verdict: evaluation.verdict }).toStrictEqual({
    intents: [
      {
        kind: 'report',
        key: 'landed',
        report: 'landed',
        value: { pullRequest: { repo: 'example/notes', number: 12 }, commit: 'f0e1d2c' },
      },
    ],
    verdict: { kind: 'end', reason: 'merged' },
  });
});

test('it starts the first build with the item as triage wrote it', async () => {
  const item = {
    key: 'idea/empty-titles/bug',
    type: 'bug',
    title: 'Refuse empty note titles',
    body: '',
    fields: {
      repo: 'example/notes',
      tell: false,
      designMode: 'agent',
      body: 'Saving a note with an empty title stores it with no title.',
      acceptance: ['A note with an empty title is refused with a message that says why.'],
      waitsFor: [],
      rollout: null,
    },
  };

  const evaluation = await evaluate({
    flow: buildBugFlow,
    item,
    history: buildHistory(buildBugFlow),
  });

  expect(evaluation.intents).toStrictEqual([
    {
      kind: 'start',
      key: 'build/1',
      step: 'build',
      recipe: 'build-bug-v2',
      state: 'wanted',
      input: {
        repo: 'example/notes',
        title: 'Refuse empty note titles',
        body: 'Saving a note with an empty title stores it with no title.',
        acceptance: ['A note with an empty title is refused with a message that says why.'],
        design: null,
        findings: [],
        notes: [],
      },
      continues: null,
      fields: {},
    },
  ]);
});

test('it merges the heads that review passed and changed-paths listed, with each cited check', async () => {
  const item = {
    key: 'idea/empty-titles/bug',
    type: 'bug',
    title: 'Refuse empty note titles',
    body: '',
    fields: {
      repo: 'example/notes',
      tell: false,
      designMode: 'agent',
      body: 'Saving a note with an empty title stores it with no title.',
      acceptance: ['A note with an empty title is refused with a message that says why.'],
      waitsFor: [],
      rollout: null,
    },
  };

  const history = buildHistory(buildBugFlow)
    .done('build', 'build/1', 'built', {
      pullRequest: { repo: 'example/notes', number: 12 },
      head: 'aaa1111',
      evidence: [
        {
          criterion: 'A note with an empty title is refused with a message that says why.',
          kind: 'test',
          ref: 'src/save-note.test.ts: it refuses a note with an empty title',
          commit: 'aaa1111',
        },
        {
          criterion: 'A note with an empty title is refused with a message that says why.',
          kind: 'check',
          ref: 'ci / e2e',
          commit: 'aaa1111',
        },
      ],
      openItems: [],
      unusual: null,
      friction: [],
    })
    .done('review', 'review/1', 'passed', { head: 'b2c3d4e' })
    .done('changedPaths', 'changed-paths/example/notes/12/aaa1111', 'listed', {
      head: 'aaa1111',
      paths: ['src/save-note.ts'],
      truncated: false,
    });

  const evaluation = await evaluate({ flow: buildBugFlow, item, history });

  expect(evaluation.intents).toStrictEqual([
    {
      kind: 'start',
      key: 'merge/aaa1111/1',
      step: 'merge',
      recipe: 'merge-squash-v1',
      state: 'wanted',
      input: {
        pullRequest: { repo: 'example/notes', number: 12 },
        heads: ['aaa1111', 'b2c3d4e', 'aaa1111'],
        checks: ['ci / e2e', 'noslop'],
      },
      continues: null,
      fields: {},
    },
  ]);
});

test.each([
  ['a steering path changed', ['src/save-note.ts', 'README.md'], false, ['README.md']],
  ['changed-paths cut the list short', ['src/save-note.ts'], true, []],
])(
  'it reports only the steering paths and waits for a go-ahead when %s',
  async (_case, paths, truncated, steeringPaths) => {
    const item = {
      key: 'idea/empty-titles/bug',
      type: 'bug',
      title: 'Refuse empty note titles',
      body: '',
      fields: {
        repo: 'example/notes',
        tell: false,
        designMode: 'agent',
        body: 'Saving a note with an empty title stores it with no title.',
        acceptance: ['A note with an empty title is refused with a message that says why.'],
        waitsFor: [],
        rollout: null,
      },
    };

    const history = buildHistory(buildBugFlow)
      .done('build', 'build/1', 'built', {
        pullRequest: { repo: 'example/notes', number: 12 },
        head: 'aaa1111',
        evidence: [],
        openItems: [],
        unusual: null,
        friction: [],
      })
      .done('review', 'review/1', 'passed', { head: 'aaa1111' })
      .done('changedPaths', 'changed-paths/example/notes/12/aaa1111', 'listed', {
        head: 'aaa1111',
        paths,
        truncated,
      });

    const evaluation = await evaluate({ flow: buildBugFlow, item, history });

    expect({
      intents: evaluation.intents,
      verdict: evaluation.verdict,
      awaits: evaluation.awaits,
    }).toStrictEqual({
      intents: [
        {
          kind: 'report',
          key: 'go-ahead/example/notes/12/aaa1111',
          report: 'goAheadNeeded',
          value: {
            pullRequest: { repo: 'example/notes', number: 12 },
            head: 'aaa1111',
            paths: steeringPaths,
            reply: 'goAhead',
          },
        },
      ],
      verdict: { kind: 'waiting' },
      awaits: ['goAhead'],
    });
  },
);

test('it goes on to the merge after the owner gives the go-ahead', async () => {
  const item = {
    key: 'idea/empty-titles/bug',
    type: 'bug',
    title: 'Refuse empty note titles',
    body: '',
    fields: {
      repo: 'example/notes',
      tell: false,
      designMode: 'agent',
      body: 'Saving a note with an empty title stores it with no title.',
      acceptance: ['A note with an empty title is refused with a message that says why.'],
      waitsFor: [],
      rollout: null,
    },
  };

  const sent = await loadHistoryWithSenders(buildBugFlow, item, [
    {
      name: 'goAhead',
      value: {
        pullRequest: { repo: 'example/notes', number: 12 },
        head: 'aaa1111',
        decision: 'merge',
        findings: [],
      },
      by: 'owner',
    },
  ]);

  const history = sent
    .done('build', 'build/1', 'built', {
      pullRequest: { repo: 'example/notes', number: 12 },
      head: 'aaa1111',
      evidence: [],
      openItems: [],
      unusual: null,
      friction: [],
    })
    .done('review', 'review/1', 'passed', { head: 'aaa1111' })
    .done('changedPaths', 'changed-paths/example/notes/12/aaa1111', 'listed', {
      head: 'aaa1111',
      paths: ['README.md'],
      truncated: false,
    });

  const evaluation = await evaluate({ flow: buildBugFlow, item, history });

  expect(evaluation.intents).toStrictEqual([
    {
      kind: 'start',
      key: 'merge/aaa1111/1',
      step: 'merge',
      recipe: 'merge-squash-v1',
      state: 'wanted',
      input: {
        pullRequest: { repo: 'example/notes', number: 12 },
        heads: ['aaa1111', 'aaa1111', 'aaa1111'],
        checks: ['noslop'],
      },
      continues: null,
      fields: {},
    },
    {
      kind: 'report',
      key: 'go-ahead/example/notes/12/aaa1111',
      report: 'goAheadNeeded',
      value: {
        pullRequest: { repo: 'example/notes', number: 12 },
        head: 'aaa1111',
        paths: ['README.md'],
        reply: 'goAhead',
      },
    },
  ]);
});

test.each([
  ['from a caller that is neither the owner nor his lead agent', 'builder', 12, 'aaa1111'],
  ['for another pull request', 'owner', 13, 'aaa1111'],
  ['for another head', 'lead-agent', 12, 'c3d4e5f'],
])('it skips a go-ahead %s', async (_case, by, number, head) => {
  const item = {
    key: 'idea/empty-titles/bug',
    type: 'bug',
    title: 'Refuse empty note titles',
    body: '',
    fields: {
      repo: 'example/notes',
      tell: false,
      designMode: 'agent',
      body: 'Saving a note with an empty title stores it with no title.',
      acceptance: ['A note with an empty title is refused with a message that says why.'],
      waitsFor: [],
      rollout: null,
    },
  };

  const sent = await loadHistoryWithSenders(buildBugFlow, item, [
    {
      name: 'goAhead',
      value: {
        pullRequest: { repo: 'example/notes', number },
        head,
        decision: 'merge',
        findings: [],
      },
      by,
    },
  ]);

  const history = sent
    .done('build', 'build/1', 'built', {
      pullRequest: { repo: 'example/notes', number: 12 },
      head: 'aaa1111',
      evidence: [],
      openItems: [],
      unusual: null,
      friction: [],
    })
    .done('review', 'review/1', 'passed', { head: 'aaa1111' })
    .done('changedPaths', 'changed-paths/example/notes/12/aaa1111', 'listed', {
      head: 'aaa1111',
      paths: ['AGENTS.md'],
      truncated: false,
    });

  const evaluation = await evaluate({ flow: buildBugFlow, item, history });

  expect({ verdict: evaluation.verdict, awaits: evaluation.awaits }).toStrictEqual({
    verdict: { kind: 'waiting' },
    awaits: ['goAhead'],
  });
});

test("it sends the build back with the owner's findings when the go-ahead asks for changes", async () => {
  const item = {
    key: 'idea/empty-titles/bug',
    type: 'bug',
    title: 'Refuse empty note titles',
    body: '',
    fields: {
      repo: 'example/notes',
      tell: false,
      designMode: 'agent',
      body: 'Saving a note with an empty title stores it with no title.',
      acceptance: ['A note with an empty title is refused with a message that says why.'],
      waitsFor: [],
      rollout: null,
    },
  };

  const sent = await loadHistoryWithSenders(buildBugFlow, item, [
    {
      name: 'goAhead',
      value: {
        pullRequest: { repo: 'example/notes', number: 12 },
        head: 'aaa1111',
        decision: 'changes',
        findings: ['Keep the readme to the save rule.'],
      },
      by: 'lead-agent',
    },
  ]);

  const history = sent
    .done('build', 'build/1', 'built', {
      pullRequest: { repo: 'example/notes', number: 12 },
      head: 'aaa1111',
      evidence: [],
      openItems: [],
      unusual: null,
      friction: [],
    })
    .done('review', 'review/1', 'passed', { head: 'aaa1111' })
    .done('changedPaths', 'changed-paths/example/notes/12/aaa1111', 'listed', {
      head: 'aaa1111',
      paths: ['README.md'],
      truncated: false,
    });

  const evaluation = await evaluate({ flow: buildBugFlow, item, history });

  expect(evaluation.intents).toContainEqual({
    kind: 'start',
    key: 'build/2',
    step: 'build',
    recipe: 'build-bug-v2',
    state: 'wanted',
    input: {
      repo: 'example/notes',
      title: 'Refuse empty note titles',
      body: 'Saving a note with an empty title stores it with no title.',
      acceptance: ['A note with an empty title is refused with a message that says why.'],
      design: null,
      findings: ['Keep the readme to the save rule.'],
      notes: [],
    },
    continues: 'build/1',
    fields: {},
  });
});

test('it ends the item when the go-ahead says stop', async () => {
  const item = {
    key: 'idea/empty-titles/bug',
    type: 'bug',
    title: 'Refuse empty note titles',
    body: '',
    fields: {
      repo: 'example/notes',
      tell: false,
      designMode: 'agent',
      body: 'Saving a note with an empty title stores it with no title.',
      acceptance: ['A note with an empty title is refused with a message that says why.'],
      waitsFor: [],
      rollout: null,
    },
  };

  const sent = await loadHistoryWithSenders(buildBugFlow, item, [
    {
      name: 'goAhead',
      value: {
        pullRequest: { repo: 'example/notes', number: 12 },
        head: 'aaa1111',
        decision: 'stop',
        findings: [],
      },
      by: 'owner',
    },
  ]);

  const history = sent
    .done('build', 'build/1', 'built', {
      pullRequest: { repo: 'example/notes', number: 12 },
      head: 'aaa1111',
      evidence: [],
      openItems: [],
      unusual: null,
      friction: [],
    })
    .done('review', 'review/1', 'passed', { head: 'aaa1111' })
    .done('changedPaths', 'changed-paths/example/notes/12/aaa1111', 'listed', {
      head: 'aaa1111',
      paths: ['README.md'],
      truncated: false,
    });

  const evaluation = await evaluate({ flow: buildBugFlow, item, history });

  expect(evaluation.verdict).toStrictEqual({ kind: 'end', reason: 'stopped' });
});

test("it sends the build back with the review's findings, continuing the build's session", async () => {
  const item = {
    key: 'idea/empty-titles/bug',
    type: 'bug',
    title: 'Refuse empty note titles',
    body: '',
    fields: {
      repo: 'example/notes',
      tell: false,
      designMode: 'agent',
      body: 'Saving a note with an empty title stores it with no title.',
      acceptance: ['A note with an empty title is refused with a message that says why.'],
      waitsFor: [],
      rollout: null,
    },
  };

  const history = buildHistory(buildBugFlow)
    .done('build', 'build/1', 'built', {
      pullRequest: { repo: 'example/notes', number: 12 },
      head: 'aaa1111',
      evidence: [],
      openItems: [],
      unusual: null,
      friction: [],
    })
    .done('review', 'review/1', 'changes-requested', {
      head: 'aaa1111',
      findings: ['Name the limit on the title length.'],
    })
    .done('changedPaths', 'changed-paths/example/notes/12/aaa1111', 'listed', {
      head: 'aaa1111',
      paths: ['src/save-note.ts'],
      truncated: false,
    });

  const evaluation = await evaluate({ flow: buildBugFlow, item, history });

  expect(evaluation.intents).toStrictEqual([
    {
      kind: 'start',
      key: 'build/2',
      step: 'build',
      recipe: 'build-bug-v2',
      state: 'wanted',
      input: {
        repo: 'example/notes',
        title: 'Refuse empty note titles',
        body: 'Saving a note with an empty title stores it with no title.',
        acceptance: ['A note with an empty title is refused with a message that says why.'],
        design: null,
        findings: ['Name the limit on the title length.'],
        notes: [],
      },
      continues: 'build/1',
      fields: {},
    },
  ]);
});

test('it runs a fixes review of the new head after review findings sent the build back', async () => {
  const item = {
    key: 'idea/empty-titles/bug',
    type: 'bug',
    title: 'Refuse empty note titles',
    body: '',
    fields: {
      repo: 'example/notes',
      tell: false,
      designMode: 'agent',
      body: 'Saving a note with an empty title stores it with no title.',
      acceptance: ['A note with an empty title is refused with a message that says why.'],
      waitsFor: [],
      rollout: null,
    },
  };

  const history = buildHistory(buildBugFlow)
    .done('build', 'build/1', 'built', {
      pullRequest: { repo: 'example/notes', number: 12 },
      head: 'aaa1111',
      evidence: [],
      openItems: [],
      unusual: null,
      friction: [],
    })
    .done('review', 'review/1', 'changes-requested', {
      head: 'aaa1111',
      findings: ['Name the limit on the title length.'],
    })
    .done('changedPaths', 'changed-paths/example/notes/12/aaa1111', 'listed', {
      head: 'aaa1111',
      paths: ['src/save-note.ts'],
      truncated: false,
    })
    .done('build', 'build/2', 'built', {
      pullRequest: { repo: 'example/notes', number: 12 },
      head: 'c3d4e5f',
      evidence: [],
      openItems: [],
      unusual: null,
      friction: [],
    });

  const evaluation = await evaluate({ flow: buildBugFlow, item, history });

  expect(evaluation.intents).toStrictEqual([
    {
      kind: 'start',
      key: 'review/2',
      step: 'review',
      recipe: 'review-noslop-v1',
      state: 'wanted',
      input: {
        pullRequest: { repo: 'example/notes', number: 12 },
        head: 'c3d4e5f',
        earlierHead: 'aaa1111',
        fixes: true,
      },
      continues: null,
      fields: {},
    },
    {
      kind: 'start',
      key: 'changed-paths/example/notes/12/c3d4e5f',
      step: 'changed-paths',
      recipe: 'changed-paths-v1',
      state: 'wanted',
      input: { pullRequest: { repo: 'example/notes', number: 12 }, head: 'c3d4e5f' },
      continues: null,
      fields: {},
    },
  ]);
});

test('it holds the item on the fourth send-back from review', async () => {
  const item = {
    key: 'idea/empty-titles/bug',
    type: 'bug',
    title: 'Refuse empty note titles',
    body: '',
    fields: {
      repo: 'example/notes',
      tell: false,
      designMode: 'agent',
      body: 'Saving a note with an empty title stores it with no title.',
      acceptance: ['A note with an empty title is refused with a message that says why.'],
      waitsFor: [],
      rollout: null,
    },
  };

  const history = [1, 2, 3, 4].reduce(
    (built, round) =>
      built
        .done('build', `build/${round}`, 'built', {
          pullRequest: { repo: 'example/notes', number: 12 },
          head: `head-${round}`,
          evidence: [],
          openItems: [],
          unusual: null,
          friction: [],
        })
        .done('review', `review/${round}`, 'changes-requested', {
          head: `head-${round}`,
          findings: ['Name the limit on the title length.'],
        })
        .done('changedPaths', `changed-paths/example/notes/12/head-${round}`, 'listed', {
          head: `head-${round}`,
          paths: ['src/save-note.ts'],
          truncated: false,
        }),
    buildHistory(buildBugFlow),
  );

  const evaluation = await evaluate({ flow: buildBugFlow, item, history });

  expect(evaluation.verdict).toStrictEqual({ kind: 'hold', reason: 'rounds used up', key: null });
});

test('it reports that a design is wanted and waits for it when the design mode is attended', async () => {
  const item = {
    key: 'idea/empty-titles/bug',
    type: 'bug',
    title: 'Refuse empty note titles',
    body: '',
    fields: {
      repo: 'example/notes',
      tell: false,
      designMode: 'attended',
      body: 'Saving a note with an empty title stores it with no title.',
      acceptance: [],
      waitsFor: [],
      rollout: null,
    },
  };

  const evaluation = await evaluate({
    flow: buildBugFlow,
    item,
    history: buildHistory(buildBugFlow),
  });

  expect({ intents: evaluation.intents, awaits: evaluation.awaits }).toStrictEqual({
    intents: [
      {
        kind: 'report',
        key: 'design-wanted',
        report: 'designWanted',
        value: {
          title: 'Refuse empty note titles',
          repo: 'example/notes',
          body: 'Saving a note with an empty title stores it with no title.',
          acceptance: [],
          reply: 'designed',
        },
      },
    ],
    awaits: ['designed'],
  });
});

test('it builds from the attended design once the design arrives', async () => {
  const item = {
    key: 'idea/empty-titles/bug',
    type: 'bug',
    title: 'Refuse empty note titles',
    body: '',
    fields: {
      repo: 'example/notes',
      tell: false,
      designMode: 'attended',
      body: 'Saving a note with an empty title stores it with no title.',
      acceptance: [],
      waitsFor: [],
      rollout: null,
    },
  };

  const history = await loadHistoryWithSenders(buildBugFlow, item, [
    {
      name: 'designed',
      value: {
        location: 'docs/design/titles.md',
        acceptance: ['A note with an empty title is refused with a message that says why.'],
      },
      by: 'owner',
    },
  ]);

  const evaluation = await evaluate({ flow: buildBugFlow, item, history });

  expect(evaluation.intents).toContainEqual({
    kind: 'start',
    key: 'build/1',
    step: 'build',
    recipe: 'build-bug-v2',
    state: 'wanted',
    input: {
      repo: 'example/notes',
      title: 'Refuse empty note titles',
      body: 'Saving a note with an empty title stores it with no title.',
      acceptance: ['A note with an empty title is refused with a message that says why.'],
      design: 'docs/design/titles.md',
      findings: [],
      notes: [],
    },
    continues: null,
    fields: {},
  });
});

test('it skips a design from a caller that is neither the owner nor his lead agent', async () => {
  const item = {
    key: 'idea/empty-titles/bug',
    type: 'bug',
    title: 'Refuse empty note titles',
    body: '',
    fields: {
      repo: 'example/notes',
      tell: false,
      designMode: 'attended',
      body: 'Saving a note with an empty title stores it with no title.',
      acceptance: [],
      waitsFor: [],
      rollout: null,
    },
  };

  const history = await loadHistoryWithSenders(buildBugFlow, item, [
    {
      name: 'designed',
      value: {
        location: 'docs/design/titles.md',
        acceptance: ['A note with an empty title is kept as it is.'],
      },
      by: 'builder',
    },
  ]);

  const evaluation = await evaluate({ flow: buildBugFlow, item, history });

  expect({
    starts: evaluation.intents.filter((intent) => intent.kind === 'start'),
    verdict: evaluation.verdict,
    awaits: evaluation.awaits,
  }).toStrictEqual({ starts: [], verdict: { kind: 'waiting' }, awaits: ['designed'] });
});

test('it files each item the bug waits for and builds nothing until it ends', async () => {
  const item = {
    key: 'idea/empty-titles/bug',
    type: 'bug',
    title: 'Refuse empty note titles',
    body: '',
    fields: {
      repo: 'example/notes',
      tell: false,
      designMode: 'agent',
      body: 'Saving a note with an empty title stores it with no title.',
      acceptance: [],
      waitsFor: [
        {
          type: 'bug',
          key: 'idea/store-upgrade/bug',
          filing: { title: 'Upgrade the store', fields: { repo: 'example/notes' } },
        },
      ],
      rollout: null,
    },
  };

  const evaluation = await evaluate({
    flow: buildBugFlow,
    item,
    history: buildHistory(buildBugFlow),
  });

  expect(evaluation.intents).toStrictEqual([
    {
      kind: 'file',
      key: 'idea/store-upgrade/bug',
      filing: {
        key: 'idea/store-upgrade/bug',
        type: 'bug',
        title: 'Upgrade the store',
        fields: { repo: 'example/notes' },
      },
    },
  ]);
});

test("it files each of the builder's open items as an idea in the repo its fix belongs in", async () => {
  const item = {
    key: 'idea/empty-titles/bug',
    type: 'bug',
    title: 'Refuse empty note titles',
    body: '',
    fields: {
      repo: 'example/notes',
      tell: false,
      designMode: 'agent',
      body: 'Saving a note with an empty title stores it with no title.',
      acceptance: [],
      waitsFor: [],
      rollout: null,
    },
  };

  const history = buildHistory(buildBugFlow).done('build', 'build/1', 'built', {
    pullRequest: { repo: 'example/notes', number: 12 },
    head: 'aaa1111',
    evidence: [],
    openItems: [
      { title: 'Trim titles on import', body: 'The importer keeps trailing spaces.', repo: null },
      { title: 'Show the title rule', body: 'The editor hides the rule.', repo: 'example/web' },
    ],
    unusual: null,
    friction: [],
  });

  const evaluation = await evaluate({ flow: buildBugFlow, item, history });

  expect(evaluation.intents.filter((intent) => intent.kind === 'file')).toStrictEqual([
    {
      kind: 'file',
      key: 'idea/empty-titles/bug/build/1/open-item-1',
      filing: {
        key: 'idea/empty-titles/bug/build/1/open-item-1',
        type: 'idea',
        title: 'Trim titles on import',
        body: 'The importer keeps trailing spaces.',
        fields: { repo: 'example/notes' },
      },
    },
    {
      kind: 'file',
      key: 'idea/empty-titles/bug/build/1/open-item-2',
      filing: {
        key: 'idea/empty-titles/bug/build/1/open-item-2',
        type: 'idea',
        title: 'Show the title rule',
        body: 'The editor hides the rule.',
        fields: { repo: 'example/web' },
      },
    },
  ]);
});

test.each([
  [
    'a conflict',
    { cause: 'conflict', failed: [] },
    'The pull request conflicts with its base branch. Rebase, fix the conflict, then push once.',
  ],
  [
    'red checks',
    { cause: 'checks-red', failed: ['ci / test', 'noslop'] },
    'These required checks failed at the head: ci / test, noslop. Fix each one, then push once.',
  ],
] as const)(
  'it sends the build back when the merge asks for repair of %s',
  async (_case, repair, finding) => {
    const item = {
      key: 'idea/empty-titles/bug',
      type: 'bug',
      title: 'Refuse empty note titles',
      body: '',
      fields: {
        repo: 'example/notes',
        tell: false,
        designMode: 'agent',
        body: 'Saving a note with an empty title stores it with no title.',
        acceptance: [],
        waitsFor: [],
        rollout: null,
      },
    };

    const history = buildHistory(buildBugFlow)
      .done('build', 'build/1', 'built', {
        pullRequest: { repo: 'example/notes', number: 12 },
        head: 'aaa1111',
        evidence: [],
        openItems: [],
        unusual: null,
        friction: [],
      })
      .done('review', 'review/1', 'passed', { head: 'aaa1111' })
      .done('changedPaths', 'changed-paths/example/notes/12/aaa1111', 'listed', {
        head: 'aaa1111',
        paths: ['src/save-note.ts'],
        truncated: false,
      })
      .done('merge', 'merge/aaa1111/1', 'repair', {
        cause: repair.cause,
        failed: [...repair.failed],
      });

    const evaluation = await evaluate({ flow: buildBugFlow, item, history });

    expect(evaluation.intents).toStrictEqual([
      {
        kind: 'start',
        key: 'build/2',
        step: 'build',
        recipe: 'build-bug-v2',
        state: 'wanted',
        input: {
          repo: 'example/notes',
          title: 'Refuse empty note titles',
          body: 'Saving a note with an empty title stores it with no title.',
          acceptance: [],
          design: null,
          findings: [finding],
          notes: [],
        },
        continues: 'build/1',
        fields: {},
      },
    ]);
  },
);

test('it sends the build back when the head moved before the merge', async () => {
  const item = {
    key: 'idea/empty-titles/bug',
    type: 'bug',
    title: 'Refuse empty note titles',
    body: '',
    fields: {
      repo: 'example/notes',
      tell: false,
      designMode: 'agent',
      body: 'Saving a note with an empty title stores it with no title.',
      acceptance: [],
      waitsFor: [],
      rollout: null,
    },
  };

  const history = buildHistory(buildBugFlow)
    .done('build', 'build/1', 'built', {
      pullRequest: { repo: 'example/notes', number: 12 },
      head: 'aaa1111',
      evidence: [],
      openItems: [],
      unusual: null,
      friction: [],
    })
    .done('review', 'review/1', 'passed', { head: 'aaa1111' })
    .done('changedPaths', 'changed-paths/example/notes/12/aaa1111', 'listed', {
      head: 'aaa1111',
      paths: ['src/save-note.ts'],
      truncated: false,
    })
    .done('merge', 'merge/aaa1111/1', 'stale', { head: 'e5f6a7b' });

  const evaluation = await evaluate({ flow: buildBugFlow, item, history });

  expect(evaluation.intents).toStrictEqual([
    {
      kind: 'start',
      key: 'build/2',
      step: 'build',
      recipe: 'build-bug-v2',
      state: 'wanted',
      input: {
        repo: 'example/notes',
        title: 'Refuse empty note titles',
        body: 'Saving a note with an empty title stores it with no title.',
        acceptance: [],
        design: null,
        findings: [
          "The pull request's head moved to e5f6a7b before the merge. Check the head, then push once for the round.",
        ],
        notes: [],
      },
      continues: 'build/1',
      fields: {},
    },
  ]);
});

test('it holds the item with the name of a merge outcome it cannot act on', async () => {
  const item = {
    key: 'idea/empty-titles/bug',
    type: 'bug',
    title: 'Refuse empty note titles',
    body: '',
    fields: {
      repo: 'example/notes',
      tell: false,
      designMode: 'agent',
      body: 'Saving a note with an empty title stores it with no title.',
      acceptance: [],
      waitsFor: [],
      rollout: null,
    },
  };

  const history = buildHistory(buildBugFlow)
    .done('build', 'build/1', 'built', {
      pullRequest: { repo: 'example/notes', number: 12 },
      head: 'aaa1111',
      evidence: [],
      openItems: [],
      unusual: null,
      friction: [],
    })
    .done('review', 'review/1', 'passed', { head: 'aaa1111' })
    .done('changedPaths', 'changed-paths/example/notes/12/aaa1111', 'listed', {
      head: 'aaa1111',
      paths: ['src/save-note.ts'],
      truncated: false,
    })
    .done('merge', 'merge/aaa1111/1', 'closed', {});

  const evaluation = await evaluate({ flow: buildBugFlow, item, history });

  expect(evaluation.verdict).toStrictEqual({ kind: 'hold', reason: 'merge closed', key: null });
});

test("it holds on the merge's key once each attempt stalls, so a person can retry the merge", async () => {
  const item = {
    key: 'idea/empty-titles/bug',
    type: 'bug',
    title: 'Refuse empty note titles',
    body: '',
    fields: {
      repo: 'example/notes',
      tell: false,
      designMode: 'agent',
      body: 'Saving a note with an empty title stores it with no title.',
      acceptance: [],
      waitsFor: [],
      rollout: null,
    },
  };

  const history = buildHistory(buildBugFlow)
    .done('build', 'build/1', 'built', {
      pullRequest: { repo: 'example/notes', number: 12 },
      head: 'aaa1111',
      evidence: [],
      openItems: [],
      unusual: null,
      friction: [],
    })
    .done('review', 'review/1', 'passed', { head: 'aaa1111' })
    .done('changedPaths', 'changed-paths/example/notes/12/aaa1111', 'listed', {
      head: 'aaa1111',
      paths: ['src/save-note.ts'],
      truncated: false,
    })
    .done('merge', 'merge/aaa1111/1', 'stalled', { pending: ['ci / test'] })
    .done('merge', 'merge/aaa1111/1', 'stalled', { pending: ['ci / test'] });

  const evaluation = await evaluate({ flow: buildBugFlow, item, history });

  expect(evaluation.verdict).toStrictEqual({
    kind: 'hold',
    reason: 'attempts used up',
    key: 'merge/aaa1111/1',
  });
});

test('it holds the item when review requests changes on a head the build did not push', async () => {
  const item = {
    key: 'idea/empty-titles/bug',
    type: 'bug',
    title: 'Refuse empty note titles',
    body: '',
    fields: {
      repo: 'example/notes',
      tell: false,
      designMode: 'agent',
      body: 'Saving a note with an empty title stores it with no title.',
      acceptance: [],
      waitsFor: [],
      rollout: null,
    },
  };

  const history = buildHistory(buildBugFlow)
    .done('build', 'build/1', 'built', {
      pullRequest: { repo: 'example/notes', number: 12 },
      head: 'aaa1111',
      evidence: [],
      openItems: [],
      unusual: null,
      friction: [],
    })
    .done('review', 'review/1', 'changes-requested', {
      head: 'b2c3d4e',
      findings: ['Name the limit on the title length.'],
    })
    .done('changedPaths', 'changed-paths/example/notes/12/aaa1111', 'listed', {
      head: 'aaa1111',
      paths: ['src/save-note.ts'],
      truncated: false,
    });

  const evaluation = await evaluate({ flow: buildBugFlow, item, history });

  expect({ intents: evaluation.intents, verdict: evaluation.verdict }).toStrictEqual({
    intents: [],
    verdict: { kind: 'hold', reason: 'review or changed-paths failed', key: null },
  });
});

test('it holds the item when the build ends blocked', async () => {
  const item = {
    key: 'idea/empty-titles/bug',
    type: 'bug',
    title: 'Refuse empty note titles',
    body: '',
    fields: {
      repo: 'example/notes',
      tell: false,
      designMode: 'agent',
      body: 'Saving a note with an empty title stores it with no title.',
      acceptance: [],
      waitsFor: [],
      rollout: null,
    },
  };

  const history = buildHistory(buildBugFlow).done('build', 'build/1', 'blocked', {
    cause: 'refused-action',
    reason: 'The push to the branch was refused.',
    friction: [],
  });

  const evaluation = await evaluate({ flow: buildBugFlow, item, history });

  expect(evaluation.verdict).toStrictEqual({ kind: 'hold', reason: 'build blocked', key: null });
});

test('it ends a rollout child flagged, before review, when its builder names something unusual', async () => {
  const item = {
    key: 'rollout/store-upgrade/example/notes',
    type: 'bug',
    title: 'Upgrade the store',
    body: '',
    fields: {
      repo: 'example/notes',
      tell: false,
      designMode: 'agent',
      body: 'Move to the new store.',
      acceptance: [],
      waitsFor: [],
      rollout: 'rollout/store-upgrade',
    },
  };

  const history = buildHistory(buildBugFlow).done('build', 'build/1', 'built', {
    pullRequest: { repo: 'example/notes', number: 12 },
    head: 'aaa1111',
    evidence: [],
    openItems: [],
    unusual: 'This repo pins an older store on purpose.',
    friction: [],
  });

  const evaluation = await evaluate({ flow: buildBugFlow, item, history });

  expect({ intents: evaluation.intents, verdict: evaluation.verdict }).toStrictEqual({
    intents: [],
    verdict: {
      kind: 'end',
      reason: 'flagged',
      value: {
        pullRequest: { repo: 'example/notes', number: 12 },
        note: 'This repo pins an older store on purpose.',
      },
    },
  });
});

test("it runs a bug's triage on the atc worker, and files the bug from the agent's outcome", async () => {
  const ctx = setupTest();

  seedAtcGrant({ token: 'boxxy-token', scopes: ['spawn', 'read', 'kill', 'message'] });
  seedRepo({ repo: 'example/notes', defaultBranch: 'main' });

  seedAtcRepo({
    url: 'https://github.com/example/notes.git',
    branches: { main: '3333333333333333333333333333333333333333' },
  });

  const idea = {
    key: 'idea/empty-titles',
    type: 'idea',
    title: 'Refuse empty note titles',
    body: 'Saving a note with an empty title stores it with no title.',
    fields: { repo: 'example/notes', tell: false, designMode: 'agent' },
  };

  const accepted = {
    type: 'bug' as const,
    designMode: 'agent' as const,
    body: 'Saving a note with an empty title stores it with no title.',
    acceptance: ['A note with an empty title is refused with a message that says why.'],
    waitsFor: [],
    friction: [],
  };

  const triaging = await evaluate({ flow: ideaFlow, item: idea, history: buildHistory(ideaFlow) });

  const request = await readAtcStartRequest({
    attemptId: 'att-triage-1',
    recipe: triageV2,
    intents: triaging.intents,
    key: 'triage/1',
    item: { key: idea.key, title: idea.title, repo: 'example/notes' },
  });

  const started = await ctx.worker.start(request);

  endAtcTurn('att-triage-1', {
    kind: 'result',
    result: 'Accepted as a bug.',
    output: { result: { outcome: 'accepted', value: accepted } },
    usage: buildMockTurnUsage(),
  });

  const reading = await ctx.worker.read({
    attemptId: 'att-triage-1',
    session: 'stand-in.5e1f00d2.s1#1',
  });

  const history = buildHistory(ideaFlow).done('triage', 'triage/1', 'accepted', accepted);

  const filed = await evaluate({ flow: ideaFlow, item: idea, history });

  expect({ started, spawns: spawnRequests, reading, intents: filed.intents }).toStrictEqual({
    started: expect.objectContaining({ kind: 'started', session: 'stand-in.5e1f00d2.s1#1' }),
    spawns: [
      expect.objectContaining({
        agent: 'boxxy-read',
        target: 'imp',
        workspace: { kind: 'git', url: 'https://github.com/example/notes.git', ref: 'main' },
      }),
    ],
    reading: expect.objectContaining({ kind: 'done', outcome: 'accepted', value: accepted }),
    intents: [expect.objectContaining({ kind: 'file', key: 'idea/empty-titles/bug' })],
  });
});

test("it runs a bug's build on the atc worker, and merges the pull request the agent's outcome names", async () => {
  const ctx = setupTest();

  seedAtcGrant({ token: 'boxxy-token', scopes: ['spawn', 'read', 'kill', 'message'] });
  seedRepo({ repo: 'example/notes', defaultBranch: 'master' });

  seedAtcRepo({
    url: 'https://github.com/example/notes.git',
    branches: { master: '3333333333333333333333333333333333333333' },
  });

  const bug = {
    key: 'idea/empty-titles/bug',
    type: 'bug',
    title: 'Refuse empty note titles',
    body: '',
    fields: {
      repo: 'example/notes',
      tell: false,
      designMode: 'agent',
      body: 'Saving a note with an empty title stores it with no title.',
      acceptance: ['A note with an empty title is refused with a message that says why.'],
      waitsFor: [],
      rollout: null,
    },
  };

  const built = {
    pullRequest: { repo: 'example/notes', number: 12 },
    head: 'aaa1111',
    evidence: [],
    openItems: [],
    unusual: null,
    friction: [],
  };

  const building = await evaluate({
    flow: buildBugFlow,
    item: bug,
    history: buildHistory(buildBugFlow),
  });

  const request = await readAtcStartRequest({
    attemptId: 'att-build-1',
    recipe: buildBugV2,
    intents: building.intents,
    key: 'build/1',
    item: { key: bug.key, title: bug.title, repo: 'example/notes' },
  });

  await ctx.worker.start(request);

  endAtcTurn('att-build-1', {
    kind: 'result',
    result: 'Opened the pull request.',
    output: { result: { outcome: 'built', value: built } },
    usage: buildMockTurnUsage(),
  });

  const reading = await ctx.worker.read({
    attemptId: 'att-build-1',
    session: 'stand-in.5e1f00d2.s1#1',
  });

  const history = buildHistory(buildBugFlow)
    .done('build', 'build/1', 'built', built)
    .done('review', 'review/1', 'passed', { head: 'aaa1111' })
    .done('changedPaths', 'changed-paths/example/notes/12/aaa1111', 'listed', {
      head: 'aaa1111',
      paths: ['src/save-note.ts'],
      truncated: false,
    })
    .done('merge', 'merge/aaa1111/1', 'merged', { commit: 'f0e1d2c' });

  const merged = await evaluate({ flow: buildBugFlow, item: bug, history });

  expect({ spawns: spawnRequests, reading, verdict: merged.verdict }).toStrictEqual({
    spawns: [
      expect.objectContaining({
        agent: 'boxxy-build',
        target: 'imp',
        workspace: { kind: 'git', url: 'https://github.com/example/notes.git', ref: 'master' },
      }),
    ],
    reading: expect.objectContaining({ kind: 'done', outcome: 'built', value: built }),
    verdict: { kind: 'end', reason: 'merged' },
  });
});

test("it returns a build attempt that atc ends at the account's usage limit, and starts the build again in a fresh session", async () => {
  const ctx = setupTest();

  seedAtcGrant({ token: 'boxxy-token', scopes: ['spawn', 'read', 'kill', 'message'] });
  seedRepo({ repo: 'example/notes', defaultBranch: 'main' });

  seedAtcRepo({
    url: 'https://github.com/example/notes.git',
    branches: { main: '3333333333333333333333333333333333333333' },
  });

  const bug = {
    key: 'idea/empty-titles/bug',
    type: 'bug',
    title: 'Refuse empty note titles',
    body: '',
    fields: {
      repo: 'example/notes',
      tell: false,
      designMode: 'agent',
      body: 'Saving a note with an empty title stores it with no title.',
      acceptance: ['A note with an empty title is refused with a message that says why.'],
      waitsFor: [],
      rollout: null,
    },
  };

  const building = await evaluate({
    flow: buildBugFlow,
    item: bug,
    history: buildHistory(buildBugFlow),
  });

  const first = await readAtcStartRequest({
    attemptId: 'att-build-1',
    recipe: buildBugV2,
    intents: building.intents,
    key: 'build/1',
    item: { key: bug.key, title: bug.title, repo: 'example/notes' },
  });

  await ctx.worker.start(first);

  endAtcTurn('att-build-1', {
    kind: 'failed',
    reason: 'usage_limit',
    detail: "You've hit your usage limit.",
    usage: null,
  });

  const reading = await ctx.worker.read({
    attemptId: 'att-build-1',
    session: 'stand-in.5e1f00d2.s1#1',
  });

  const rebuilding = await evaluate({
    flow: buildBugFlow,
    item: bug,
    history: buildHistory(buildBugFlow),
  });

  const second = await readAtcStartRequest({
    attemptId: 'att-build-2',
    recipe: buildBugV2,
    intents: rebuilding.intents,
    key: 'build/1',
    item: { key: bug.key, title: bug.title, repo: 'example/notes' },
  });

  const restarted = await ctx.worker.start(second);

  expect({ reading, restarted }).toStrictEqual({
    reading: { kind: 'usage-limit', usage: { kind: 'unavailable' } },
    restarted: expect.objectContaining({ kind: 'started', session: 'stand-in.5e1f00d2.s2#1' }),
  });
});
