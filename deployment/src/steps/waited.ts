import { z } from 'zod';

const filing = z.object({ title: z.string(), fields: z.record(z.string(), z.unknown()) });

export const waited = z.object({ type: z.string(), key: z.string(), filing });
