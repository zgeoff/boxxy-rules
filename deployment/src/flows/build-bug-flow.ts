import { buildBugV2 } from '../recipes/build-bug-v2.ts';
import { makeBuildFlow } from './make-build-flow.ts';

export const buildBugFlow = makeBuildFlow('bug', buildBugV2);
