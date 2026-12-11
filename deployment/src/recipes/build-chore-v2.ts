import { defineRecipe } from '@boxxy/kit';
import { agentSession } from '@boxxy/worker-agent-sdk';
import { build } from '../steps/build.ts';
import { agent, buildSkills, opus, writeTools } from './constants.ts';

export const buildChoreV2 = defineRecipe(build, {
  name: 'build-chore-v2',
  worker: agentSession,
  settings: {
    agent,
    model: opus,
    effort: 'medium',
    prompt: 'prompts/build-chore-v2.md',
    tools: [...writeTools],
    skills: [...buildSkills],
  },
  attempts: 2,
  again: ['abandoned'],
  timeoutMinutes: 180,
});
