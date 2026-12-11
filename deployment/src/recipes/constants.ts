// The agent entry in the server install's configuration that every agent recipe runs as.
export const agent = 'boxxy';
export const opus = 'claude-opus-5-5';
export const readTools = ['Read', 'Glob', 'Grep', 'Bash', 'Skill', 'Agent'] as const;
export const writeTools = [...readTools, 'Edit', 'Write', 'WebFetch', 'WebSearch'] as const;
