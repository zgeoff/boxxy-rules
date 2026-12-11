import { definePlugin } from '@boxxy/kit';
import { changedPathsStep } from './changed-paths-step.ts';
import { changedPaths } from './changed-paths.ts';

export const pathsPlugin = definePlugin({
  name: 'boxxy-paths',
  steps: [changedPathsStep],
  functions: [changedPaths],
});
