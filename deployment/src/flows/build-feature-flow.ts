import { buildFeatureV2 } from '../recipes/build-feature-v2.ts';
import { makeBuildFlow } from './make-build-flow.ts';

export const buildFeatureFlow = makeBuildFlow('feature', buildFeatureV2);
