import type { TurnUsage } from '@atcx/contract';

// One turn's usage, all of it on one model.
export function buildMockTurnUsage(overrides: Partial<TurnUsage> = {}): TurnUsage {
  return {
    inputTokens: 1200,
    outputTokens: 300,
    cacheReadTokens: 5000,
    cacheWriteTokens: 800,
    costUsd: 0.42,
    turns: 6,
    durationMs: 90_000,
    models: {
      'claude-opus-5-5': {
        inputTokens: 1200,
        outputTokens: 300,
        cacheReadTokens: 5000,
        cacheWriteTokens: 800,
        costUsd: 0.42,
        turns: null,
        durationMs: 0,
        models: {},
      },
    },
    ...overrides,
  };
}
