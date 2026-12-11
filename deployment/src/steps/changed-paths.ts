import { defineStep } from '@boxxy/kit';
import { z } from 'zod';
import { pullRequest } from './pull-request.ts';

const input = z.object({ pullRequest, head: z.string() });
const listed = z.object({ head: z.string(), paths: z.array(z.string()), truncated: z.boolean() });
const failed = z.object({ reason: z.string() });

export const changedPaths = defineStep({
  name: 'changed-paths',
  input,
  outcomes: { listed, failed },
});
