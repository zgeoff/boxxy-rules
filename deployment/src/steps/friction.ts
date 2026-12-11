import { z } from 'zod';

export const friction = z.array(z.object({ target: z.string(), change: z.string() }));
