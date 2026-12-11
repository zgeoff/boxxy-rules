import { expect, test } from 'bun:test';
import { isSteering } from './is-steering.ts';

test.each([
  ['README.md'],
  ['plugins/paths/README.md'],
  ['AGENTS.md'],
  ['docs/AGENTS.md'],
  ['CLAUDE.md'],
  ['SKILL.md'],
  ['templates/SKILL.md'],
  ['.agents/skills/project-testing/SKILL.md'],
  ['.agents/skills/project-testing/references/seeding.md'],
  ['skills/verify-docs/SKILL.md'],
  ['skills/verify-docs/references/maps.md'],
])('it reads %s as a steering path', (path) => {
  expect(isSteering(path)).toBeTrue();
});

test.each([
  ['src/save-note.ts'],
  ['docs/architecture/overview.md'],
  ['.github/workflows/ci.yml'],
  ['readme.txt'],
  ['.agents/skills/verify/SKILL.md'],
  ['.agents/skills/verify/references/maps/notes.md'],
  ['.agents/skills/project-testing/notes.md'],
  ['docs/references/glossary.md'],
])('it reads %s as no steering path', (path) => {
  expect(isSteering(path)).toBeFalse();
});
