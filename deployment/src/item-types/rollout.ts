import { defineItemType } from '@boxxy/kit';
import { z } from 'zod';
import { rolloutFlow } from '../flows/rollout-flow.ts';
import { rolloutInput } from '../flows/rollout-input.ts';

// `urgent` is read only by the pools, so no flow's input declares it.
export const rollout = defineItemType({
  name: 'rollout',
  schema: rolloutInput.extend({ urgent: z.boolean().default(false) }),
  flow: rolloutFlow,
});
