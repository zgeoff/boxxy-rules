import { expect, test } from 'bun:test';
import { createTestImpd } from '../test-utils/create-test-impd.ts';
import { makeImpAuthMiddleware } from './make-imp-auth-middleware.ts';
import type { ImpAuthCall } from './make-imp-auth-middleware.ts';

// Two pinned impds, `imp-host-a` and `imp-host-b`, and one impd the configuration doesn't pin,
// `imp-host-c`. The configuration names one imp: `imp-0001` on `imp-host-a`, as `lead-agent`. The
// clock reads 1_800_000_010 seconds.
async function setupTest() {
  const hostA = await createTestImpd('imp-host-a');
  const hostB = await createTestImpd('imp-host-b');
  const hostC = await createTestImpd('imp-host-c');

  const middleware = makeImpAuthMiddleware(
    {
      audience: 'boxxy.example',
      issuers: [hostA.document, hostB.document],
      imps: [{ issuer: 'imp-host-a', id: 'imp-0001', caller: 'lead-agent' }],
    },
    { now: () => 1_800_000_010_000 },
  );

  return {
    hostA,
    hostB,
    hostC,

    // Sends one call through the middleware, and answers with its answer and the caller the rest
    // of the chain saw, once for each time it ran.
    sendCall: async (call: ImpAuthCall) => {
      const seenCallers: (string | undefined)[] = [];

      const answer = await middleware(call, () => {
        seenCallers.push(call.caller);

        return Promise.resolve({ kind: 'ok', value: null });
      });

      return { answer, seenCallers };
    },
  };
}

test('it names the caller the configuration gives the imp in a valid token', async () => {
  const ctx = await setupTest();

  const token = await ctx.hostA.signToken({
    sub: 'imp-0001',
    aud: 'boxxy.example',
    iat: 1_800_000_000,
    exp: 1_800_000_055,
    imp_name: 'lead',
  });

  const sent = await ctx.sendCall({
    request: new Request('https://boxxy.example/rpc', { headers: { 'imp-identity': token } }),
  });

  expect(sent).toStrictEqual({ answer: { kind: 'ok', value: null }, seenCallers: ['lead-agent'] });
});

test.each([
  {
    problem: 'expired',
    host: 'hostA',
    claims: { aud: 'boxxy.example', iat: 1_799_999_900, exp: 1_799_999_955 },
  },
  {
    problem: 'addressed to another host',
    host: 'hostA',
    claims: { aud: 'kettle.example', iat: 1_800_000_000, exp: 1_800_000_055 },
  },
  {
    problem: 'signed by an impd the configuration does not pin',
    host: 'hostC',
    claims: { aud: 'boxxy.example', iat: 1_800_000_000, exp: 1_800_000_055 },
  },
] as const)('it refuses a call whose token is $problem', async (row) => {
  const ctx = await setupTest();
  const token = await ctx[row.host].signToken({ sub: 'imp-0001', imp_name: 'lead', ...row.claims });

  const sent = await ctx.sendCall({
    request: new Request('https://boxxy.example/rpc', { headers: { 'imp-identity': token } }),
  });

  expect(sent).toStrictEqual({
    answer: { kind: 'refused', reason: 'the imp identity token did not verify' },
    seenCallers: [],
  });
});

test.each([
  { imp: 'another imp that took the listed name', host: 'hostA', sub: 'imp-0002' },
  { imp: 'an imp of the listed id on another impd', host: 'hostB', sub: 'imp-0001' },
] as const)('it passes on a call from $imp unnamed', async (row) => {
  const ctx = await setupTest();

  const token = await ctx[row.host].signToken({
    sub: row.sub,
    aud: 'boxxy.example',
    iat: 1_800_000_000,
    exp: 1_800_000_055,
    imp_name: 'lead',
  });

  const sent = await ctx.sendCall({
    request: new Request('https://boxxy.example/rpc', { headers: { 'imp-identity': token } }),
  });

  expect(sent).toStrictEqual({ answer: { kind: 'ok', value: null }, seenCallers: [undefined] });
});

test('it passes on a call with no imp identity header unnamed', async () => {
  const ctx = await setupTest();

  const sent = await ctx.sendCall({
    request: new Request('https://boxxy.example/rpc', {
      headers: { authorization: 'Bearer kettle-token' },
    }),
  });

  expect(sent).toStrictEqual({ answer: { kind: 'ok', value: null }, seenCallers: [undefined] });
});

test('it keeps a caller that is already set', async () => {
  const ctx = await setupTest();

  const token = await ctx.hostA.signToken({
    sub: 'imp-0001',
    aud: 'boxxy.example',
    iat: 1_800_000_000,
    exp: 1_800_000_055,
    imp_name: 'lead',
  });

  const sent = await ctx.sendCall({
    caller: 'owner',
    request: new Request('https://boxxy.example/rpc', { headers: { 'imp-identity': token } }),
  });

  expect(sent).toStrictEqual({ answer: { kind: 'ok', value: null }, seenCallers: ['owner'] });
});

test('it throws at start on a configuration that maps an imp to the owner', async () => {
  const impd = await createTestImpd('imp-host-a');

  expect(() =>
    makeImpAuthMiddleware(
      {
        audience: 'boxxy.example',
        issuers: [impd.document],
        imps: [{ issuer: 'imp-host-a', id: 'imp-0001', caller: 'owner' }],
      },
      { now: () => 1_800_000_010_000 },
    ),
  ).toThrow(/an imp never names the owner/u);
});

test('it throws at start on a configuration that pins no trust document', () => {
  expect(() =>
    makeImpAuthMiddleware(
      { audience: 'boxxy.example', issuers: [], imps: [] },
      { now: () => 1_800_000_010_000 },
    ),
  ).toThrow(/no identity key document is configured/u);
});
