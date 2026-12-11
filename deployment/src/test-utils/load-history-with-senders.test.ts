import { expect, test } from 'bun:test';
import { defineFlow, end } from '@boxxy/kit';
import { evaluate } from '@boxxy/testing';
import { z } from 'zod';
import { loadHistoryWithSenders } from './load-history-with-senders.ts';

function setupTest() {
  const flow = defineFlow({
    name: 'echo',
    input: z.object({}),
    steps: {},
    recipes: {},
    receives: { note: z.object({ text: z.string() }) },
    async run(_item, _steps, tools) {
      const first = await tools.messages.next('note');
      const second = await tools.messages.next('note');

      return end('read', [first, second]);
    },
  });

  return { flow };
}

test('it gives the flow each message with the sender it names', async () => {
  const ctx = setupTest();
  const item = { key: 'echo-1', type: 'echo', title: 'Echo', body: '', fields: {} };

  const history = await loadHistoryWithSenders(ctx.flow, item, [
    { name: 'note', value: { text: 'first' }, by: 'owner' },
    { name: 'note', value: { text: 'second' }, by: 'lead-agent' },
  ]);

  const evaluation = await evaluate({ flow: ctx.flow, item, history });

  expect(evaluation.verdict).toStrictEqual({
    kind: 'end',
    reason: 'read',
    value: [
      { value: { text: 'first' }, by: 'owner' },
      { value: { text: 'second' }, by: 'lead-agent' },
    ],
  });
});
