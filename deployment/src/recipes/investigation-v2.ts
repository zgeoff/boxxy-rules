import { defineRecipe } from '@boxxy/kit';
import { agentSession } from '@boxxy/worker-agent-sdk';
import { design } from '../steps/design.ts';
import { agent, opus, writeTools } from './constants.ts';

export const investigationV2 = defineRecipe(design, {
  name: 'investigation-v2',
  worker: agentSession,
  settings: {
    agent,
    model: opus,
    effort: 'medium',
    prompt: 'prompts/investigation-v2.md',
    tools: [...writeTools],
    skills: [
      'work-items',
      'how',
      'why',
      'design-docs',
      'docs-writing',
      'engineering-principles',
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
  again: ['abandoned'],
  timeoutMinutes: 90,
});
