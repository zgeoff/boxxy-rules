import { defineRecipe } from '@boxxy/kit';
import { agentSession } from '@boxxy/worker-agent-sdk';
import { triage } from '../steps/triage.ts';
import { agent, opus, readTools } from './constants.ts';

export const triageV2 = defineRecipe(triage, {
  name: 'triage-v2',
  worker: agentSession,
  settings: {
    agent,
    model: opus,
    effort: 'medium',
    prompt: 'prompts/triage-v2.md',
    tools: [...readTools],
    skills: [
      'work-items',
      'design-docs',
      'engineering-principles',
      'docs-writing',
      'cold-read',
      'correct',
      'skill-writing',
      'deslop',
      'ci-design',
      'code-style',
      'testing',
      'npm-publish',
      'architecture',
      'repo-standard',
    ],
  },
  attempts: 2,
  timeoutMinutes: 20,
});
