import { expect, test } from 'bun:test';
import { buildMockNoslopCall } from './build-mock-noslop-call.ts';

test('it builds a call whose overrides replace its own fields', () => {
  expect(buildMockNoslopCall({ adapter: 'claude', model: null })).toMatchObject({
    adapter: 'claude',
    model: null,
    status: 'ok',
  });
});
