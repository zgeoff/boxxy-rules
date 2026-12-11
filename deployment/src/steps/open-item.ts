import { z } from 'zod';

// Work the agent found and did not do, which the flow files as an `idea`. `repo` names the repo its
// fix belongs in, when that is not the item's own.
export const openItem = z.object({
  title: z.string(),
  body: z.string(),
  repo: z.string().nullable(),
});
