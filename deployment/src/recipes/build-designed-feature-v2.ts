import { defineRecipe } from '@boxxy/kit';
import { agentSession } from '@boxxy/worker-agent-sdk';
import { build } from '../steps/build.ts';
import { agent, buildSkills, opus, writeTools } from './constants.ts';

export const buildDesignedFeatureV2 = defineRecipe(build, {
  name: 'build-designed-feature-v2',
  worker: agentSession,
  settings: {
    agent,
    model: opus,
    effort: 'medium',
    prompt: 'prompts/build-designed-feature-v2.md',
    tools: [...writeTools],
    skills: [...buildSkills],
  },
  attempts: 2,
  again: ['abandoned'],
  timeoutMinutes: 180,
});
