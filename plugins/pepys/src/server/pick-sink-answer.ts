import type { SinkAnswer } from '@boxxy/model';

// Ingest's answer to one batch as the sink's. Only a stored batch moves the cursor. A status that
// a resend can't change refuses the batch; one that the owner must put right, such as a wrong
// token or URL, refuses the sink; and a passing fault waits for a resend.
export function pickSinkAnswer(status: number, body: unknown): SinkAnswer {
  const reason = pickReason(status, body);

  if (status === 200 && isStoredBody(body)) {
    return { kind: 'stored' };
  }

  if (status >= 200 && status < 300) {
    return {
      kind: 'refused-batch',
      status,
      reason: `pepys stored nothing: ${JSON.stringify(body)}`,
    };
  }

  if ([400, 413, 415, 422, 500].includes(status)) {
    return { kind: 'refused-batch', status, reason };
  }

  if (status === 503 || status > 500) {
    return { kind: 'retry', reason };
  }

  return { kind: 'refused-sink', status, reason };
}

function pickReason(status: number, body: unknown): string {
  const error =
    typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string'
      ? body.error
      : 'no reason given';

  return `pepys answered ${status}: ${error}`;
}

function isStoredBody(body: unknown): boolean {
  return typeof body === 'object' && body !== null && 'status' in body && body.status === 'stored';
}
