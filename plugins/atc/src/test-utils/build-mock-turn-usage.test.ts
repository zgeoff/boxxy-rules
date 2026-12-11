import { expect, test } from 'bun:test';
import { TURN_USAGE_SCHEMA } from '@atcx/contract';
import { buildMockTurnUsage } from './build-mock-turn-usage.ts';

test("it builds a usage that atc's schema parses", () => {
  const usage = buildMockTurnUsage();

  expect(TURN_USAGE_SCHEMA.parse(usage)).toStrictEqual(usage);
});

test('it applies its overrides', () => {
  expect(buildMockTurnUsage({ costUsd: null }).costUsd).toBeNull();
});
