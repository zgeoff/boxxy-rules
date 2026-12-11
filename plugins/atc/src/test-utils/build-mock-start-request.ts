import type { StartRequest } from '@boxxy/model';

// A fresh start of a triage run on the atc worker, with one skill and the recipe's prompt file.
export function buildMockStartRequest(overrides: Partial<StartRequest> = {}): StartRequest {
  return {
    attemptId: 'att-triage-1',
    step: 'triage',
    function: null,
    settings: {
      agent: 'boxxy-triage',
      target: 'imp',
      model: 'claude-opus-5-5',
      effort: 'medium',
      prompt: 'prompts/triage.md',
      skills: ['work-items'],
      tools: ['Read', 'Grep'],
    },
    pluginSettings: {
      skills: { source: 'acme/skills', ref: '0123456789abcdef0123456789abcdef01234567' },
    },
    files: { 'prompts/triage.md': 'Triage {{ title }} in {{ repo }}: {{ input }}' },
    input: { repo: 'acme/notes', title: 'Refuse empty note titles' },
    outcomes: {
      $schema: 'http://json-schema.org/draft-07/schema#',
      type: 'object',
      properties: {
        result: {
          type: 'object',
          properties: { outcome: { type: 'string' }, value: {} },
          required: ['outcome', 'value'],
        },
      },
      required: ['result'],
    },
    context: { item: 'idea-12', title: 'Refuse empty note titles', fields: { repo: 'acme/notes' } },
    continues: null,
    try: null,
    rerun: null,
    ...overrides,
  };
}
