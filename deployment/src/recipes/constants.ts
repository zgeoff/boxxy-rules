// The atc agent entries the agent recipes run as. Triage's entry holds a GitHub role that reads every
// repo; the entry of every recipe that writes holds a role that builds on the run's repo.
export const readAgent = 'boxxy-read';
export const buildAgent = 'boxxy-build';

// the imp target of the atc daemon on geoffcloud, which gives each session an imp of its own
export const target = 'geoffcloud';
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
