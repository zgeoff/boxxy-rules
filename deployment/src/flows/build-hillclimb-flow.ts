import { buildHillclimbV2 } from '../recipes/build-hillclimb-v2.ts';
import { makeBuildFlow } from './make-build-flow.ts';

export const buildHillclimbFlow = makeBuildFlow('hillclimb', buildHillclimbV2);
