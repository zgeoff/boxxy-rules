import { z } from 'zod';

export const pullRequest = z.object({ repo: z.string(), number: z.number().int() });
