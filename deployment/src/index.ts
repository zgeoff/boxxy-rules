import { githubPlugin } from '@boxxy/github';
import { defineDeployment } from '@boxxy/kit';
import { reporterJsonlPlugin } from '@boxxy/reporter-jsonl';
import { workerAgentSdkPlugin } from '@boxxy/worker-agent-sdk';
import { noslopPlugin } from '@zgeoff/boxxy-noslop';
import { pathsPlugin } from '@zgeoff/boxxy-paths';
import { bug } from './item-types/bug.ts';
import { chore } from './item-types/chore.ts';
import { design as designType } from './item-types/design.ts';
import { designedFeature } from './item-types/designed-feature.ts';
import { feature } from './item-types/feature.ts';
import { hillclimb } from './item-types/hillclimb.ts';
import { idea } from './item-types/idea.ts';
import { improvement } from './item-types/improvement.ts';
import { investigation } from './item-types/investigation.ts';
import { perf } from './item-types/perf.ts';
import { refactor } from './item-types/refactor.ts';
import { rollout } from './item-types/rollout.ts';
import { limits } from './policy/limits.ts';
import { pools } from './policy/pools.ts';
import { build } from './steps/build.ts';
import { design } from './steps/design.ts';
import { triage } from './steps/triage.ts';

export default defineDeployment({
  name: 'hq',
  plugins: [githubPlugin, noslopPlugin, pathsPlugin, workerAgentSdkPlugin, reporterJsonlPlugin],
  steps: [triage, design, build],
  itemTypes: [
    idea,
    bug,
    feature,
    designedFeature,
    improvement,
    chore,
    refactor,
    perf,
    hillclimb,
    designType,
    investigation,
    rollout,
  ],
  limits,
  pools,
  settings: {
    'worker-agent-sdk': {
      skills: { source: 'zgeoff/skills', ref: '98861d3c5581c4aa087da448fa41a5f6a32a50d5' },
    },
  },
});
