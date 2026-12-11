import { buildRefactorV2 } from '../recipes/build-refactor-v2.ts';
import { makeBuildFlow } from './make-build-flow.ts';

export const buildRefactorFlow = makeBuildFlow('refactor', buildRefactorV2);
