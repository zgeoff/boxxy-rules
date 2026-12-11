import { HttpResponse, http } from 'msw';
import type { ChangedFile, PullRequestReading } from '../server/types.ts';

export const githubAPIURL = 'https://api.github.com';

// GitHub's own limit on a pull request's files list
const maxListedFiles = 3000;

// A small GitHub that answers the pull request and files reads of the changed-paths function from the pull requests a
// test seeds. The order is deliberate: the files route goes before the pull request route, which
// would match it too.
export const githubHandlers = [
  http.get(`${githubAPIURL}/repos/:owner/:name/pulls/:number/files`, (info) => {
    const pullRequest = findPullRequest(info.params);

    if (pullRequest === undefined) {
      return HttpResponse.json({ message: 'Not Found' }, { status: 404 });
    }

    const url = new URL(info.request.url);

    const perPage = Number(url.searchParams.get('per_page') ?? '30');
    const page = Number(url.searchParams.get('page') ?? '1');
    const listed = pullRequest.files.slice(0, maxListedFiles);

    return HttpResponse.json<ChangedFile[]>(listed.slice((page - 1) * perPage, page * perPage));
  }),
  http.get(`${githubAPIURL}/repos/:owner/:name/pulls/:number`, (info) => {
    const pullRequest = findPullRequest(info.params);

    if (pullRequest === undefined) {
      return HttpResponse.json({ message: 'Not Found' }, { status: 404 });
    }

    return HttpResponse.json<PullRequestReading>({
      id: pullRequest.id,
      head: { sha: pullRequest.head },
      changed_files: pullRequest.files.length,
    });
  }),
];

interface FakePullRequest {
  // `owner/name`
  readonly repo: string;
  readonly number: number;
  readonly id: number;
  readonly head: string;
  readonly files: readonly ChangedFile[];
}

// by `owner/name#number`
const pullRequests = new Map<string, FakePullRequest>();

function findPullRequest(
  params: Readonly<Record<string, string | readonly string[] | undefined>>,
): FakePullRequest | undefined {
  const owner = String(params['owner']);
  const name = String(params['name']);

  return pullRequests.get(`${owner}/${name}#${String(params['number'])}`);
}

export function seedPullRequest(pullRequest: FakePullRequest): void {
  pullRequests.set(`${pullRequest.repo}#${pullRequest.number}`, pullRequest);
}

export function resetGithub(): void {
  pullRequests.clear();
}
