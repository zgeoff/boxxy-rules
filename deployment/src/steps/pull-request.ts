import { z } from 'zod';

// The shape `@boxxy/github`'s `merge` step takes, which every step, report and message uses.
export const pullRequest = z.object({ repo: z.string(), number: z.number().int() });
