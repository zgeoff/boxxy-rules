import { defineItemType } from '@boxxy/kit';
import { z } from 'zod';
import { ideaFlow } from '../flows/idea-flow.ts';
import { ideaInput } from '../flows/idea-input.ts';

// `urgent` is read only by the pools, so no flow's input declares it.
export const idea = defineItemType({
  name: 'idea',
  schema: ideaInput.extend({ urgent: z.boolean().default(false) }),
  flow: ideaFlow,
});
