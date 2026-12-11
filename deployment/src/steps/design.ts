import { defineStep } from '@boxxy/kit';
import { z } from 'zod';
import { friction } from './friction.ts';
import { openItem } from './open-item.ts';

const lines = z.array(z.string());

const input = z.object({
  repo: z.string(),
  title: z.string(),
  body: z.string(),
  acceptance: lines,
});

// One part of a split feature, filed ready to build. `blocks` and `blockedBy` name the other parts
// by key, and this item as `item`.
const part = z.object({
  key: z.string().regex(/^[a-z0-9][a-z0-9-]*$/u),
  title: z.string(),
  body: z.string(),
  acceptance: lines,
  blocks: lines,
  blockedBy: lines,
});

// `text` is the design, the plan or the answers, as markdown. `location` is where the design was
// committed, when it was. `risks` are the risks the design accepts. `followUps` are suggested
// items, none of which the flow files.
const designed = z.object({
  text: z.string(),
  location: z.string().nullable(),
  acceptance: lines,
  risks: lines,
  parts: z.array(part),
  followUps: z.array(openItem),
  friction,
});

const blocked = z.object({ reason: z.string(), friction });
const abandoned = z.object({ reason: z.string(), friction });

// The design, the plan and the investigation recipes all run this step.
export const design = defineStep({
  name: 'design',
  input,
  outcomes: { designed, blocked, abandoned },
});
