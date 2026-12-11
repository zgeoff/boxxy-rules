// What the consumer keeps of a settled or returned attempt. The glue gives each payload as
// `unknown`, and the entry file may import no package, so this narrows it by hand.
export interface EndedAttempt {
  sequence: number;
  attemptID: string;
  item: string;
  itemType: string;
  step: string;
  runKey: string;
  number: number;
  ended: string;
  outcome: string | null;
  usage: 'reported' | 'unavailable';
  models: unknown[];
  costUSD: number | null;
  costBasis: string | null;
  touched: string[];
}

// undefined: the fact is of another type, or its payload is not a boxxy fact of its type
export function parseEndedAttempt(type: string, payload: unknown): EndedAttempt | undefined {
  if (type !== 'boxxy.attempt.settled' && type !== 'boxxy.attempt.returned') {
    return undefined;
  }

  const fact = toFields(payload);
  const attempt = toFields(fact?.['attempt']);
  const sequence = fact?.['sequence'];
  const item = fact?.['item'];
  const attemptID = attempt?.['attemptId'];
  const itemType = attempt?.['itemType'];
  const step = attempt?.['step'];
  const runKey = attempt?.['key'];
  const number = attempt?.['attempt'];

  if (
    fact === undefined ||
    typeof sequence !== 'number' ||
    typeof item !== 'string' ||
    typeof attemptID !== 'string' ||
    typeof itemType !== 'string' ||
    typeof step !== 'string' ||
    typeof runKey !== 'string' ||
    typeof number !== 'number'
  ) {
    return undefined;
  }

  const end = type === 'boxxy.attempt.settled' ? parseSettled(fact) : parseReturned(fact);

  if (end === undefined) {
    return undefined;
  }

  return { sequence, attemptID, item, itemType, step, runKey, number, ...end };
}

type Fields = Readonly<Record<string, unknown>>;

function toFields(value: unknown): Fields | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return undefined;
  }

  return Object.fromEntries(Object.entries(value));
}

type End = Pick<
  EndedAttempt,
  'ended' | 'outcome' | 'usage' | 'models' | 'costUSD' | 'costBasis' | 'touched'
>;

function parseSettled(fact: Fields): End | undefined {
  const how = toFields(fact['how']);
  const ended = how?.['kind'];
  const outcome = how?.['outcome'];
  const usage = parseUsage(fact['usage']);
  const touched = fact['touched'];

  if (typeof ended !== 'string' || usage === undefined || !Array.isArray(touched)) {
    return undefined;
  }

  return {
    ended,
    outcome: typeof outcome === 'string' ? outcome : null,
    ...usage,
    touched: touched.filter((entity): entity is string => typeof entity === 'string'),
  };
}

function parseUsage(
  value: unknown,
): Pick<EndedAttempt, 'usage' | 'models' | 'costUSD' | 'costBasis'> | undefined {
  const usage = toFields(value);
  const kind = usage?.['kind'];

  if (kind === 'unavailable') {
    return { usage: 'unavailable', models: [], costUSD: null, costBasis: null };
  }

  const models = usage?.['models'];
  const cost = toFields(usage?.['cost']);
  const costUSD = cost?.['usd'];
  const costBasis = cost?.['basis'];

  if (kind !== 'reported' || !Array.isArray(models)) {
    return undefined;
  }

  return {
    usage: 'reported',
    models,
    costUSD: typeof costUSD === 'number' ? costUSD : null,
    costBasis: typeof costBasis === 'string' ? costBasis : null,
  };
}

// A returned attempt that never started has null usage: it spent nothing.
function parseReturned(fact: Fields): End | undefined {
  const usage =
    fact['usage'] === null
      ? { usage: 'reported' as const, models: [], costUSD: null, costBasis: null }
      : parseUsage(fact['usage']);

  if (usage === undefined) {
    return undefined;
  }

  return { ended: 'returned', outcome: null, ...usage, touched: [] };
}
