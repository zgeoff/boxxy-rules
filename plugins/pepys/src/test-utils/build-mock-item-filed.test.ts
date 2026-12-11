import { expect, test } from 'bun:test';
import { itemFiledSchema } from '@boxxy/model';
import { buildMockItemFiled } from './build-mock-item-filed.ts';

test("it builds a fact that boxxy's schema parses", () => {
  const fact = buildMockItemFiled();

  expect(itemFiledSchema.parse(fact)).toStrictEqual(fact);
});

test('it applies its overrides', () => {
  expect(buildMockItemFiled({ sequence: 77 }).sequence).toBe(77);
});
