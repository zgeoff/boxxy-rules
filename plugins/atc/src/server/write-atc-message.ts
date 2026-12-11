import type { connectGateway } from '@atcx/client/gateway';
import type { Delivery, DeliveryAnswer } from '@boxxy/kit/server';
import { pickDeliveryAnswer } from './pick-delivery-answer.ts';
import { renderAtcMessage } from './render-atc-message.ts';

type Fleet = ReturnType<typeof connectGateway>;

// Sends a delivery to the session as one atc message, keyed by its sequence, so a resent delivery
// posts one message.
export async function writeAtcMessage(
  fleet: Fleet,
  delivery: Delivery,
  session: string,
): Promise<DeliveryAnswer> {
  const sequence = delivery.kind === 'report' ? delivery.sequence : delivery.fact.sequence;

  try {
    await fleet.session.message({
      session,
      text: renderAtcMessage(delivery),
      idempotencyKey: `boxxy-report-${sequence}`,
    });
  } catch (error) {
    return pickDeliveryAnswer(error);
  }

  return { kind: 'delivered' };
}
