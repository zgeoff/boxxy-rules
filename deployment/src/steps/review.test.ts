import { expect, test } from 'bun:test';
import type { z } from 'zod';
import { review } from './review.ts';

test.each<[string, z.ZodType, unknown]>([
  ['passed', review.outcomes.passed, { head: 'a1b2c3d' }],
  [
    'changes-requested',
    review.outcomes['changes-requested'],
    { head: 'a1b2c3d', findings: ['Name the retry limit.'] },
  ],
  ['failed', review.outcomes.failed, { reason: 'The review covered another head.' }],
])('it parses a sample of %s as it is', (_outcome, schema, sample) => {
  expect(schema.parse(sample)).toStrictEqual(sample);
});

test.each<[string, z.ZodType, unknown]>([
  ['passed with no head', review.outcomes.passed, {}],
  [
    'changes-requested with findings that are not a list',
    review.outcomes['changes-requested'],
    { head: 'a1b2c3d', findings: 'Name the retry limit.' },
  ],
  ['failed with no reason', review.outcomes.failed, {}],
])('it refuses %s', (_case, schema, value) => {
  expect(schema.safeParse(value).success).toBeFalse();
});
