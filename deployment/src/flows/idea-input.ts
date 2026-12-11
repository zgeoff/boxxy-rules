import { z } from 'zod';
import { designMode } from '../steps/design-mode.ts';

export const ideaInput = z.object({
  repo: z.string(),
  tell: z.boolean().default(false),
  designMode: designMode.default('agent'),
});
