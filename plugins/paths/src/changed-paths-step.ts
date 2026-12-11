import { merge } from '@boxxy/github';
import { defineStep } from '@boxxy/kit';
import { z } from 'zod';

const input = z.object({ pullRequest: merge.input.shape.pullRequest, head: z.string() });
const listed = z.object({ head: z.string(), paths: z.array(z.string()), truncated: z.boolean() });
const failed = z.object({ reason: z.string() });

export const changedPathsStep = defineStep({
  name: 'changed-paths',
  input,
  outcomes: { listed, failed },
});
