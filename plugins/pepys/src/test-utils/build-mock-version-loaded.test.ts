import { expect, test } from 'bun:test';
import { versionLoadedSchema } from '@boxxy/model';
import { buildMockVersionLoaded } from './build-mock-version-loaded.ts';

test("it builds a fact that boxxy's schema parses", () => {
  const fact = buildMockVersionLoaded();

  expect(versionLoadedSchema.parse(fact)).toStrictEqual(fact);
});

test('it applies its overrides', () => {
  expect(buildMockVersionLoaded({ sequence: 77 }).sequence).toBe(77);
});
