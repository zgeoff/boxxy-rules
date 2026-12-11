import type { VersionLoaded } from '@boxxy/model';

export function buildMockVersionLoaded(overrides: Partial<VersionLoaded> = {}): VersionLoaded {
  return {
    sequence: 2,
    type: 'version.loaded',
    item: null,
    at: '2026-11-11T03:00:00.000Z',
    version: 'v-7f3a',
    try: false,
    commit: '1111111111111111111111111111111111111111',
    loadedAs: 'live',
    recipes: { build: 'r-55c1' },
    ...overrides,
  };
}
