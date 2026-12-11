import { defineRecipe } from '@boxxy/kit';
import { agentSession } from '@boxxy/worker-agent-sdk';
import { build } from '../steps/build.ts';
import { agent, buildSkills, opus, writeTools } from './constants.ts';

export const buildHillclimbV2 = defineRecipe(build, {
  name: 'build-hillclimb-v2',
  worker: agentSession,
  settings: {
    agent,
    model: opus,
    effort: 'medium',
    prompt: 'prompts/build-hillclimb-v2.md',
    tools: [...writeTools],
    skills: [...buildSkills],
  },
  attempts: 2,
  again: ['abandoned'],
  timeoutMinutes: 180,
});
