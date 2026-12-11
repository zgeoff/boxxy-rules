import { defineRecipe, proc as toProcessWorker } from '@boxxy/kit';
import { noslopReview, review } from '@zgeoff/boxxy-noslop';

export const reviewNoslopV1 = defineRecipe(review, {
  name: 'review-noslop-v1',
  worker: toProcessWorker(noslopReview),
  settings: {},
  attempts: 2,
  again: ['failed'],
  timeoutMinutes: 45,
});
