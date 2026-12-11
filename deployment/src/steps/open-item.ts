import { z } from 'zod';

export const openItem = z.object({
  title: z.string(),
  body: z.string(),
  repo: z.string().nullable(),
});
