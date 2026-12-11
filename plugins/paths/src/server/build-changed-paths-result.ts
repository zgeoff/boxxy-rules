import type { FunctionResult } from '@boxxy/kit/server';
import type { changedPathsStep } from '../changed-paths-step.ts';
import type { ChangedFile, PullRequestReading } from './types.ts';

// GitHub's comparison lists at most 300 files, and the pull request counts every file it changed,
// so a count above the files listed means GitHub cut the list short.
export function buildChangedPathsResult(
  head: string,
  pullRequest: PullRequestReading,
  files: readonly ChangedFile[],
): FunctionResult<typeof changedPathsStep> {
  const touched = [`github:pull_request:${pullRequest.id}`];

  if (pullRequest.head.sha !== head) {
    return {
      outcome: 'failed',
      value: { reason: `The pull request's head is ${pullRequest.head.sha}, not ${head}.` },
      touched,
    };
  }

  const paths = files.flatMap((file) =>
    file.previous_filename === undefined
      ? [file.filename]
      : [file.previous_filename, file.filename],
  );

  return {
    outcome: 'listed',
    value: { head, paths, truncated: pullRequest.changed_files > files.length },
    touched,
  };
}
