import type { z } from 'zod';
import type { changedFileSchema, pullRequestSchema } from './read-changed-paths.ts';

export type PullRequestReading = z.output<typeof pullRequestSchema>;

export type ChangedFile = z.output<typeof changedFileSchema>;
