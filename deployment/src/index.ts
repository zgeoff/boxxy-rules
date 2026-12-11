import { githubPlugin } from '@boxxy/github';
import { defineDeployment } from '@boxxy/kit';
import { reporterJsonlPlugin } from '@boxxy/reporter-jsonl';
import { workerAgentSdkPlugin } from '@boxxy/worker-agent-sdk';
import { noslopPlugin } from '@zgeoff/boxxy-noslop';
import { pathsPlugin } from '@zgeoff/boxxy-paths';
import { bug } from './item-types/bug.ts';
import { idea } from './item-types/idea.ts';
import { limits } from './policy/limits.ts';
import { pools } from './policy/pools.ts';
import { build } from './steps/build.ts';
import { design } from './steps/design.ts';
import { triage } from './steps/triage.ts';

export default defineDeployment({
  name: 'hq',
  plugins: [githubPlugin, noslopPlugin, pathsPlugin, workerAgentSdkPlugin, reporterJsonlPlugin],
  steps: [triage, design, build],
  itemTypes: [idea, bug],
  limits,
  pools,
  settings: {
    'worker-agent-sdk': {
      skills: { source: 'zgeoff/skills', ref: '98861d3c5581c4aa087da448fa41a5f6a32a50d5' },
    },
  },
});
