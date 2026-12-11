import type { connectGateway } from '@atcx/client/gateway';
import type { Delivery, DeliveryAnswer } from '@boxxy/kit/server';
import { z } from 'zod';
import { pickDeliveryAnswer } from './pick-delivery-answer.ts';
import { renderAtcMessage } from './render-atc-message.ts';

type Fleet = ReturnType<typeof connectGateway>;

const outcomeUnknownSchema = z.object({ code: z.literal('outcome_unknown') });

// Sends a delivery to the session as one atc message, keyed by sequence and session. atc never clears
// a key it answered `outcome_unknown`, so the reporter sends again under a new key: the session may
// get the message twice, and never misses it. Read docs/architecture/plugins.md#the-atc-reporter.
export async function writeAtcMessage(
  fleet: Fleet,
  delivery: Delivery,
  session: string,
): Promise<DeliveryAnswer> {
  const sequence = delivery.kind === 'report' ? delivery.sequence : delivery.fact.sequence;
  const key = `boxxy-report-${sequence}-${session}`;
  const text = renderAtcMessage(delivery);

  const first = await sendAtcMessage(fleet, { session, text, idempotencyKey: key });

  if (first.kind === 'sent' || !outcomeUnknownSchema.safeParse(first.error).success) {
    return pickSendAnswer(first);
  }

  const suffix = crypto.randomUUID().slice(0, 8);

  const second = await sendAtcMessage(fleet, {
    session,
    text,
    idempotencyKey: `${key}:r${suffix}`,
  });

  return pickSendAnswer(second);
}

interface AtcMessage {
  readonly session: string;
  readonly text: string;
  readonly idempotencyKey: string;
}

type SendResult = { readonly kind: 'sent' } | { readonly kind: 'failed'; readonly error: unknown };

// boxxy's server runs its reporters one after another, so a request that never settles would hold
// up every later reporter. The reporter gives up on one after this long and answers `retry`.
const sendTimeoutMs = 30_000;

async function sendAtcMessage(fleet: Fleet, message: AtcMessage): Promise<SendResult> {
  const aborter = new AbortController();

  const timer = setTimeout(() => {
    aborter.abort(new Error('no answer in 30 s'));
  }, sendTimeoutMs);

  try {
    await fleet.session.message(message, { signal: aborter.signal });

    return { kind: 'sent' };
  } catch (error) {
    return { kind: 'failed', error };
  } finally {
    clearTimeout(timer);
  }
}

function pickSendAnswer(result: SendResult): DeliveryAnswer {
  return result.kind === 'sent' ? { kind: 'delivered' } : pickDeliveryAnswer(result.error);
}
