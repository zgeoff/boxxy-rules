import { definePlugin } from '@boxxy/kit';
import { atcMessage } from './atc-message.ts';

export const atcPlugin = definePlugin({
  name: 'boxxy-atc',
  reporters: [atcMessage],
});
