import { defineItemType } from '@boxxy/kit';
import { z } from 'zod';
import { buildChoreFlow } from '../flows/build-chore-flow.ts';
import { buildInput } from '../flows/build-input.ts';

// `urgent` is read only by the pools, so no flow's input declares it.
export const chore = defineItemType({
  name: 'chore',
  schema: buildInput.extend({ urgent: z.boolean().default(false) }),
  flow: buildChoreFlow,
});
