import { defineItemType } from '@boxxy/kit';
import { z } from 'zod';
import { buildDesignedFeatureFlow } from '../flows/build-designed-feature-flow.ts';
import { buildInput } from '../flows/build-input.ts';

// `urgent` is read only by the pools, so no flow's input declares it.
export const designedFeature = defineItemType({
  name: 'designed-feature',
  schema: buildInput.extend({ urgent: z.boolean().default(false) }),
  flow: buildDesignedFeatureFlow,
});
