import { defineStep } from '@boxxy/kit';
import { z } from 'zod';
import { evidence } from './evidence.ts';
import { friction } from './friction.ts';
import { openItem } from './open-item.ts';
import { pullRequest } from './pull-request.ts';

const lines = z.array(z.string());

// `design` is the design's text or its location, when a design ran. `findings` are what the last
// review, merge or go-ahead sent back. `notes` are facts about the item, such as why an earlier
// attempt failed.
const input = z.object({
  repo: z.string(),
  title: z.string(),
  body: z.string(),
  acceptance: lines,
  design: z.string().nullable(),
  findings: lines,
  notes: lines,
});

// `head` is the head the build pushed, which review, changed-paths and merge are tied to.
// `unusual` is what a rollout's summary should flag about this repo.
const built = z.object({
  pullRequest,
  head: z.string(),
  evidence: z.array(evidence),
  openItems: z.array(openItem),
  unusual: z.string().nullable(),
  friction,
});

const blocked = z.object({
  cause: z.enum(['refused-action', 'missing-evidence', 'wrong-decision', 'missing-input']),
  reason: z.string(),
  friction,
});

const abandoned = z.object({ reason: z.string(), friction });

export const build = defineStep({ name: 'build', input, outcomes: { built, blocked, abandoned } });
