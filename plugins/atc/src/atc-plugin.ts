import { definePlugin } from '@boxxy/kit';
import { atcMessage } from './atc-message.ts';
import { atcSession } from './atc-session.ts';
import { pluginSettingsSchema } from './plugin-settings-schema.ts';

export const atcPlugin = definePlugin({
  name: 'boxxy-atc',
  workers: [atcSession],
  reporters: [atcMessage],
  settings: pluginSettingsSchema,
});
