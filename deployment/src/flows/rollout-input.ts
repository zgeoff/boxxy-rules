import { z } from 'zod';

// the item types whose flow builds a change, which a rollout's children can take; a `feature` would
// design first and split into parts that the rollout never sees
const buildType = z.enum([
  'bug',
  'designed-feature',
  'improvement',
  'chore',
  'refactor',
  'perf',
  'hillclimb',
]);

const lines = z.array(z.string());

export const rolloutInput = z.object({
  repos: z.array(z.string()).min(1),
  childType: buildType,

  // the change each child makes, in its own repo
  change: z.object({ title: z.string(), body: z.string(), acceptance: lines }),
});
