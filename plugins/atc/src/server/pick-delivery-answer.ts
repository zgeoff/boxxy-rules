import type { DeliveryAnswer } from '@boxxy/kit/server';
import { parseGatewayError } from './parse-gateway-error.ts';

// The atc codes whose call may or may not have reached the session. The send to the session before
// it answers `outcome_unknown` is resent under a new key, so this answer covers only the resend.
const retriedCodes: ReadonlySet<string> = new Set([
  'daemon_unavailable',
  'connection_lost',
  'timeout',
  'outcome_unknown',
]);

// Picks the answer to a delivery whose message the gateway client failed to send.
export function pickDeliveryAnswer(error: unknown): DeliveryAnswer {
  const gatewayError = parseGatewayError(error);

  if (gatewayError === null) {
    return { kind: 'retry', reason: `atc's gateway sent no answer: ${String(error)}` };
  }

  const reason = `atc answered ${gatewayError.code}`;
  const isServerFault = !gatewayError.defined && (gatewayError.status ?? 0) >= 500;

  return retriedCodes.has(gatewayError.code) || isServerFault
    ? { kind: 'retry', reason }
    : { kind: 'refused', reason };
}
