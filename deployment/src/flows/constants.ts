import type { ReporterBinding } from '@boxxy/kit';
import { jsonlFile } from '@boxxy/reporter-jsonl';
import { z } from 'zod';

// Every report and every hold goes to the JSONL reporter's file, where the owner reads it.
export const toJsonl: ReporterBinding = { via: jsonlFile, settings: {} };
const lines = z.array(z.string());

// the report that asks the owner for an attended design, and the message that answers it
export const designWantedReport = z.object({
  title: z.string(),
  repo: z.string(),
  body: z.string(),
  acceptance: lines,
  reply: z.literal('designed'),
});

export const designedMessage = z.object({ location: z.string(), acceptance: lines });
