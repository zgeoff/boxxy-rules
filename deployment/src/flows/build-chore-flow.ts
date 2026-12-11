import { buildChoreV2 } from '../recipes/build-chore-v2.ts';
import { makeBuildFlow } from './make-build-flow.ts';

export const buildChoreFlow = makeBuildFlow('chore', buildChoreV2);
