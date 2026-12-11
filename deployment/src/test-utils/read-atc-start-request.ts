import type { AnyRecipe } from '@boxxy/kit';
import type { StartRequest } from '@boxxy/model';
import { atcSession } from '@zgeoff/boxxy-atc';
import invariant from 'tiny-invariant';
import { z } from 'zod';
import deployment from '../index.ts';

interface StartedRun {
  readonly attemptId: string;
  readonly recipe: AnyRecipe;

  // an evaluation's intents, which hold the start of the run under `key`
  readonly intents: readonly unknown[];
  readonly key: string;
  readonly item: { readonly key: string; readonly title: string; readonly repo: string };
}

const startIntentSchema = z.object({
  kind: z.literal('start'),
  key: z.string(),
  input: z.unknown(),
});

// The start request boxxy's dispatch sends the atc worker for a run that an evaluation wants: the
// run's input, the recipe's prompt file, the deployment's settings for the plug-in, and the step's
// outcomes wrapped in one required `result`, as dispatch wraps them.
export async function readAtcStartRequest(run: StartedRun): Promise<StartRequest> {
  const intent = run.intents
    .map((each) => startIntentSchema.safeParse(each))
    .find((parsed) => parsed.success && parsed.data.key === run.key)?.data;

  invariant(intent !== undefined, `the evaluation wants no run under ${run.key}`);

  const settings = atcSession.settings.parse(run.recipe.settings);

  const prompt = await Bun.file(new URL(`../../${settings.prompt}`, import.meta.url)).text();

  return {
    attemptId: run.attemptId,
    step: run.recipe.step.name,
    function: null,
    settings,
    pluginSettings: deployment.settings?.['boxxy-atc'] ?? null,
    files: { [settings.prompt]: prompt },
    input: intent.input,
    outcomes: {
      $schema: 'http://json-schema.org/draft-07/schema#',
      type: 'object',
      properties: {
        result: {
          anyOf: Object.entries(run.recipe.step.outcomes).map(([outcome, schema]) => ({
            type: 'object',
            properties: {
              outcome: { type: 'string', const: outcome },
              value: toUnmarkedSchema(schema),
            },
            required: ['outcome', 'value'],
            additionalProperties: false,
          })),
        },
      },
      required: ['result'],
      additionalProperties: false,
    },
    context: { item: run.item.key, title: run.item.title, fields: { repo: run.item.repo } },
    continues: null,
    try: null,
    rerun: null,
  };
}

function toUnmarkedSchema(schema: z.ZodType): Record<string, unknown> {
  const { $schema: _mark, ...unmarked } = z.toJSONSchema(schema, {
    target: 'draft-7',
    io: 'output',
    unrepresentable: 'any',
  });

  return unmarked;
}
