import { defineRecipe, fn } from '@boxxy/kit';
import { changedPaths, changedPathsStep } from '@zgeoff/boxxy-paths';

export const changedPathsV1 = defineRecipe(changedPathsStep, {
  name: 'changed-paths-v1',
  worker: fn(changedPaths),
  settings: {},
  attempts: 2,
  again: ['failed'],
  timeoutMinutes: 5,
});
