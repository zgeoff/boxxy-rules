import { expect, test } from 'bun:test';
import { attemptReturnedSchema } from '@boxxy/model';
import { buildMockAttemptReturned } from './build-mock-attempt-returned.ts';

test("it builds a fact that boxxy's schema parses", () => {
  const fact = buildMockAttemptReturned();

  expect(attemptReturnedSchema.parse(fact)).toStrictEqual(fact);
});

test('it applies its overrides', () => {
  expect(buildMockAttemptReturned({ sequence: 77 }).sequence).toBe(77);
});
