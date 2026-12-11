import { expect, test } from 'bun:test';
import { attemptSettledSchema } from '@boxxy/model';
import { buildMockAttemptSettled } from './build-mock-attempt-settled.ts';

test("it builds a fact that boxxy's schema parses", () => {
  const fact = buildMockAttemptSettled();

  expect(attemptSettledSchema.parse(fact)).toStrictEqual(fact);
});

test('it applies its overrides', () => {
  expect(buildMockAttemptSettled({ sequence: 77 }).sequence).toBe(77);
});
