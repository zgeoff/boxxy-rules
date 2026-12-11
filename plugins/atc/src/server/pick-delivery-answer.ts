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

// the error the gateway client throws for an HTTP answer; a transport failure has no status.
// `defined` is false for an answer that names no atc code, such as a proxy's 502 while the gateway
// restarts.
const gatewayErrorSchema = z.object({ code: z.string(), status: z.number(), defined: z.boolean() });

// atc names the effect of an interrupted call, so the owner can check whether its message was posted
const effectSchema = z.object({ data: z.object({ effectRef: z.string() }) });

// Picks the answer to a delivery whose message the gateway client failed to send.
export function pickDeliveryAnswer(error: unknown): DeliveryAnswer {
  const gatewayError = gatewayErrorSchema.safeParse(error);

  if (!gatewayError.success) {
    return { kind: 'retry', reason: `atc's gateway sent no answer: ${String(error)}` };
  }

  const effect = effectSchema.safeParse(error);
  const effectRef = effect.success ? effect.data.data.effectRef : undefined;

  const reason =
    effectRef === undefined
      ? `atc answered ${gatewayError.data.code}`
      : `atc answered ${gatewayError.data.code} for the effect ${effectRef}`;

  const isServerFault = !gatewayError.data.defined && gatewayError.data.status >= 500;

  return retriedCodes.has(gatewayError.data.code) || isServerFault
    ? { kind: 'retry', reason }
    : { kind: 'refused', reason };
}
