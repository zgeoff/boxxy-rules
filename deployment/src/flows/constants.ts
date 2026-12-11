import type { ReporterBinding } from '@boxxy/kit';
import { jsonlFile } from '@boxxy/reporter-jsonl';

// Every report and every hold goes to the JSONL reporter's file, where the owner reads it.
export const toJsonl: ReporterBinding = { via: jsonlFile, settings: {} };
