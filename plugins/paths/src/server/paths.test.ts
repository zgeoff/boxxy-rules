import { expect, test } from 'bun:test';
import { seedPullRequest } from '../test-utils/github-handlers.ts';
import { paths } from './paths.ts';

function setupTest() {
  const server = paths({ token: 'read-only-token' });
  const body = server.functions['changed-paths'];

  return {
    runChangedPaths: (input: unknown) =>
      body?.run(input, {
        settings: {},
        signal: new AbortController().signal,
        attemptId: 'attempt-1',
        try: null,
      }),
  };
}

test("it lists a renamed file's two paths across GitHub's pages, at the head it read", async () => {
  const ctx = setupTest();
  const added = Array.from({ length: 100 }, (_, index) => ({ filename: `docs/note-${index}.md` }));

  seedPullRequest({
    repo: 'acme/kettle',
    number: 12,
    id: 9001,
    head: '2222222222222222222222222222222222222222',
    files: [...added, { filename: 'src/kettle/lid.ts', previous_filename: 'src/lid.ts' }],
  });

  const result = await ctx.runChangedPaths({
    pullRequest: { repo: 'acme/kettle', number: 12 },
    head: '2222222222222222222222222222222222222222',
  });

  expect(result).toStrictEqual({
    outcome: 'listed',
    value: {
      head: '2222222222222222222222222222222222222222',
      paths: [...added.map((file) => file.filename), 'src/lid.ts', 'src/kettle/lid.ts'],
      truncated: false,
    },
    touched: ['github:pull_request:9001'],
  });
});

test('it fails when the pull request moved past the requested head', async () => {
  const ctx = setupTest();

  seedPullRequest({
    repo: 'acme/kettle',
    number: 12,
    id: 9001,
    head: '3333333333333333333333333333333333333333',
    files: [{ filename: 'src/boil.ts' }],
  });

  const result = await ctx.runChangedPaths({
    pullRequest: { repo: 'acme/kettle', number: 12 },
    head: '2222222222222222222222222222222222222222',
  });

  expect(result).toStrictEqual({
    outcome: 'failed',
    value: {
      reason: `The pull request's head is 3333333333333333333333333333333333333333, not 2222222222222222222222222222222222222222.`,
    },
    touched: ['github:pull_request:9001'],
  });
});
