import type { ProcessExit, ProcessOutcome } from '@boxxy/kit/server';
import { z } from 'zod';
import type { review } from '../review.ts';

type ReviewOutcome = ProcessOutcome<typeof review>;

// The fields of noslop's review result that the outcome reads. noslop's own schema is stricter;
// this one ignores the rest, so a field noslop adds changes nothing here.
const tokensSchema = z.object({
  input: z.number(),
  cachedInput: z.number(),
  cacheWrite: z.number(),
  output: z.number(),
});

const callSchema = z.object({
  adapter: z.string(),
  model: z.string().nullable(),
  tokens: tokensSchema,
});

const anchorSchema = z.object({ path: z.string(), startLine: z.number() });
const findingSchema = z.object({ title: z.string(), anchor: anchorSchema });
const failedCallSchema = z.object({ id: z.string(), reason: z.string() });
const fixCheckSchema = z.object({ findingID: z.string(), fixed: z.boolean(), reason: z.string() });
const unjudgedFixSchema = z.object({ findingID: z.string(), reason: z.string() });

const noslopResultSchema = z.object({
  head: z.string(),
  calls: z.array(callSchema),
  findings: z.array(findingSchema),
  failedCalls: z.array(failedCallSchema),
  fixChecks: z.array(fixCheckSchema).default([]),
  unjudgedFixes: z.array(unjudgedFixSchema).default([]),
});

// Reads the result that `noslop review --json` prints. A finding, a fix noslop judged not fixed and
// a fix it could not judge each leave the pull request's noslop check open, so each asks for
// changes. A failed model call leaves the review partial, so the review fails and runs again.
export function readNoslopResult(exit: ProcessExit): ReviewOutcome {
  const parsed = noslopResultSchema.safeParse(parseJSONText(exit.stdout));

  if (!parsed.success) {
    return {
      result: {
        outcome: 'failed',
        value: { reason: buildUnreadReason(exit, z.prettifyError(parsed.error)) },
      },
    };
  }

  const result = parsed.data;
  const usage = { kind: 'reported', models: collectModelUsage(result.calls), cost: null } as const;

  // noslop prints its result before its reporters run, and exits 1 when one fails, so a readable
  // result with a failed exit is a review that noslop didn't post.
  if (exit.code !== 0) {
    return {
      result: {
        outcome: 'failed',
        value: {
          reason: `noslop exited ${exit.code} after its review of ${result.head}. Its last error line: ${getLastErrorLine(exit)}`,
        },
      },
      usage,
    };
  }

  if (result.failedCalls.length > 0) {
    const reasons = result.failedCalls.map((call) => `${call.id}: ${call.reason}`).join('; ');

    return {
      result: {
        outcome: 'failed',
        value: { reason: `noslop's review of ${result.head} is partial: ${reasons}` },
      },
      usage,
    };
  }

  const findings = collectFindings(result);

  if (findings.length > 0) {
    return {
      result: { outcome: 'changes-requested', value: { head: result.head, findings } },
      usage,
    };
  }

  return { result: { outcome: 'passed', value: { head: result.head } }, usage };
}

function parseJSONText(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function buildUnreadReason(exit: ProcessExit, problem: string): string {
  return `noslop exited ${exit.code} with no review result it could read (${problem}). Its last error line: ${getLastErrorLine(exit)}`;
}

function getLastErrorLine(exit: ProcessExit): string {
  return exit.stderr.trim().split('\n').at(-1) ?? '';
}

type NoslopResult = z.output<typeof noslopResultSchema>;

type ModelUsage = Extract<
  NonNullable<ReviewOutcome['usage']>,
  { kind: 'reported' }
>['models'][number];

// each noslop adapter's provider, as OpenTelemetry's `gen_ai.provider.name` names it
const providers: Readonly<Record<string, string>> = { codex: 'openai', claude: 'anthropic' };

// noslop counts an input token read from the cache apart from its input count, and boxxy counts it
// inside, so the input adds the two.
function collectModelUsage(calls: NoslopResult['calls']): ModelUsage[] {
  const byModel = new Map<string, ModelUsage>();

  for (const call of calls) {
    const provider = providers[call.adapter] ?? call.adapter;
    const model = call.model ?? 'unknown';
    const key = `${provider}/${model}`;
    const earlier = byModel.get(key);

    byModel.set(key, {
      provider,
      model,
      inputTokens: (earlier?.inputTokens ?? 0) + call.tokens.input + call.tokens.cachedInput,
      outputTokens: (earlier?.outputTokens ?? 0) + call.tokens.output,
      cacheReadInputTokens: (earlier?.cacheReadInputTokens ?? 0) + call.tokens.cachedInput,
      cacheWriteInputTokens: (earlier?.cacheWriteInputTokens ?? 0) + call.tokens.cacheWrite,
    });
  }

  return [...byModel.values()];
}

function collectFindings(result: NoslopResult): string[] {
  return [
    ...result.findings.map(
      (finding) => `${finding.anchor.path}:${finding.anchor.startLine} ${finding.title}`,
    ),
    ...result.fixChecks
      .filter((check) => !check.fixed)
      .map((check) => `The fix of finding ${check.findingID} does not hold: ${check.reason}`),
    ...result.unjudgedFixes.map(
      (fix) => `noslop could not judge the fix of finding ${fix.findingID}: ${fix.reason}`,
    ),
  ];
}
