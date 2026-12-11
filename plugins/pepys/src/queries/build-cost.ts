import { modelUsageSchema } from '@boxxy/model';
import type { ModelUsage } from '@boxxy/model';
import type { TableRow } from '@pepys/kit';
import type { z } from 'zod';
import type { boxxyAttemptConsumer } from '../boxxy-attempt-consumer.ts';
import type { costSchema } from './cost-schema.ts';

// One row of the attempt table, as a query reads it.
type AttemptReadRow = TableRow<(typeof boxxyAttemptConsumer)['tables']['boxxy_attempt']>;

type Cost = z.input<typeof costSchema>;

// What the attempts cost, in the order they ended. An attempt whose usage is
// unavailable, or whose model calls carry no price, counts in `attemptsWithoutCost`, never as 0.
export function buildCost(entity: string, rows: readonly AttemptReadRow[]): Cost {
  const attempts = rows
    .map((row) => toCostAttempt(row))
    .toSorted(
      (left, right) =>
        Date.parse(left.at) - Date.parse(right.at) || compareText(left.attempt, right.attempt),
    );

  return {
    entity,
    attempts,
    totals: {
      costUSD: attempts.reduce((sum, attempt) => sum + (attempt.costUSD ?? 0), 0),
      attemptsWithoutCost: attempts.filter((attempt) => isWithoutCost(attempt)).length,
      models: collectModelTotals(attempts),
    },
  };
}

type CostAttempt = Cost['attempts'][number];

function toCostAttempt(row: AttemptReadRow): CostAttempt {
  // the store gives a JSON column back as its text
  const models: unknown = typeof row.models === 'string' ? JSON.parse(row.models) : row.models;

  return {
    attempt: row.id,
    item: row.item_id,
    itemType: row.item_type,
    step: row.step,
    key: row.run_key,
    number: row.number,
    ended: row.ended,
    outcome: row.outcome,
    at: row.at,
    usage: row.usage === 'reported' ? 'reported' : 'unavailable',
    costUSD: row.cost_usd,
    costBasis: pickCostBasis(row.cost_basis),
    models: modelUsageSchema.array().parse(models),
  };
}

function pickCostBasis(basis: string | null): CostAttempt['costBasis'] {
  if (basis === 'charged' || basis === 'list-price') {
    return basis;
  }

  return null;
}

function compareText(left: string, right: string): number {
  if (left === right) {
    return 0;
  }

  return left < right ? -1 : 1;
}

function isWithoutCost(attempt: CostAttempt): boolean {
  return attempt.usage === 'unavailable' || (attempt.costUSD === null && attempt.models.length > 0);
}

// The tokens of every reported attempt, one entry per provider and model.
function collectModelTotals(attempts: readonly CostAttempt[]): ModelUsage[] {
  const totals = new Map<string, ModelUsage>();

  for (const usage of attempts.flatMap((attempt) => attempt.models)) {
    const key = JSON.stringify([usage.provider, usage.model]);
    const total = totals.get(key);

    totals.set(key, {
      provider: usage.provider,
      model: usage.model,
      inputTokens: (total?.inputTokens ?? 0) + usage.inputTokens,
      outputTokens: (total?.outputTokens ?? 0) + usage.outputTokens,
      cacheReadInputTokens: (total?.cacheReadInputTokens ?? 0) + usage.cacheReadInputTokens,
      cacheWriteInputTokens: (total?.cacheWriteInputTokens ?? 0) + usage.cacheWriteInputTokens,
    });
  }

  return [...totals.values()];
}
