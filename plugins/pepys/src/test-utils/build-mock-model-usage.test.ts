import { expect, test } from 'bun:test';
import { modelUsageSchema } from '@boxxy/model';
import { buildMockModelUsage } from './build-mock-model-usage.ts';

test("it builds a model usage that boxxy's schema parses", () => {
  const usage = buildMockModelUsage();

  expect(modelUsageSchema.parse(usage)).toStrictEqual(usage);
});

test('it applies its overrides', () => {
  expect(buildMockModelUsage({ model: 'model-small' }).model).toBe('model-small');
});
