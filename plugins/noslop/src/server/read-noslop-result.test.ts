import { expect, test } from 'bun:test';
import type { ProcessExit } from '@boxxy/kit/server';
import { buildMockNoslopCall } from '../test-utils/build-mock-noslop-call.ts';
import { buildMockNoslopResult } from '../test-utils/build-mock-noslop-result.ts';
import { readNoslopResult } from './read-noslop-result.ts';

test.each<[string, ProcessExit, ReturnType<typeof readNoslopResult>]>([
  [
    'a review with no finding as passed, with each model its calls summed',
    {
      code: 0,
      stdout: buildMockNoslopResult({
        calls: [
          buildMockNoslopCall({
            adapter: 'codex',
            model: 'gpt-5.5',
            tokens: {
              input: 100,
              cachedInput: 400,
              cacheWrite: 20,
              output: 10,
            },
          }),
          buildMockNoslopCall({
            adapter: 'codex',
            model: 'gpt-5.5',
            tokens: { input: 50, cachedInput: 200, cacheWrite: 0, output: 5 },
          }),
          buildMockNoslopCall({
            adapter: 'claude',
            model: null,
            tokens: { input: 7, cachedInput: 0, cacheWrite: 3, output: 2 },
          }),
        ],
      }),
      stderr: '',
    },
    {
      result: { outcome: 'passed', value: { head: '2222222222222222222222222222222222222222' } },
      usage: {
        kind: 'reported',
        models: [
          {
            provider: 'openai',
            model: 'gpt-5.5',
            inputTokens: 750,
            outputTokens: 15,
            cacheReadInputTokens: 600,
            cacheWriteInputTokens: 20,
          },
          {
            provider: 'anthropic',
            model: 'unknown',
            inputTokens: 7,
            outputTokens: 2,
            cacheReadInputTokens: 0,
            cacheWriteInputTokens: 3,
          },
        ],
        cost: null,
      },
    },
  ],
  [
    'a finding and each fix that did not hold as changes-requested',
    {
      code: 0,
      stdout: buildMockNoslopResult({
        findings: [
          {
            id: 'aaaaaaaaaaaaaaaa',
            title: 'The boil time ignores the altitude',
            anchor: { path: 'src/boil.ts', startLine: 14, endLine: 16 },
          },
        ],
        fixesOnly: true,
        fixChecks: [
          { findingID: 'bbbbbbbbbbbbbbbb', fixed: false, reason: 'The timer still rounds down.' },
          { findingID: 'cccccccccccccccc', fixed: true, reason: 'The lid check now runs first.' },
        ],
        unjudgedFixes: [{ findingID: 'dddddddddddddddd', reason: 'The file passes the limit.' }],
      }),
      stderr: '',
    },
    {
      result: {
        outcome: 'changes-requested',
        value: {
          head: '2222222222222222222222222222222222222222',
          findings: [
            'src/boil.ts:14 The boil time ignores the altitude',
            'The fix of finding bbbbbbbbbbbbbbbb does not hold: The timer still rounds down.',
            'noslop could not judge the fix of finding dddddddddddddddd: The file passes the limit.',
          ],
        },
      },
      usage: { kind: 'reported', models: [], cost: null },
    },
  ],
  [
    'a review with a failed model call as failed',
    {
      code: 0,
      stdout: buildMockNoslopResult({
        failedCalls: [{ id: 'call-2', lenses: ['correctness'], reason: 'The model timed out.' }],
      }),
      stderr: '',
    },
    {
      result: {
        outcome: 'failed',
        value: {
          reason:
            "noslop's review of 2222222222222222222222222222222222222222 is partial: call-2: The model timed out.",
        },
      },
      usage: { kind: 'reported', models: [], cost: null },
    },
  ],
  [
    'a review that its GitHub reporter failed to post as failed',
    {
      code: 1,
      stdout: buildMockNoslopResult(),
      stderr: 'the github reporter failed: GitHub answered 502\n',
    },
    {
      result: {
        outcome: 'failed',
        value: {
          reason:
            'noslop exited 1 after its review of 2222222222222222222222222222222222222222. Its last error line: the github reporter failed: GitHub answered 502',
        },
      },
      usage: { kind: 'reported', models: [], cost: null },
    },
  ],
])('it reads %s', (_case, exit, expected) => {
  expect(readNoslopResult(exit)).toStrictEqual(expected);
});

test('it fails a run that printed no result, with its last error line and no usage', () => {
  const outcome = readNoslopResult({
    code: 1,
    stdout: '',
    stderr: 'reading the config\nerror: the App key is missing\n',
  });

  expect(outcome).toStrictEqual({
    result: {
      outcome: 'failed',
      value: { reason: expect.stringContaining('noslop exited 1') },
    },
  });
});
