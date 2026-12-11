import { defineItemType } from '@boxxy/kit';
import { z } from 'zod';
import { buildInput } from '../flows/build-input.ts';
import { buildRefactorFlow } from '../flows/build-refactor-flow.ts';

// `urgent` is read only by the pools, so no flow's input declares it.
export const refactor = defineItemType({
  name: 'refactor',
  schema: buildInput.extend({ urgent: z.boolean().default(false) }),
  flow: buildRefactorFlow,
});
