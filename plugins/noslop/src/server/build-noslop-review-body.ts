import type { ProcessBody } from '@boxxy/kit/server';
import { hostProcess } from '@boxxy/worker-process/server';
import { noslopReview } from '../noslop-review.ts';
import { buildNoslopCommand } from './build-noslop-command.ts';
import { readNoslopResult } from './read-noslop-result.ts';

export interface NoslopConfig {
  // noslop's whole environment: `PATH`, the App's three `NOSLOP_GITHUB_APP_` keys, and the
  // sign-in of the model adapter noslop's config names, such as `CODEX_HOME`
  readonly env: Readonly<Record<string, string>>;
}

export function buildNoslopReviewBody(config: NoslopConfig): ProcessBody {
  return hostProcess(noslopReview, {
    command: buildNoslopCommand,
    env: () => config.env,
    outcome: (_folder, exit) => Promise.resolve(readNoslopResult(exit)),
  });
}
