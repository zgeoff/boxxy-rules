import type { ModelUsage } from '@boxxy/model';

export function buildMockModelUsage(overrides: Partial<ModelUsage> = {}): ModelUsage {
  return {
    provider: 'anthropic',
    model: 'model-large',
    inputTokens: 1000,
    outputTokens: 100,
    cacheReadInputTokens: 0,
    cacheWriteInputTokens: 0,
    ...overrides,
  };
}
