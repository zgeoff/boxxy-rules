import { expect, test } from 'bun:test';
import type { Delivery } from '@boxxy/kit/server';
import { renderAtcMessage } from './render-atc-message.ts';

test.each<[string, Delivery, string]>([
  [
    'a report that names no reply, with no command',
    {
      kind: 'report',
      sequence: 3,
      item: 'bug-7',
      itemType: 'bug',
      key: 'landed',
      report: 'landed',
      value: { url: 'https://example.test/pull/4', commit: 'a1b2c3d', paths: ['README.md'] },
    },
    [
      'boxxy sent the report landed about the bug item bug-7.',
      'url: https://example.test/pull/4',
      'commit: a1b2c3d',
      'paths: ["README.md"]',
    ].join('\n'),
  ],
  [
    'a report with the command that answers it',
    {
      kind: 'report',
      sequence: 4,
      item: 'bug-7',
      itemType: 'bug',
      key: 'go-ahead/a1b2c3d',
      report: 'goAheadNeeded',
      value: { head: 'a1b2c3d', reply: 'goAhead' },
    },
    [
      'boxxy sent the report goAheadNeeded about the bug item bug-7.',
      'head: a1b2c3d',
      'Answer it: boxxy item send --item bug-7 --message goAhead --value <json>',
    ].join('\n'),
  ],
  [
    'a hold that names no run, with a retry command for any run',
    {
      kind: 'fact',
      fact: {
        sequence: 9,
        type: 'item.held',
        item: 'bug-7',
        at: '2026-12-01T09:00:00.000Z',
        version: 'v-abc',
        try: false,
        reason: 'The review asked for changes.',
        key: null,
      },
    },
    [
      'boxxy held the item bug-7: The review asked for changes.',
      'Retry it: boxxy run retry --item bug-7 --key <string>',
      'Edit it: boxxy item edit --item bug-7 [--title <string>] [--body <string>] [--fields <json>]',
      'Close it: boxxy item close --item bug-7 --reason <string>',
    ].join('\n'),
  ],
  [
    'an ended item with its value',
    {
      kind: 'fact',
      fact: {
        sequence: 10,
        type: 'item.ended',
        item: 'bug-7',
        at: '2026-12-01T09:00:00.000Z',
        version: 'v-abc',
        try: false,
        reason: 'merged',
        value: 'a1b2c3d',
      },
    },
    ['boxxy ended the item bug-7: merged', 'a1b2c3d'].join('\n'),
  ],
  [
    'an ended item with no value as one line',
    {
      kind: 'fact',
      fact: {
        sequence: 11,
        type: 'item.ended',
        item: 'bug-7',
        at: '2026-12-01T09:00:00.000Z',
        version: 'v-abc',
        try: false,
        reason: 'closed',
        value: null,
      },
    },
    'boxxy ended the item bug-7: closed',
  ],
])('it renders %s', (_case, delivery, expected) => {
  expect(renderAtcMessage(delivery)).toBe(expected);
});
