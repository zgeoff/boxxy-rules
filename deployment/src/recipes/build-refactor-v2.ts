import { defineRecipe } from '@boxxy/kit';
import { agentSession } from '@boxxy/worker-agent-sdk';
import { build } from '../steps/build.ts';
import { agent, buildSkills, opus, writeTools } from './constants.ts';

export const buildRefactorV2 = defineRecipe(build, {
  name: 'build-refactor-v2',
  worker: agentSession,
  settings: {
    agent,
    model: opus,
    effort: 'medium',
    prompt: 'prompts/build-refactor-v2.md',
    tools: [...writeTools],
    skills: [...buildSkills],
  },
  attempts: 2,
  again: ['abandoned'],
  timeoutMinutes: 180,
});
