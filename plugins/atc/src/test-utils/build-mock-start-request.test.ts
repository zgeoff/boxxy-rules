import { expect, test } from 'bun:test';
import { atcSession } from '../atc-session.ts';
import { pluginSettingsSchema } from '../plugin-settings-schema.ts';
import { buildMockStartRequest } from './build-mock-start-request.ts';

test("it builds a request whose settings the worker's schemas parse", () => {
  const request = buildMockStartRequest();

  const parsed: unknown = {
    settings: atcSession.settings.parse(request.settings),
    pluginSettings: pluginSettingsSchema.parse(request.pluginSettings),
  };

  expect(parsed).toStrictEqual({
    settings: request.settings,
    pluginSettings: request.pluginSettings,
  });
});

test('it applies its overrides', () => {
  expect(buildMockStartRequest({ attemptId: 'att-build-3' }).attemptId).toBe('att-build-3');
});
