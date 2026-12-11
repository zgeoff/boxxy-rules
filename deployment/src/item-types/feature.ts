import { defineItemType } from '@boxxy/kit';
import { z } from 'zod';
import { buildFeatureFlow } from '../flows/build-feature-flow.ts';
import { buildInput } from '../flows/build-input.ts';

// `urgent` is read only by the pools, so no flow's input declares it.
export const feature = defineItemType({
  name: 'feature',
  schema: buildInput.extend({ urgent: z.boolean().default(false) }),
  flow: buildFeatureFlow,
});
