import { expect, test } from 'bun:test';
import { buildChangedPathsResult } from './build-changed-paths-result.ts';

test.each<
  [string, Parameters<typeof buildChangedPathsResult>, ReturnType<typeof buildChangedPathsResult>]
>([
  [
    'both paths of a renamed file, at the head it read',
    [
      '2222222222222222222222222222222222222222',
      {
        id: 9001,
        base: { sha: '1111111111111111111111111111111111111111' },
        head: { sha: '2222222222222222222222222222222222222222' },
        changed_files: 2,
      },
      [
        { filename: 'src/boil.ts' },
        { filename: 'src/kettle/lid.ts', previous_filename: 'src/lid.ts' },
      ],
    ],
    {
      outcome: 'listed',
      value: {
        head: '2222222222222222222222222222222222222222',
        paths: ['src/boil.ts', 'src/lid.ts', 'src/kettle/lid.ts'],
        truncated: false,
      },
      touched: ['github:pull_request:9001'],
    },
  ],
  [
    'a list GitHub cut short as truncated',
    [
      '2222222222222222222222222222222222222222',
      {
        id: 9001,
        base: { sha: '1111111111111111111111111111111111111111' },
        head: { sha: '2222222222222222222222222222222222222222' },
        changed_files: 3001,
      },
      [{ filename: 'src/boil.ts' }],
    ],
    {
      outcome: 'listed',
      value: {
        head: '2222222222222222222222222222222222222222',
        paths: ['src/boil.ts'],
        truncated: true,
      },
      touched: ['github:pull_request:9001'],
    },
  ],
  [
    'a pull request whose head moved as failed',
    [
      '2222222222222222222222222222222222222222',
      {
        id: 9001,
        base: { sha: '1111111111111111111111111111111111111111' },
        head: { sha: '3333333333333333333333333333333333333333' },
        changed_files: 1,
      },
      [{ filename: 'src/boil.ts' }],
    ],
    {
      outcome: 'failed',
      value: {
        reason: `The pull request's head is 3333333333333333333333333333333333333333, not 2222222222222222222222222222222222222222.`,
      },
      touched: ['github:pull_request:9001'],
    },
  ],
])('it gives %s', (_case, args, expected) => {
  expect(buildChangedPathsResult(...args)).toStrictEqual(expected);
});
