import { expect, test } from 'bun:test';
import { buildNoslopReviewBody } from './build-noslop-review-body.ts';

test("it gives noslop the configuration's environment and nothing else, on a try too", () => {
  const env = { PATH: '/opt/noslop/bin', NOSLOP_GITHUB_APP_ID: '41' };
  const body = buildNoslopReviewBody({ env });

  expect([body.process.name, body.run.env(null), body.run.env({ id: 'try-1' })]).toStrictEqual([
    'noslop-review',
    env,
    env,
  ]);
});
