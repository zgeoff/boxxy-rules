import { defineQuery, entityIDSchema } from '@pepys/kit';
import { z } from 'zod';
import { boxxyAttemptConsumer } from '../boxxy-attempt-consumer.ts';
import { buildCost } from './build-cost.ts';
import { costSchema } from './cost-schema.ts';

const itemPrefix = 'boxxy:item:';

// An item's attempts by their item, and any other entity's attempts by what they touched.
export const boxxyCostQuery = defineQuery({
  name: 'boxxy_cost',
  description:
    "Returns what boxxy's agents and workers spent on one item or one outside entity, such as a pull request: each attempt that ended, with its step, outcome, tokens by model and price, and the totals. Use it to answer what an item cost, or what the work on a pull request cost across every item that touched it. An attempt still running is not in the answer, and an attempt whose usage is unavailable has an unknown cost, counted in `attemptsWithoutCost`. A pull request counts only the attempts whose worker reported touching it.",
  input: z.object({
    entity: entityIDSchema.describe(
      "The item as `boxxy:item:<item key>`, or an entity an attempt touched, such as `github:pull_request:<GitHub's own ID>`.",
    ),
  }),
  output: costSchema,
  reads: [boxxyAttemptConsumer],
  handler: async (call) => {
    const attempts = call.db.selectFrom('boxxy_attempt').selectAll().orderBy('sequence');

    const rows = call.input.entity.startsWith(itemPrefix)
      ? await attempts.where('item_id', '=', call.input.entity).execute()
      : await attempts
          .where(
            'id',
            'in',
            call.db
              .selectFrom('boxxy_attempt_touched')
              .where('entity_id', '=', call.input.entity)
              .select('attempt_id'),
          )
          .execute();

    return buildCost(call.input.entity, rows);
  },
});
