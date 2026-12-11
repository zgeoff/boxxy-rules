import { definePlugin } from '@pepys/kit';
import { boxxyAttemptConsumer } from './boxxy-attempt-consumer.ts';
import { boxxySource } from './boxxy-source.ts';
import { boxxyCostQuery } from './queries/boxxy-cost-query.ts';

export const pepysPlugin = definePlugin({
  name: 'boxxy',
  sources: [boxxySource],
  consumers: [boxxyAttemptConsumer],
  queries: [boxxyCostQuery],
});
