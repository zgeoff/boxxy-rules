import { onTestFinished } from 'bun:test';

interface RecordedPut {
  readonly authorization: string | null;
  readonly body: unknown;
}

type PutAnswer = 'accept' | 'refuse';

interface StubBoxxyServerOptions {
  // runs while the client waits on each put, before the server answers it
  readonly onPut?: () => Promise<void>;
}

interface StubBoxxyServer {
  // the server's origin, such as `http://127.0.0.1:41234`
  readonly url: string;

  // each `versions.put` call the server got, oldest first
  readonly puts: readonly RecordedPut[];
  readonly answerPuts: (answer: PutAnswer) => void;
}

// A stand-in for boxxy's server, on a local port, that answers `versions.put` over oRPC's RPC
// protocol and any other path with 404. It accepts each put with the hash `version-1`, or refuses it
// with the contract's `version_refused`, which the CLI prints as a refusal and exits 1 on.
export function startStubBoxxyServer(options: StubBoxxyServerOptions = {}): StubBoxxyServer {
  const puts: RecordedPut[] = [];
  let answer: PutAnswer = 'accept';

  const server = Bun.serve({
    port: 0,
    hostname: '127.0.0.1',
    fetch: async (request) => {
      if (new URL(request.url).pathname !== '/rpc/versions/put') {
        return new Response('not found', { status: 404 });
      }

      const body: unknown = await request.json();

      puts.push({ authorization: request.headers.get('authorization'), body });

      await options.onPut?.();

      if (answer === 'refuse') {
        return Response.json(
          {
            json: {
              defined: true,
              code: 'version_refused',
              message: 'The commit fails the build or the check.',
              data: { next: 'boxxy check', family: 'refused' },
            },
          },
          { status: 422 },
        );
      }

      return Response.json({ json: { hash: 'version-1', manifest: {} } });
    },
  });

  onTestFinished(() => server.stop(true));

  return {
    url: server.url.origin,
    puts,
    answerPuts: (next) => {
      answer = next;
    },
  };
}
