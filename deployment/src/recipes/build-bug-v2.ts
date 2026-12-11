import { defineRecipe } from '@boxxy/kit';
import { agentSession } from '@boxxy/worker-agent-sdk';
import { build } from '../steps/build.ts';
import { agent, opus, writeTools } from './constants.ts';

export const buildBugV2 = defineRecipe(build, {
  name: 'build-bug-v2',
  worker: agentSession,
  settings: {
    agent,
    model: opus,
    effort: 'medium',
    prompt: 'prompts/build-bug-v2.md',
    tools: [...writeTools],
    skills: [
      'engineering-principles',
      'architecture',
      'how',
      'why',
      'blast-radius',
      'pr-evidence',
      'code-style',
      'testing',
      'docs-writing',
      'second-opinion',
      'show-me',
      'ci-design',
      'cold-read',
      'design-docs',
      'skill-writing',
      'deslop',
      'correct',
      'work-items',
      'npm-publish',
      'repo-standard',
      'bake-off',
    ],
  },
  attempts: 2,
  again: ['abandoned'],
  timeoutMinutes: 180,
});
