import { HttpResponse, http } from 'msw';
import type { ChangedFile, PullRequestReading } from '../server/types.ts';

export const githubAPIURL = 'https://api.github.com';

// GitHub's own limit on a comparison's files list
const maxListedFiles = 300;

interface FakePullRequest {
  // `owner/name`
  readonly repo: string;
  readonly number: number;
  readonly id: number;
  readonly base: string;
  readonly head: string;

  // the files the pull request changed at its head
  readonly files: readonly ChangedFile[];
}

// by `owner/name#number`
const pullRequests = new Map<string, FakePullRequest>();

// by `owner/name:base...head`
const comparisons = new Map<string, readonly ChangedFile[]>();

// each repo's default branch, by `owner/name`
const defaultBranches = new Map<string, string>();

// A small GitHub that answers the pull request and comparison reads of the changed-paths function,
// and the repo reads of the atc worker, from the pull requests and repos a test seeds.
export const githubHandlers = [
  http.get(`${githubAPIURL}/repos/:owner/:name`, (info) => {
    const repo = `${String(info.params['owner'])}/${String(info.params['name'])}`;
    const defaultBranch = defaultBranches.get(repo);

    if (defaultBranch === undefined) {
      return HttpResponse.json({ message: 'Not Found' }, { status: 404 });
    }

    return HttpResponse.json({ full_name: repo, default_branch: defaultBranch });
  }),
  http.get(`${githubAPIURL}/repos/:owner/:name/compare/:basehead`, (info) => {
    const repo = `${String(info.params['owner'])}/${String(info.params['name'])}`;
    const files = comparisons.get(`${repo}:${String(info.params['basehead'])}`);

    if (files === undefined) {
      return HttpResponse.json({ message: 'Not Found' }, { status: 404 });
    }

    return HttpResponse.json<{ files: ChangedFile[] }>({ files: files.slice(0, maxListedFiles) });
  }),
  http.get(`${githubAPIURL}/repos/:owner/:name/pulls/:number`, (info) => {
    const owner = String(info.params['owner']);
    const name = String(info.params['name']);
    const pullRequest = pullRequests.get(`${owner}/${name}#${String(info.params['number'])}`);

    if (pullRequest === undefined) {
      return HttpResponse.json({ message: 'Not Found' }, { status: 404 });
    }

    return HttpResponse.json<PullRequestReading>({
      id: pullRequest.id,
      base: { sha: pullRequest.base },
      head: { sha: pullRequest.head },
      changed_files: pullRequest.files.length,
    });
  }),
];

export function seedPullRequest(pullRequest: FakePullRequest): void {
  pullRequests.set(`${pullRequest.repo}#${pullRequest.number}`, pullRequest);

  comparisons.set(
    `${pullRequest.repo}:${pullRequest.base}...${pullRequest.head}`,
    pullRequest.files,
  );
}

interface FakeRepo {
  // `owner/name`
  readonly repo: string;
  readonly defaultBranch: string;
}

export function seedRepo(repo: FakeRepo): void {
  defaultBranches.set(repo.repo, repo.defaultBranch);
}

export function resetGithub(): void {
  pullRequests.clear();
  comparisons.clear();
  defaultBranches.clear();
}
