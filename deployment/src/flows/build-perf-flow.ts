import { buildPerfV2 } from '../recipes/build-perf-v2.ts';
import { makeBuildFlow } from './make-build-flow.ts';

export const buildPerfFlow = makeBuildFlow('perf', buildPerfV2);
