import type { connectGateway } from '@atcx/client/gateway';
import type { Delivery, DeliveryAnswer } from '@boxxy/kit/server';
import { pickDeliveryAnswer } from './pick-delivery-answer.ts';
import { renderAtcMessage } from './render-atc-message.ts';

type Fleet = ReturnType<typeof connectGateway>;

// boxxy's server runs its reporters one after another, so a request that never settles would hold
// up every later reporter. The reporter gives up on one after this long and answers `retry`.
const sendTimeoutMs = 30_000;

// Sends a delivery to the session as one atc message. atc holds an idempotency key once per grant,
// whatever session it names, so the key carries the session as well as the sequence: a resent
// delivery posts one message, and a fact bound to two sessions posts one to each.
export async function writeAtcMessage(
  fleet: Fleet,
  delivery: Delivery,
  session: string,
): Promise<DeliveryAnswer> {
  const sequence = delivery.kind === 'report' ? delivery.sequence : delivery.fact.sequence;

  const aborter = new AbortController();

  const timer = setTimeout(() => aborter.abort(new Error('no answer in 30 s')), sendTimeoutMs);

  try {
    await fleet.session.message(
      {
        session,
        text: renderAtcMessage(delivery),
        idempotencyKey: `boxxy-report-${sequence}-${session}`,
      },
      { signal: aborter.signal },
    );
  } catch (error) {
    return pickDeliveryAnswer(error);
  } finally {
    clearTimeout(timer);
  }

  return { kind: 'delivered' };
}
