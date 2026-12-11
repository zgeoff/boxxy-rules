import type { ItemFiled } from '@boxxy/model';

export function buildMockItemFiled(overrides: Partial<ItemFiled> = {}): ItemFiled {
  return {
    sequence: 1,
    type: 'item.filed',
    item: 'kettle-41',
    at: '2026-11-11T04:00:00.000Z',
    version: 'v-7f3a',
    try: false,
    itemType: 'feature',
    flow: 'build',
    filedBy: { by: 'person', who: 'owner' },
    runsOn: 'live',
    copyOf: null,
    ...overrides,
  };
}
