import type { CallRefused } from '@boxxy/model';

export function buildMockCallRefused(overrides: Partial<CallRefused> = {}): CallRefused {
  return {
    sequence: 3,
    type: 'call.refused',
    item: null,
    at: '2026-11-11T03:30:00.000Z',
    version: 'v-7f3a',
    try: false,
    name: 'item.send',
    caller: 'lead-agent',
    target: {},
    reason: 'the caller may not send messages',
    ...overrides,
  };
}
