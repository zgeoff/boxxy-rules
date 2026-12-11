// One model call of a noslop review result, as its `calls` list holds it.
export function buildMockNoslopCall(overrides: Readonly<Record<string, unknown>> = {}) {
  return {
    id: 'call-1',
    lenses: ['correctness'],
    depth: 'standard',
    adapter: 'codex',
    model: 'gpt-5.5',
    effort: 'medium',
    status: 'ok',
    attempts: 1,
    tokens: { input: 0, cachedInput: 0, cacheWrite: 0, output: 0 },
    durationMs: 1000,
    ...overrides,
  };
}
