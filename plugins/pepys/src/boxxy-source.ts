import { defineSource } from '@pepys/kit';
import { boxxyFamilies } from './boxxy-families.ts';
import { boxxyRoute, boxxyTokenHeader } from './constants.ts';
import { readBoxxyFacts } from './read-boxxy-facts.ts';

// The outbox sends at most 100 facts in a batch, the path's default fact limit. The body limit is
// above the default 1 MiB, because a report's or a message's value is whole in its fact.
export const boxxySource = defineSource({
  name: 'boxxy',
  families: [boxxyFamilies.attempt, boxxyFamilies.item, boxxyFamilies.version],
  live: {
    kind: 'receive',
    route: boxxyRoute,
    check: { kind: 'token', header: boxxyTokenHeader, secretEnv: 'PEPYS_BOXXY_TOKEN' },
    bodyByteLimit: 8 * 1024 * 1024,
    read: readBoxxyFacts,
  },
});
