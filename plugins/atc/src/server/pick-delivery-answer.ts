import type { DeliveryAnswer } from '@boxxy/kit/server';
import { z } from 'zod';

// The atc codes whose call may or may not have reached the session. The keyed resend posts nothing
// twice, so each one is safe to send again.
const retriedCodes: ReadonlySet<string> = new Set([
  'daemon_unavailable',
  'connection_lost',
  'timeout',
  'outcome_unknown',
]);

// the error the gateway client throws for an answer that names a code; a transport failure has no
// status
const gatewayErrorSchema = z.object({ code: z.string(), status: z.number() });

// Picks the answer to a delivery whose message the gateway client failed to send.
export function pickDeliveryAnswer(error: unknown): DeliveryAnswer {
  const gatewayError = gatewayErrorSchema.safeParse(error);

  if (!gatewayError.success) {
    return { kind: 'retry', reason: `atc's gateway was unreachable: ${String(error)}` };
  }

  const reason = `atc answered ${gatewayError.data.code}`;

  return retriedCodes.has(gatewayError.data.code)
    ? { kind: 'retry', reason }
    : { kind: 'refused', reason };
}
