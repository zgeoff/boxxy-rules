import { merge } from '@boxxy/github';
import { definePool } from '@boxxy/kit';
import { review } from '@zgeoff/boxxy-noslop';
import { changedPathsStep } from '@zgeoff/boxxy-paths';
import { build } from '../steps/build.ts';
import { design } from '../steps/design.ts';
import { triage } from '../steps/triage.ts';

export const pools = [triage, design, build, review, changedPathsStep, merge].map((step) =>
  definePool({
    name: step.name,
    takes: { step },
    order: (run) => [run.item['urgent'] === true ? 0 : 1, run.filedAt, run.wantedAt],
  }),
);
