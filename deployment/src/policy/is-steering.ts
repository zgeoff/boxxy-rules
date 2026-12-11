const steeringNames = new Set(['README.md', 'AGENTS.md', 'CLAUDE.md']);

// A feature's build updates the verify skill's maps and its feature index, so the verify skill's own
// folder steers nothing.
const verifySkill = 'verify';

export function isSteering(path: string): boolean {
  const segments = path.split('/');
  const name = segments.at(-1) ?? '';

  if (steeringNames.has(name)) {
    return true;
  }

  if (name === 'SKILL.md') {
    return !(segments.at(-2) === verifySkill && segments.at(-3) === 'skills');
  }

  const referencesAt = segments.findIndex(
    (segment, index) => segment === 'references' && segments[index - 2] === 'skills',
  );

  return referencesAt !== -1 && segments[referencesAt - 1] !== verifySkill;
}
