import { buildDesignedFeatureV2 } from '../recipes/build-designed-feature-v2.ts';
import { makeBuildFlow } from './make-build-flow.ts';

export const buildDesignedFeatureFlow = makeBuildFlow('designed-feature', buildDesignedFeatureV2);
