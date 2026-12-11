import { expect, test } from 'bun:test';
import { factSchema } from '@boxxy/model';
import { buildMockFactOfEachType } from './build-mock-fact-of-each-type.ts';

test("it builds one fact of each type that boxxy's schema parses", () => {
  const facts = Object.values(buildMockFactOfEachType());

  expect(facts.map((fact) => factSchema.parse(fact))).toStrictEqual(facts);
});
