import { expect, test } from 'bun:test';
import type { z } from 'zod';
import { design } from './design.ts';

test.each<[string, z.ZodType, unknown]>([
  [
    'designed',
    design.outcomes.designed,
    {
      text: '# Refuse empty titles\n\nSaving checks the title before it writes.',
      location: 'docs/design/titles.md',
      acceptance: ['A note with an empty title is refused with a message that says why.'],
      risks: ['A title of only spaces counts as empty.'],
      parts: [
        {
          key: 'editor-hint',
          title: 'Show the title rule in the editor',
          body: 'The editor says a title is required.',
          acceptance: ['The editor marks the title field as required.'],
          blocks: [],
          blockedBy: ['item'],
        },
      ],
      followUps: [
        { title: 'Trim titles on import', body: 'The importer keeps spaces.', repo: null },
      ],
      friction: [],
    },
  ],
  [
    'blocked',
    design.outcomes.blocked,
    { reason: 'The design needs a choice of store.', friction: [] },
  ],
  [
    'abandoned',
    design.outcomes.abandoned,
    { reason: 'The session ended before the design was written.', friction: [] },
  ],
])('it parses a sample of %s as it is', (_outcome, schema, sample) => {
  expect(schema.parse(sample)).toStrictEqual(sample);
});

test.each<[string, z.ZodType, unknown]>([
  [
    'designed with a part whose key starts with a hyphen',
    design.outcomes.designed,
    {
      text: '# Refuse empty titles',
      location: null,
      acceptance: [],
      risks: [],
      parts: [
        {
          key: '-hint',
          title: 'Show the title rule',
          body: 'The editor says a title is required.',
          acceptance: [],
          blocks: [],
          blockedBy: [],
        },
      ],
      followUps: [],
      friction: [],
    },
  ],
  ['blocked with no reason', design.outcomes.blocked, { friction: [] }],
  [
    'abandoned with a reason that is not text',
    design.outcomes.abandoned,
    { reason: 3, friction: [] },
  ],
])('it refuses %s', (_case, schema, value) => {
  expect(schema.safeParse(value).success).toBeFalse();
});
