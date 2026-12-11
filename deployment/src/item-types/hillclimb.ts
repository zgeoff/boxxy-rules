import { defineItemType } from '@boxxy/kit';
import { z } from 'zod';
import { buildHillclimbFlow } from '../flows/build-hillclimb-flow.ts';
import { buildInput } from '../flows/build-input.ts';

// `urgent` is read only by the pools, so no flow's input declares it.
export const hillclimb = defineItemType({
  name: 'hillclimb',
  schema: buildInput.extend({ urgent: z.boolean().default(false) }),
  flow: buildHillclimbFlow,
});
