import { expect, test } from 'bun:test';
import { impAuthConfigSchema } from './imp-auth-config-schema.ts';

test('it refuses a configuration that maps an imp to the owner', () => {
  expect(() =>
    impAuthConfigSchema.parse({
      audience: 'boxxy.example',
      issuers: [],
      imps: [{ issuer: 'imp-host-a', id: 'imp-0001', caller: 'owner' }],
    }),
  ).toThrow(/an imp never names the owner/u);
});

test('it refuses a configuration that lists an imp by its name', () => {
  expect(() =>
    impAuthConfigSchema.parse({
      audience: 'boxxy.example',
      issuers: [],
      imps: [{ issuer: 'imp-host-a', name: 'lead', caller: 'lead-agent' }],
    }),
  ).toThrow(/Unrecognized key/u);
});
