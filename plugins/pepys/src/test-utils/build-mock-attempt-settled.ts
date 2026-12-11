import type { AttemptSettled } from '@boxxy/model';

export function buildMockAttemptSettled(overrides: Partial<AttemptSettled> = {}): AttemptSettled {
  return {
    sequence: 12,
    type: 'attempt.settled',
    item: 'kettle-41',
    at: '2026-11-11T05:10:00.000Z',
    version: 'v-7f3a',
    try: false,
    attempt: {
      itemType: 'feature',
      flow: 'build',
      step: 'build',
      key: 'build-1',
      attemptId: 'att-0193',
      attempt: 1,
    },
    how: { kind: 'done', outcome: 'built' },
    value: { pullRequest: { repo: 'acme/kettle', number: 12 } },
    usage: {
      kind: 'reported',
      models: [
        {
          provider: 'anthropic',
          model: 'model-large',
          inputTokens: 1200,
          outputTokens: 300,
          cacheReadInputTokens: 800,
          cacheWriteInputTokens: 100,
        },
      ],
      cost: { usd: 0.42, basis: 'list-price' },
    },
    touched: ['github:pull_request:9001'],
    ...overrides,
  };
}
