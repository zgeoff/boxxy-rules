import {
  initBoxxyAttemptModel,
  parseBoxxyAttemptFact,
  toBoxxyAttemptID,
  updateBoxxyAttemptModel,
} from '../generated/boxxy-attempt-boundary.ts';
import type {
  BoxxyAttemptMessage,
  BoxxyAttemptModel,
  BoxxyAttemptOperation,
  EntityID,
} from '../generated/boxxy-attempt-boundary.ts';
import { parseEndedAttempt } from './parse-ended-attempt.ts';

export type {
  BoxxyAttemptMessage,
  BoxxyAttemptModel,
} from '../generated/boxxy-attempt-boundary.ts';

// scriptc takes the model and message types through a re-export, but not the two functions
export function init(): BoxxyAttemptModel {
  return initBoxxyAttemptModel();
}

export function update(model: BoxxyAttemptModel, message: BoxxyAttemptMessage): BoxxyAttemptModel {
  return updateBoxxyAttemptModel(model, message);
}

export function applyFact(factJSON: string): string {
  return JSON.stringify(collectOperations(factJSON));
}

// A settled or returned attempt writes its row, and a settled one each entity it touched. An
// attempt ends once, so its row never changes after.
function collectOperations(factJSON: string): BoxxyAttemptOperation[] {
  const fact = parseBoxxyAttemptFact(factJSON);
  const ended = fact === undefined ? undefined : parseEndedAttempt(fact.type, fact.payload);
  const item = ended === undefined ? undefined : buildItemID(ended.item);

  if (fact === undefined || ended === undefined || item === undefined) {
    return [];
  }

  const id = toBoxxyAttemptID(ended.attemptID);

  return [
    {
      upsert: {
        boxxy_attempt: {
          id,
          sequence: ended.sequence,
          item_id: item,
          item_type: ended.itemType,
          step: ended.step,
          run_key: ended.runKey,
          number: ended.number,
          ended: ended.ended,
          outcome: ended.outcome,
          usage: ended.usage,
          models: ended.models,
          cost_usd: ended.costUSD,
          cost_basis: ended.costBasis,
          at: fact.at,
        },
      },
    },
    ...collectTouched(ended.touched).map((entity): BoxxyAttemptOperation => ({
      upsert: { boxxy_attempt_touched: { attempt_id: id, entity_id: entity } },
    })),
  ];
}

function buildItemID(item: string): EntityID | undefined {
  const text = `boxxy:item:${item}`;

  return isEntityID(text) ? text : undefined;
}

function collectTouched(touched: readonly string[]): EntityID[] {
  return touched.filter((entity) => isEntityID(entity));
}

// `<source>:<kind>:<id>`, with a lowercase source and kind and an ID that is not empty
function isEntityID(text: string): text is EntityID {
  const parts = text.split(':');
  const id = parts.slice(2).join(':');

  return (
    parts.length >= 3 && isEntityPart(parts[0] ?? '') && isEntityPart(parts[1] ?? '') && id !== ''
  );
}

function isEntityPart(part: string): boolean {
  return /^[a-z][a-z0-9_]*$/u.test(part);
}
