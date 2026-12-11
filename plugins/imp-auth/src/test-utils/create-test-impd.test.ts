import { expect, test } from 'bun:test';
import { verifyImpIdentity } from '@impz/client/identity';
import { createTestImpd } from './create-test-impd.ts';

test('it signs a token that impz verifies as the imp in its claims', async () => {
  const impd = await createTestImpd('imp-host-a');

  const token = await impd.signToken({
    sub: 'imp-0001',
    aud: 'boxxy.example',
    iat: 1_800_000_000,
    exp: 1_800_000_055,
    imp_name: 'lead',
  });

  const verified = await verifyImpIdentity(token, {
    issuers: [impd.document],
    audience: 'boxxy.example',
    nowSeconds: 1_800_000_010,
  });

  expect(verified).toStrictEqual({ issuer: 'imp-host-a', id: 'imp-0001', name: 'lead' });
});
