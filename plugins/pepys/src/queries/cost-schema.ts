import { modelUsageSchema } from '@boxxy/model';
import { z } from 'zod';

const costAttemptSchema = z.object({
  attempt: z.string().describe('The attempt, as `boxxy:attempt:<attempt ID>`.'),
  item: z.string().describe('The item the attempt ran for, as `boxxy:item:<item key>`.'),
  itemType: z.string().describe("The item's item type."),
  step: z.string().describe('The step the attempt ran.'),
  key: z.string().describe('The key of the run within the item.'),
  number: z.number().describe("The attempt's number within its run."),
  ended: z
    .string()
    .describe(
      'How the attempt ended: `done`, `failed`, `timed-out` or `cancelled`, or `returned` when it ended through no fault of the work.',
    ),
  outcome: z.string().nullable().describe("The step's outcome, for a `done` attempt; else null."),
  at: z.string().describe('When the attempt ended, as an ISO date and time.'),
  usage: z
    .enum(['reported', 'unavailable'])
    .describe(
      '`unavailable` when the worker could not read what the attempt spent: its cost is unknown, not 0.',
    ),
  costUSD: z
    .number()
    .nullable()
    .describe("The attempt's price in US dollars; null when no price is known."),
  costBasis: z
    .enum(['charged', 'list-price'])
    .nullable()
    .describe(
      '`charged` for what the provider billed, `list-price` for tokens priced from a catalog.',
    ),
  models: z.array(modelUsageSchema).describe('The tokens of each model the attempt called.'),
});

export const costSchema = z.object({
  entity: z.string().describe('The entity the input named.'),
  attempts: z
    .array(costAttemptSchema)
    .describe('Each attempt that ended, in the order they ended.'),
  totals: z.object({
    costUSD: z.number().describe("The sum of the attempts' known prices, in US dollars."),
    attemptsWithoutCost: z
      .number()
      .describe(
        'The attempts whose price is unknown. Above 0, `costUSD` is a lower bound of what the work cost.',
      ),
    models: z
      .array(modelUsageSchema)
      .describe('The tokens of every attempt, summed for each provider and model.'),
  }),
});
