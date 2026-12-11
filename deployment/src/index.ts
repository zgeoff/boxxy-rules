import { githubPlugin } from '@boxxy/github';
import { defineDeployment } from '@boxxy/kit';
import { build } from './steps/build.ts';
import { changedPaths } from './steps/changed-paths.ts';
import { design } from './steps/design.ts';
import { review } from './steps/review.ts';
import { triage } from './steps/triage.ts';

export default defineDeployment({
  name: 'hq',
  plugins: [githubPlugin],
  steps: [triage, design, build, review, changedPaths],
  limits: [],
  pools: [],
});
