import { expect, test } from 'bun:test';
import { createTestIdentityIssuer } from '@impz/testing/identity';
import { createFakeClock } from '@zgeoff/testing/clock';
import { makeImpAuthMiddleware } from './make-imp-auth-middleware.ts';
import type { ImpAuthCall } from './make-imp-auth-middleware.ts';

// Two pinned impds, `imp-host-a` and `imp-host-b`, and one impd the configuration doesn't pin,
// `imp-host-c`. The configuration names one imp: `imp-0001` on `imp-host-a`, as `lead-agent`.
async function setupTest() {
  const hostA = await createTestIdentityIssuer({ issuer: 'imp-host-a' });
  const hostB = await createTestIdentityIssuer({ issuer: 'imp-host-b' });
  const hostC = await createTestIdentityIssuer({ issuer: 'imp-host-c' });

  const clock = createFakeClock();

  const middleware = makeImpAuthMiddleware(
    {
      audience: 'boxxy.example',
      issuers: [hostA.document, hostB.document],
      imps: [{ issuer: 'imp-host-a', id: 'imp-0001', caller: 'lead-agent' }],
    },
    clock,
  );

  return {
    hostA,
    hostB,
    hostC,
    clock,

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

  ctx.clock.advance(1_800_000_010_000);

  const token = await ctx.hostA.signToken({
    id: 'imp-0001',
    name: 'lead',
    audience: 'boxxy.example',
    iat: 1_800_000_000,
    exp: 1_800_000_055,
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
    claims: { audience: 'boxxy.example', iat: 1_799_999_900, exp: 1_799_999_955 },
  },
  {
    problem: 'addressed to another host',
    host: 'hostA',
    claims: { audience: 'kettle.example', iat: 1_800_000_000, exp: 1_800_000_055 },
  },
  {
    problem: 'signed by an impd the configuration does not pin',
    host: 'hostC',
    claims: { audience: 'boxxy.example', iat: 1_800_000_000, exp: 1_800_000_055 },
  },
] as const)('it refuses a call whose token is $problem', async (row) => {
  const ctx = await setupTest();

  ctx.clock.advance(1_800_000_010_000);

  const token = await ctx[row.host].signToken({ id: 'imp-0001', name: 'lead', ...row.claims });

  const sent = await ctx.sendCall({
    request: new Request('https://boxxy.example/rpc', { headers: { 'imp-identity': token } }),
  });

  expect(sent).toStrictEqual({
    answer: { kind: 'refused', reason: 'the imp identity token did not verify' },
    seenCallers: [],
  });
});

test.each([
  { imp: 'another imp that took the listed name', host: 'hostA', id: 'imp-0002' },
  { imp: 'an imp of the listed id on another impd', host: 'hostB', id: 'imp-0001' },
] as const)('it passes on a call from $imp unnamed', async (row) => {
  const ctx = await setupTest();

  ctx.clock.advance(1_800_000_010_000);

  const token = await ctx[row.host].signToken({
    id: row.id,
    name: 'lead',
    audience: 'boxxy.example',
    iat: 1_800_000_000,
    exp: 1_800_000_055,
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
    id: 'imp-0001',
    name: 'lead',
    audience: 'boxxy.example',
    iat: 1_800_000_000,
    exp: 1_800_000_055,
  });

  const sent = await ctx.sendCall({
    caller: 'owner',
    request: new Request('https://boxxy.example/rpc', { headers: { 'imp-identity': token } }),
  });

  expect(sent).toStrictEqual({ answer: { kind: 'ok', value: null }, seenCallers: ['owner'] });
});

test('it throws at start on a configuration that maps an imp to the owner', async () => {
  const impd = await createTestIdentityIssuer({ issuer: 'imp-host-a' });

  expect(() =>
    makeImpAuthMiddleware(
      {
        audience: 'boxxy.example',
        issuers: [impd.document],
        imps: [{ issuer: 'imp-host-a', id: 'imp-0001', caller: 'owner' }],
      },
      createFakeClock(),
    ),
  ).toThrow(/an imp never names the owner/u);
});

test('it throws at start on a configuration that pins no trust document', () => {
  expect(() =>
    makeImpAuthMiddleware({ audience: 'boxxy.example', issuers: [], imps: [] }, createFakeClock()),
  ).toThrow(/no identity key document is configured/u);
});
