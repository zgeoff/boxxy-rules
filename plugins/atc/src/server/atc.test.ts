import { expect, test } from 'bun:test';
import type { Delivery } from '@boxxy/kit/server';
import { HttpResponse, http } from 'msw';
import { network } from '../../../../mocks/network.ts';
import {
  atcGatewayURL,
  seedAtcGrant,
  seedAtcSession,
  sentMessages,
} from '../test-utils/atc-gateway-handlers.ts';
import { atc } from './atc.ts';

function setupTest() {
  const server = atc({ url: atcGatewayURL, token: 'reporter-token' });
  const reporter = server.reporters['atc-message'];

  return {
    deliver: (delivery: Delivery, settings: unknown) => reporter?.deliver(delivery, settings),
  };
}

test('it sends an item.held fact to the named session as one message with the commands that act on it', async () => {
  const ctx = setupTest();

  seedAtcGrant({ token: 'reporter-token', scopes: ['message'] });
  seedAtcSession('lead');

  const answer = await ctx.deliver(
    {
      kind: 'fact',
      fact: {
        sequence: 41,
        type: 'item.held',
        item: 'bug-7',
        at: '2026-12-01T09:00:00.000Z',
        version: 'v-abc',
        try: false,
        reason: 'The build ran out of attempts.',
        key: 'build/1',
      },
    },
    { session: 'lead' },
  );

  expect(answer).toStrictEqual({ kind: 'delivered' });

  expect(sentMessages).toStrictEqual([
    {
      session: 'lead',
      idempotencyKey: 'boxxy-report-41',
      text: [
        'boxxy held the item bug-7: The build ran out of attempts.',
        'Retry it: boxxy run retry --item bug-7 --key build/1',
        'Edit it: boxxy item edit --item bug-7 [--title <string>] [--body <string>] [--fields <json>]',
        'Close it: boxxy item close --item bug-7 --reason <string>',
      ].join('\n'),
    },
  ]);
});

test('it posts one message for a delivery sent twice with the same sequence', async () => {
  const ctx = setupTest();

  const delivery: Delivery = {
    kind: 'report',
    sequence: 12,
    item: 'idea-3',
    itemType: 'idea',
    key: 'question/1',
    report: 'question',
    value: { question: 'Which cache should it use?', reply: 'answer' },
  };

  seedAtcGrant({ token: 'reporter-token', scopes: ['message'] });
  seedAtcSession('lead');

  await ctx.deliver(delivery, { session: 'lead' });

  const answer = await ctx.deliver(delivery, { session: 'lead' });

  expect(answer).toStrictEqual({ kind: 'delivered' });

  expect(sentMessages).toStrictEqual([
    {
      session: 'lead',
      idempotencyKey: 'boxxy-report-12',
      text: [
        'boxxy sent the report question about the idea item idea-3.',
        'question: Which cache should it use?',
        'Answer it: boxxy item send --item idea-3 --message answer --value <json>',
      ].join('\n'),
    },
  ]);
});

test('it refuses a delivery to a session atc does not list', async () => {
  const ctx = setupTest();

  seedAtcGrant({ token: 'reporter-token', scopes: ['message'] });

  const answer = await ctx.deliver(
    {
      kind: 'report',
      sequence: 5,
      item: 'idea-3',
      itemType: 'idea',
      key: 'question/1',
      report: 'question',
      value: { question: 'Which cache should it use?', reply: 'answer' },
    },
    { session: 'gone' },
  );

  expect(answer).toStrictEqual({ kind: 'refused', reason: 'atc answered no_such_session' });
  expect(sentMessages).toStrictEqual([]);
});

test('it refuses a delivery when the grant lacks the message scope', async () => {
  const ctx = setupTest();

  seedAtcGrant({ token: 'reporter-token', scopes: ['read'] });
  seedAtcSession('lead');

  const answer = await ctx.deliver(
    {
      kind: 'report',
      sequence: 5,
      item: 'idea-3',
      itemType: 'idea',
      key: 'question/1',
      report: 'question',
      value: { question: 'Which cache should it use?', reply: 'answer' },
    },
    { session: 'lead' },
  );

  expect(answer).toStrictEqual({ kind: 'refused', reason: 'atc answered insufficient_scope' });
  expect(sentMessages).toStrictEqual([]);
});

test.each<[string, 'retry' | 'refused']>([
  ['daemon_unavailable', 'retry'],
  ['connection_lost', 'retry'],
  ['timeout', 'retry'],
  ['outcome_unknown', 'retry'],
  ['no_such_session', 'refused'],
  ['session_dead', 'refused'],
  ['bad_args', 'refused'],
])('it answers %s with %s', async (code, kind) => {
  const ctx = setupTest();

  network.use(
    http.post(`${atcGatewayURL}/rpc/session/message`, () =>
      HttpResponse.json(
        { json: { defined: true, code, status: 500, message: `${code} happened`, data: {} } },
        { status: 500 },
      ),
    ),
  );

  const answer = await ctx.deliver(
    {
      kind: 'report',
      sequence: 5,
      item: 'idea-3',
      itemType: 'idea',
      key: 'question/1',
      report: 'question',
      value: { question: 'Which cache should it use?', reply: 'answer' },
    },
    { session: 'lead' },
  );

  expect(answer).toStrictEqual({ kind, reason: `atc answered ${code}` });
});

test('it refuses a delivery when the gateway refuses the token', async () => {
  const ctx = setupTest();

  seedAtcSession('lead');

  const answer = await ctx.deliver(
    {
      kind: 'report',
      sequence: 5,
      item: 'idea-3',
      itemType: 'idea',
      key: 'question/1',
      report: 'question',
      value: { question: 'Which cache should it use?', reply: 'answer' },
    },
    { session: 'lead' },
  );

  expect(answer).toStrictEqual({ kind: 'refused', reason: 'atc answered UNAUTHORIZED' });
});

test('it answers retry when a proxy in front of the gateway answers 503', async () => {
  const ctx = setupTest();

  network.use(
    http.post(`${atcGatewayURL}/rpc/session/message`, () =>
      HttpResponse.text('Service Unavailable', { status: 503 }),
    ),
  );

  const answer = await ctx.deliver(
    {
      kind: 'report',
      sequence: 5,
      item: 'idea-3',
      itemType: 'idea',
      key: 'question/1',
      report: 'question',
      value: { question: 'Which cache should it use?', reply: 'answer' },
    },
    { session: 'lead' },
  );

  expect(answer).toStrictEqual({ kind: 'retry', reason: expect.stringMatching(/^atc answered /u) });
});

test('it answers retry when the gateway is unreachable', async () => {
  const ctx = setupTest();

  network.use(http.post(`${atcGatewayURL}/rpc/session/message`, () => HttpResponse.error()));

  const answer = await ctx.deliver(
    {
      kind: 'report',
      sequence: 5,
      item: 'idea-3',
      itemType: 'idea',
      key: 'question/1',
      report: 'question',
      value: { question: 'Which cache should it use?', reply: 'answer' },
    },
    { session: 'lead' },
  );

  expect(answer).toStrictEqual({
    kind: 'retry',
    reason: expect.stringMatching(/^atc's gateway was unreachable: /u),
  });
});
