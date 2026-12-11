import { merge, mergeJob } from '@boxxy/github';
import { defineRecipe, fn } from '@boxxy/kit';

export const mergeSquashV1 = defineRecipe(merge, {
  name: 'merge-squash-v1',
  worker: fn(mergeJob),
  settings: { method: 'squash' },
  attempts: 2,
  again: ['stalled'],
  timeoutMinutes: 240,
});
