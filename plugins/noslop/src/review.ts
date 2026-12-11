import { merge } from '@boxxy/github';
import { defineStep } from '@boxxy/kit';
import { z } from 'zod';

const input = z.object({
  pullRequest: merge.input.shape.pullRequest,
  head: z.string(),
  earlierHead: z.string().nullable(),
  fixes: z.boolean(),
});

const passed = z.object({ head: z.string() });
const changesRequested = z.object({ head: z.string(), findings: z.array(z.string()) });
const failed = z.object({ reason: z.string() });

export const review = defineStep({
  name: 'review',
  input,
  outcomes: { passed, 'changes-requested': changesRequested, failed },
});
