import { z } from 'zod';

// Whether an agent designs the item, or the owner designs it with an agent outside boxxy.
export const designMode = z.enum(['agent', 'attended']);
