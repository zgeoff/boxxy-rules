import { z } from 'zod';

export const evidence = z.object({
  criterion: z.string(),
  kind: z.enum(['test', 'live-check', 'check']),
  ref: z.string(),
  commit: z.string(),
});
