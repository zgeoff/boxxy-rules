import { expect, test } from 'bun:test';
import { defineFlow, end } from '@boxxy/kit';
import { evaluate } from '@boxxy/testing';
import { z } from 'zod';
import { loadHistoryWithItemEnds } from './load-history-with-item-ends.ts';

function setupTest() {
  const flow = defineFlow({
    name: 'relay',
    input: z.object({}),
    steps: {},
    recipes: {},
    async run(item, _steps, tools) {
      const ended = await tools.items.file('note', `${item.key}/note`, {
        title: 'A note',
        fields: {},
      });

      return end('relayed', ended);
    },
  });

  return { flow };
}

test('it gives the flow the end of each filed item with its value', async () => {
  const ctx = setupTest();
  const item = { key: 'relay-1', type: 'relay', title: 'Relay', body: '', fields: {} };

  const history = await loadHistoryWithItemEnds(ctx.flow, item, [
    { key: 'relay-1/note', reason: 'flagged', value: { note: 'An odd repo.' } },
  ]);

  const evaluation = await evaluate({ flow: ctx.flow, item, history });

  expect(evaluation.verdict).toStrictEqual({
    kind: 'end',
    reason: 'relayed',
    value: { reason: 'flagged', value: { note: 'An odd repo.' } },
  });
});
