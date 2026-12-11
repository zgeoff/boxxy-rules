import type { FunctionResult } from '@boxxy/kit/server';
import { z } from 'zod';
import type { changedPathsStep } from '../changed-paths-step.ts';
import { buildChangedPathsResult } from './build-changed-paths-result.ts';

interface ReadOptions {
  // a read-only token for the pull request's repo
  readonly token: string;
  readonly signal: AbortSignal;
}

type Input = z.output<typeof changedPathsStep.input>;

// the fields of GitHub's answers that the function reads
export const pullRequestSchema = z.object({
  id: z.number(),
  head: z.object({ sha: z.string() }),
  changed_files: z.number(),
});

export const changedFileSchema = z.object({
  filename: z.string(),
  previous_filename: z.string().optional(),
});

const pageSize = 100;

// GitHub's files list stops at 3000 files, 30 pages of 100.
const maxPages = 30;

export async function readChangedPaths(
  input: Input,
  options: ReadOptions,
): Promise<FunctionResult<typeof changedPathsStep>> {
  const path = `/repos/${input.pullRequest.repo}/pulls/${input.pullRequest.number}`;

  const before = await readGithubJSON(path, pullRequestSchema, options);

  if (before.head.sha !== input.head) {
    return buildChangedPathsResult(input.head, before, []);
  }

  const files: z.output<typeof changedFileSchema>[] = [];

  for (let page = 1; page <= maxPages; page += 1) {
    const listed = await readGithubJSON(
      `${path}/files?per_page=${pageSize}&page=${page}`,
      z.array(changedFileSchema),
      options,
    );

    files.push(...listed);

    if (listed.length < pageSize) {
      break;
    }
  }

  // GitHub lists the files of the pull request's current head, with no head to ask for, so a read
  // after the list ends the function `failed` when a push landed while it listed.
  const after = await readGithubJSON(path, pullRequestSchema, options);

  return buildChangedPathsResult(input.head, after, files);
}

async function readGithubJSON<Schema extends z.ZodType>(
  path: string,
  schema: Schema,
  options: ReadOptions,
): Promise<z.output<Schema>> {
  const response = await fetch(`https://api.github.com${path}`, {
    headers: {
      accept: 'application/vnd.github+json',
      authorization: `Bearer ${options.token}`,
      'x-github-api-version': '2022-11-28',
      'user-agent': 'boxxy-paths',
    },
    signal: options.signal,
  });

  if (!response.ok) {
    throw new Error(`GitHub answered ${response.status} to GET ${path}`);
  }

  const body: unknown = await response.json();

  return schema.parse(body);
}
