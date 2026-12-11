import { expect, test } from 'bun:test';
import { pickSinkAnswer } from './pick-sink-answer.ts';

test('it answers stored for 200 with a stored status', () => {
  expect(pickSinkAnswer(200, { status: 'stored', stored: 3 })).toStrictEqual({ kind: 'stored' });
});

test.each([
  [200, {}],
  [202, { status: 'ignored' }],
])('it refuses the batch for %i with a body that says nothing was stored', (status, body) => {
  expect(pickSinkAnswer(status, body)).toStrictEqual({
    kind: 'refused-batch',
    status,
    reason: `pepys stored nothing: ${JSON.stringify(body)}`,
  });
});

test.each([400, 413, 415, 422, 500])('it refuses the batch for %i', (status) => {
  expect(pickSinkAnswer(status, { error: 'a fact does not fit' })).toStrictEqual({
    kind: 'refused-batch',
    status,
    reason: `pepys answered ${status}: a fact does not fit`,
  });
});

test.each([503, 502, 504])('it waits for a resend for %i', (status) => {
  expect(pickSinkAnswer(status, null)).toStrictEqual({
    kind: 'retry',
    reason: `pepys answered ${status}: no reason given`,
  });
});

test.each([401, 403, 404, 405])('it refuses the sink for %i', (status) => {
  expect(pickSinkAnswer(status, { error: 'the delivery check failed' })).toStrictEqual({
    kind: 'refused-sink',
    status,
    reason: `pepys answered ${status}: the delivery check failed`,
  });
});
