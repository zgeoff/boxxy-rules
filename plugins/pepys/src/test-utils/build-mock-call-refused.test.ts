import { expect, test } from 'bun:test';
import { callRefusedSchema } from '@boxxy/model';
import { buildMockCallRefused } from './build-mock-call-refused.ts';

test("it builds a fact that boxxy's schema parses", () => {
  const fact = buildMockCallRefused();

  expect(callRefusedSchema.parse(fact)).toStrictEqual(fact);
});

test('it applies its overrides', () => {
  expect(buildMockCallRefused({ sequence: 77 }).sequence).toBe(77);
});
