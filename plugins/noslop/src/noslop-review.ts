import { defineProcess } from '@boxxy/kit';
import { z } from 'zod';
import { review } from './review.ts';

// noslop posts its review on the pull request, so the process writes.
export const noslopReview = defineProcess({
  name: 'noslop-review',
  step: review,
  settings: z.object({}),
  effects: 'write',
});
