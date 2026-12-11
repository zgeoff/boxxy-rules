import { defineRecipe } from '@boxxy/kit';
import { agentSession } from '@boxxy/worker-agent-sdk';
import { design } from '../steps/design.ts';
import { agent, opus, writeTools } from './constants.ts';

export const designV2 = defineRecipe(design, {
  name: 'design-v2',
  worker: agentSession,
  settings: {
    agent,
    model: opus,
    effort: 'medium',
    prompt: 'prompts/design-v2.md',
    tools: [...writeTools],
    skills: [
      'engineering-principles',
      'architecture',
      'work-items',
      'how',
      'why',
      'bake-off',
      'second-opinion',
      'show-me',
      'code-style',
      'testing',
      'ci-design',
      'correct',
      'skill-writing',
      'docs-writing',
      'cold-read',
      'deslop',
      'design-docs',
      'npm-publish',
      'repo-standard',
      'blast-radius',
    ],
  },
  attempts: 2,
  again: ['abandoned'],
  timeoutMinutes: 90,
});
