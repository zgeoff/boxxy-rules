import { defineItemType } from '@boxxy/kit';
import { z } from 'zod';
import { buildInput } from '../flows/build-input.ts';
import { designOnlyFlow } from '../flows/design-only-flow.ts';

// Triage files a `investigation` item with the build flow's fields. `urgent` is read only by the pools, so
// no flow's input declares it.
export const investigation = defineItemType({
  name: 'investigation',
  schema: buildInput.extend({ urgent: z.boolean().default(false) }),
  flow: designOnlyFlow,
});
