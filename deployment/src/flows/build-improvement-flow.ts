import { buildImprovementV2 } from '../recipes/build-improvement-v2.ts';
import { makeBuildFlow } from './make-build-flow.ts';

export const buildImprovementFlow = makeBuildFlow('improvement', buildImprovementV2);
