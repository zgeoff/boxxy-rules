import { z } from 'zod';

// The repo that holds each skill at `skills/<name>`, such as `acme/skills`, and the commit the atc
// daemon's host keeps it checked out at; null when the deployment sets none.
export const pluginSettingsSchema = z
  .object({
    skills: z.object({
      source: z
        .string()
        .regex(/^(?!\.\.?\/)[\w.-]+\/(?!\.\.?$)[\w.-]+$/u, 'a skills source is an owner/name pair'),
      ref: z.string().regex(/^[0-9a-f]{40}$/u, 'a skills pin is a full commit hash'),
    }),
  })
  .nullable()
  .default(null);
