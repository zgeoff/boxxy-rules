import { githubPlugin } from '@boxxy/github';
import { defineDeployment } from '@boxxy/kit';
import { noslopPlugin } from '@zgeoff/boxxy-noslop';
import { pathsPlugin } from '@zgeoff/boxxy-paths';
import { build } from './steps/build.ts';
import { design } from './steps/design.ts';
import { triage } from './steps/triage.ts';

export default defineDeployment({
  name: 'hq',
  plugins: [githubPlugin, noslopPlugin, pathsPlugin],
  steps: [triage, design, build],
  limits: [],
  pools: [],
});
