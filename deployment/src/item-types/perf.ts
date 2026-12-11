import { defineItemType } from '@boxxy/kit';
import { z } from 'zod';
import { buildInput } from '../flows/build-input.ts';
import { buildPerfFlow } from '../flows/build-perf-flow.ts';

// `urgent` is read only by the pools, so no flow's input declares it.
export const perf = defineItemType({
  name: 'perf',
  schema: buildInput.extend({ urgent: z.boolean().default(false) }),
  flow: buildPerfFlow,
});
