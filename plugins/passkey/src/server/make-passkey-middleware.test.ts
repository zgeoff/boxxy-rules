import { expect, test } from 'bun:test';
import { join } from 'node:path';
import { createPublicDoor, mintServiceSecret } from '@boxxy/auth-oauth';
import { authorizeTestClient } from '@boxxy/auth-oauth/test-utils/authorize-test-client';
import { registerTestCleanup } from '@zgeoff/testing';
import { createTempDir } from '@zgeoff/testing/fs';
import { z } from 'zod';
import { makePasskeyMiddleware } from './make-passkey-middleware.ts';
import type { PasskeyCall } from './make-passkey-middleware.ts';

// A door at https://boxxy.example whose service-token file names one client, `kettle`, with the read
// and write scopes.
async function setupTest() {
  const folder = createTempDir('boxxy-passkey');
  const origin = 'https://boxxy.example';
  const serviceTokensFile = join(folder.path, 'service-tokens.json');
  const service = mintServiceSecret();

  await Bun.write(
    serviceTokensFile,
    JSON.stringify({
      resource: `${origin}/mcp`,
      clients: { kettle: { scopes: ['read', 'write'], secretDigests: [service.digest] } },
    }),
  );

  const door = await createPublicDoor({
    publicURL: origin,
    hostname: '127.0.0.1',
    dbPath: join(folder.path, 'auth.db'),
    trustForwardedFrom: [],
    writeSecurityLine: () => {},
    onSweepError: (error) => {
      throw error;
    },
    readPeer: () => '127.0.0.1',
    serveMCP: () => Promise.resolve(new Response('served')),
    serviceTokens: { file: serviceTokensFile, onReload: () => {} },
  });

  registerTestCleanup(() => door.stop());

  const middleware = makePasskeyMiddleware({ verifyToken: door.verifyToken });

  return {
    signIn: async (scopes: readonly string[]) => {
      const grant = await authorizeTestClient(door.auth, { scopes });

      return grant.accessToken;
    },

    // a service client's sign-in, which takes its secret and no passkey
    signInService: async (scopes: readonly string[]) => {
      const body = new URLSearchParams({
        grant_type: 'client_credentials',
        scope: scopes.join(' '),
      });

      const issued = await door.answerRequest(
        new Request(`${origin}/oauth2/token`, {
          method: 'POST',
          headers: {
            host: 'boxxy.example',
            authorization: `Basic ${btoa(`service:kettle:${service.secret}`)}`,
            'content-type': 'application/x-www-form-urlencoded',
          },
          body,
        }),
      );

      const answer: unknown = await issued.json();

      return z.object({ access_token: z.string() }).parse(answer).access_token;
    },

    // Sends one call through the middleware, and answers with its answer and the caller the rest
    // of the chain saw, once for each time it ran.
    sendCall: async (call: PasskeyCall) => {
      const seenCallers: (string | undefined)[] = [];

      const answer = await middleware(call, () => {
        seenCallers.push(call.caller);

        return Promise.resolve({ kind: 'ok', value: null });
      });

      return { answer, seenCallers };
    },
  };
}

test('it names the owner for a call whose token a passkey sign-in approved', async () => {
  const ctx = await setupTest();
  const token = await ctx.signIn(['read', 'write']);

  const sent = await ctx.sendCall({
    effect: 'write',
    request: new Request('https://boxxy.example/rpc', {
      headers: { authorization: `Bearer ${token}` },
    }),
  });

  expect(sent).toStrictEqual({ answer: { kind: 'ok', value: null }, seenCallers: ['owner'] });
});

test('it refuses a write call whose passkey grant holds only read', async () => {
  const ctx = await setupTest();
  const token = await ctx.signIn(['read']);

  const sent = await ctx.sendCall({
    effect: 'write',
    request: new Request('https://boxxy.example/rpc', {
      headers: { authorization: `Bearer ${token}` },
    }),
  });

  expect(sent).toStrictEqual({
    answer: { kind: 'refused', reason: 'the token holds no write scope' },
    seenCallers: [],
  });
});

test('it passes on a service client call unnamed', async () => {
  const ctx = await setupTest();
  const token = await ctx.signInService(['read']);

  const sent = await ctx.sendCall({
    effect: 'read',
    request: new Request('https://boxxy.example/rpc', {
      headers: { authorization: `Bearer ${token}` },
    }),
  });

  expect(sent).toStrictEqual({ answer: { kind: 'ok', value: null }, seenCallers: [undefined] });
});

test('it gives a service client holding write no owner access on a write call', async () => {
  const ctx = await setupTest();
  const token = await ctx.signInService(['read', 'write']);

  const sent = await ctx.sendCall({
    effect: 'write',
    request: new Request('https://boxxy.example/rpc', {
      headers: { authorization: `Bearer ${token}` },
    }),
  });

  expect(sent).toStrictEqual({ answer: { kind: 'ok', value: null }, seenCallers: [undefined] });
});

test('it passes on a call whose token the door never issued unnamed', async () => {
  const ctx = await setupTest();

  const sent = await ctx.sendCall({
    effect: 'read',
    request: new Request('https://boxxy.example/rpc', {
      headers: { authorization: 'Bearer made-up-token' },
    }),
  });

  expect(sent).toStrictEqual({ answer: { kind: 'ok', value: null }, seenCallers: [undefined] });
});

test('it keeps a caller that is already set', async () => {
  const ctx = await setupTest();
  const token = await ctx.signIn(['read']);

  const sent = await ctx.sendCall({
    effect: 'write',
    caller: 'lead-agent',
    request: new Request('https://boxxy.example/rpc', {
      headers: { authorization: `Bearer ${token}` },
    }),
  });

  expect(sent).toStrictEqual({ answer: { kind: 'ok', value: null }, seenCallers: ['lead-agent'] });
});
