import type { DeliveryAnswer } from '@boxxy/kit/server';
import { z } from 'zod';

// The atc codes whose call may or may not have reached the session. The send to the session before
// it answers `outcome_unknown` is resent under a new key, so this answer covers only the resend.
const retriedCodes: ReadonlySet<string> = new Set([
  'daemon_unavailable',
  'connection_lost',
  'timeout',
  'outcome_unknown',
]);

// the error the gateway client throws for an HTTP answer; a transport failure has no status.
// `defined` is false for an answer that names no atc code, such as a proxy's 502 while the gateway
// restarts.
const gatewayErrorSchema = z.object({ code: z.string(), status: z.number(), defined: z.boolean() });

// Picks the answer to a delivery whose message the gateway client failed to send.
export function pickDeliveryAnswer(error: unknown): DeliveryAnswer {
  const gatewayError = gatewayErrorSchema.safeParse(error);

  if (!gatewayError.success) {
    return { kind: 'retry', reason: `atc's gateway sent no answer: ${String(error)}` };
  }

  const reason = `atc answered ${gatewayError.data.code}`;
  const isServerFault = !gatewayError.data.defined && gatewayError.data.status >= 500;

  return retriedCodes.has(gatewayError.data.code) || isServerFault
    ? { kind: 'retry', reason }
    : { kind: 'refused', reason };
}
