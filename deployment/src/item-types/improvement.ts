import { defineItemType } from '@boxxy/kit';
import { z } from 'zod';
import { buildImprovementFlow } from '../flows/build-improvement-flow.ts';
import { buildInput } from '../flows/build-input.ts';

// `urgent` is read only by the pools, so no flow's input declares it.
export const improvement = defineItemType({
  name: 'improvement',
  schema: buildInput.extend({ urgent: z.boolean().default(false) }),
  flow: buildImprovementFlow,
});
