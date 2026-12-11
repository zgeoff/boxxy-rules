import { z } from 'zod';

// On every outcome an agent sends: what slowed it down, and the change that would fix it.
export const friction = z.array(z.object({ target: z.string(), change: z.string() }));
