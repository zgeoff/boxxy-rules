import { defineStep } from '@boxxy/kit';
import { z } from 'zod';
import { designMode } from './design-mode.ts';
import { friction } from './friction.ts';
import { openItem } from './open-item.ts';
import { pullRequest } from './pull-request.ts';

const input = z.object({
  repo: z.string(),
  title: z.string(),
  body: z.string(),
  designMode,
  answer: z.string().nullable(),
});

const itemType = z.enum([
  'bug',
  'feature',
  'improvement',
  'chore',
  'refactor',
  'perf',
  'hillclimb',
  'design',
  'investigation',
]);

const filing = z.object({ title: z.string(), fields: z.record(z.string(), z.unknown()) });
const waited = z.object({ type: z.string(), key: z.string(), filing });

const accepted = z.object({
  type: itemType,
  designMode,
  body: z.string(),
  acceptance: z.array(z.string()),
  waitsFor: z.array(waited),
  friction,
});

const duplicate = z.object({ of: z.string(), friction });
const declined = z.object({ reason: z.string(), pullRequest, friction });
const needsOwner = z.object({ question: z.string(), friction });
const split = z.object({ parts: z.array(openItem), friction });

export const triage = defineStep({
  name: 'triage',
  input,
  outcomes: { accepted, duplicate, declined, 'needs-owner': needsOwner, split },
});
