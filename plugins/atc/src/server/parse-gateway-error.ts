import { z } from 'zod';

// An error that the gateway client throws for an HTTP answer. `defined` is false for an answer that
// names no atc code, such as a proxy's 502 while the gateway restarts. `status` is the answer's
// HTTP status, null when the client didn't keep the answer.
export interface GatewayError {
  readonly code: string;
  readonly status: number | null;
  readonly defined: boolean;
}

const thrownSchema = z.object({ code: z.string(), defined: z.boolean(), cause: z.unknown() });

// oRPC keeps the HTTP answer of an error as its cause.
const causeSchema = z.object({ response: z.object({ status: z.number() }) });

// Reads the atc code and HTTP status of an error that a fleet call threw, or null for a failure
// with no answer, such as a dropped connection or an abort.
export function parseGatewayError(error: unknown): GatewayError | null {
  const thrown = thrownSchema.safeParse(error);

  if (!thrown.success) {
    return null;
  }

  const cause = causeSchema.safeParse(thrown.data.cause);

  return {
    code: thrown.data.code,
    status: cause.success ? cause.data.response.status : null,
    defined: thrown.data.defined,
  };
}
