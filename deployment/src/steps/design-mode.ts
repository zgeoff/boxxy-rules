import { z } from 'zod';

export const designMode = z.enum(['agent', 'attended']);
