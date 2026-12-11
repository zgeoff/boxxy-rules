import { expect, test } from 'bun:test';
import { pools } from './pools.ts';

test.each([
  ['an urgent item first', { urgent: true }, [0, 1000, 2000]],
  ['an item that is not urgent after', { urgent: false }, [1, 1000, 2000]],
])('it orders %s, then by when the item was filed and the run wanted', (_case, item, sortKey) => {
  const orders = pools.map((pool) =>
    pool.order({ item, step: pool.name, recipe: 'any', filedAt: 1000, wantedAt: 2000 }),
  );

  expect(orders).toStrictEqual(pools.map(() => sortKey));
});

test('it gives each step of the flows a pool of its own name', () => {
  expect(pools.map((pool) => pool.name)).toStrictEqual([
    'triage',
    'design',
    'build',
    'review',
    'changed-paths',
    'merge',
  ]);
});
