import { expect, test } from 'bun:test';
import type { z } from 'zod';
import { changedPaths } from './changed-paths.ts';

test.each<[string, z.ZodType, unknown]>([
  [
    'listed',
    changedPaths.outcomes.listed,
    { head: 'a1b2c3d', paths: ['src/save-note.ts', 'README.md'], truncated: false },
  ],
  [
    'failed',
    changedPaths.outcomes.failed,
    { reason: 'The pull request head is no longer a1b2c3d.' },
  ],
])('it parses a sample of %s as it is', (_outcome, schema, sample) => {
  expect(schema.parse(sample)).toStrictEqual(sample);
});

test.each<[string, z.ZodType, unknown, readonly (string | number)[]]>([
  [
    'listed with no word on whether the list was cut short',
    changedPaths.outcomes.listed,
    { head: 'a1b2c3d', paths: ['README.md'] },
    ['truncated'],
  ],
  ['failed with no reason', changedPaths.outcomes.failed, {}, ['reason']],
])('it refuses %s', (_case, schema, value, path) => {
  expect(schema.safeParse(value).error?.issues).toPartiallyContain({ path });
});
