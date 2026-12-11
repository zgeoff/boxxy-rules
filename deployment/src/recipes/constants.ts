// The agent entry in the server install's configuration that every agent recipe runs as.
export const agent = 'boxxy';
export const opus = 'claude-opus-5-5';
export const readTools = ['Read', 'Glob', 'Grep', 'Bash', 'Skill', 'Agent'] as const;
export const writeTools = [...readTools, 'Edit', 'Write', 'WebFetch', 'WebSearch'] as const;

// The skills every build recipe loads, as each build recipe of the last `rules.yaml` did.
export const buildSkills = [
  'engineering-principles',
  'architecture',
  'how',
  'why',
  'blast-radius',
  'pr-evidence',
  'code-style',
  'testing',
  'docs-writing',
  'second-opinion',
  'show-me',
  'ci-design',
  'cold-read',
  'design-docs',
  'skill-writing',
  'deslop',
  'correct',
  'work-items',
  'npm-publish',
  'repo-standard',
  'bake-off',
] as const;
