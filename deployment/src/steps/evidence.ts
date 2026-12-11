import { z } from 'zod';

// The proof the builder chose for one criterion. `ref` is a test's file and name, a command and its
// output, or a CI check's name.
export const evidence = z.object({
  criterion: z.string(),
  kind: z.enum(['test', 'live-check', 'check']),
  ref: z.string(),
  commit: z.string(),
});
