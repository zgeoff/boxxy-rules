import { expect, test } from 'bun:test';
import { buildNoslopCommand } from './build-noslop-command.ts';

test.each<[string, boolean, string]>([
  ['the fixes only', true, '--fixes-only'],
  ['the whole pull request', false, '--full'],
])('it reviews %s and posts on GitHub, with no head', (_case, fixes, mode) => {
  const command = buildNoslopCommand({
    pullRequest: { repo: 'acme/kettle', number: 12 },
    head: '2222222222222222222222222222222222222222',
    earlierHead: null,
    fixes,
  });

  expect(command).toStrictEqual([
    'noslop',
    'review',
    '--pr',
    '12',
    '--repo',
    'acme/kettle',
    mode,
    '--report',
    'github',
    '--json',
  ]);
});
