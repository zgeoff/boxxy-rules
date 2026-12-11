import { merge } from '@boxxy/github';
import { defineLimit } from '@boxxy/kit';
import { agentSession } from '@boxxy/worker-agent-sdk';
import { review } from '@zgeoff/boxxy-noslop';

export const limits = [
  defineLimit({ name: 'agent-sessions', max: 7, counts: { worker: agentSession } }),
  defineLimit({ name: 'reviews', max: 4, counts: { step: review } }),

  // a merge waiting on CI holds no session
  defineLimit({ name: 'merges', max: 20, counts: { step: merge } }),
];
