import { expect, test } from 'bun:test';
import type { z } from 'zod';
import { changedPathsStep } from './changed-paths-step.ts';

test.each<[string, z.ZodType, unknown]>([
  [
    'listed',
    changedPathsStep.outcomes.listed,
    { head: 'a1b2c3d', paths: ['src/save-note.ts', 'README.md'], truncated: false },
  ],
  [
    'failed',
    changedPathsStep.outcomes.failed,
    { reason: 'The pull request head is no longer a1b2c3d.' },
  ],
])('it parses a sample of %s as it is', (_outcome, schema, sample) => {
  expect(schema.parse(sample)).toStrictEqual(sample);
});

test.each<[string, z.ZodType, unknown, readonly (string | number)[]]>([
  [
    'listed with no word on whether the list was cut short',
    changedPathsStep.outcomes.listed,
    { head: 'a1b2c3d', paths: ['README.md'] },
    ['truncated'],
  ],
  ['failed with no reason', changedPathsStep.outcomes.failed, {}, ['reason']],
])('it refuses %s', (_case, schema, value, path) => {
  expect(schema.safeParse(value).error?.issues).toPartiallyContain({ path });
});
