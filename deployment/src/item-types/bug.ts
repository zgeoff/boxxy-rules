import { defineItemType } from '@boxxy/kit';
import { z } from 'zod';
import { buildBugFlow } from '../flows/build-bug-flow.ts';
import { buildInput } from '../flows/build-input.ts';

// `urgent` is read only by the pools, so no flow's input declares it.
export const bug = defineItemType({
  name: 'bug',
  schema: buildInput.extend({ urgent: z.boolean().default(false) }),
  flow: buildBugFlow,
});
