import { expect, test } from 'bun:test';
import type { z } from 'zod';
import { build } from './build.ts';

test.each<[string, z.ZodType, unknown]>([
  [
    'built',
    build.outcomes.built,
    {
      pullRequest: { repo: 'example/notes', number: 12 },
      head: 'a1b2c3d',
      evidence: [
        {
          criterion: 'An empty title is refused.',
          kind: 'test',
          ref: 'src/save-note.test.ts: it refuses a note with an empty title',
          commit: 'a1b2c3d',
        },
      ],
      openItems: [
        { title: 'Trim titles on import', body: 'The importer keeps trailing spaces.', repo: null },
      ],
      unusual: null,
      friction: [],
    },
  ],
  [
    'blocked',
    build.outcomes.blocked,
    {
      cause: 'refused-action',
      reason: 'The push to the branch was refused.',
      friction: [{ target: 'the push hook', change: 'Name the job that failed.' }],
    },
  ],
  [
    'abandoned',
    build.outcomes.abandoned,
    { reason: 'The branch could not be checked out.', friction: [] },
  ],
])('it parses a sample of %s as it is', (_outcome, schema, sample) => {
  expect(schema.parse(sample)).toStrictEqual(sample);
});

test.each<[string, z.ZodType, unknown, readonly (string | number)[]]>([
  [
    'built with evidence of an unknown kind',
    build.outcomes.built,
    {
      pullRequest: { repo: 'example/notes', number: 12 },
      head: 'a1b2c3d',
      evidence: [
        { criterion: 'Titles are trimmed.', kind: 'vibe', ref: 'none', commit: 'a1b2c3d' },
      ],
      openItems: [],
      unusual: null,
      friction: [],
    },
    ['evidence', 0, 'kind'],
  ],
  [
    'built with a pull request number that is not a whole number',
    build.outcomes.built,
    {
      pullRequest: { repo: 'example/notes', number: 12.5 },
      head: 'a1b2c3d',
      evidence: [],
      openItems: [],
      unusual: null,
      friction: [],
    },
    ['pullRequest', 'number'],
  ],
  [
    'blocked with an unknown cause',
    build.outcomes.blocked,
    { cause: 'tired', reason: 'The session ran long.', friction: [] },
    ['cause'],
  ],
  [
    'abandoned with no friction',
    build.outcomes.abandoned,
    { reason: 'The clone failed.' },
    ['friction'],
  ],
])('it refuses %s', (_case, schema, value, path) => {
  expect(schema.safeParse(value).error?.issues).toPartiallyContain({ path });
});
