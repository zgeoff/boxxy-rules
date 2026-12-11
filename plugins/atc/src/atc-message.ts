import { defineReporter } from '@boxxy/kit';
import { z } from 'zod';

export const atcMessage = defineReporter({
  name: 'atc-message',
  settings: z.object({
    // the qualified ID, `<daemon>.<incarnation>.<local-id>`, of the atc session that receives each
    // message
    session: z.string(),
  }),
});
