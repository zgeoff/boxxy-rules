import { defineStep } from '@boxxy/kit';
import { z } from 'zod';
import { pullRequest } from './pull-request.ts';

// `earlierHead` is the head the last round's review read. `fixes` is true when the last review
// requested changes, so this one judges the fixes.
const input = z.object({
  pullRequest,
  head: z.string(),
  earlierHead: z.string().nullable(),
  fixes: z.boolean(),
});

// `head` on each outcome is the head the review covered.
const passed = z.object({ head: z.string() });
const changesRequested = z.object({ head: z.string(), findings: z.array(z.string()) });
const failed = z.object({ reason: z.string() });

export const review = defineStep({
  name: 'review',
  input,
  outcomes: { passed, 'changes-requested': changesRequested, failed },
});
