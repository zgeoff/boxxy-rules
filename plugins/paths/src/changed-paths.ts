import { defineFunction } from '@boxxy/kit';
import { z } from 'zod';
import { changedPathsStep } from './changed-paths-step.ts';

export const changedPaths = defineFunction({
  name: 'changed-paths',
  step: changedPathsStep,
  settings: z.object({}),
  effects: 'read',
});
