import { expect, test } from 'bun:test';
import { startStubBoxxyServer } from './start-stub-boxxy-server.ts';

test('it accepts a put with the version-1 hash, and records its token and body', async () => {
  const server = startStubBoxxyServer();

  const response = await fetch(`${server.url}/rpc/versions/put`, {
    method: 'POST',
    headers: { authorization: 'Bearer deploy-token-1', 'content-type': 'application/json' },
    body: JSON.stringify({ json: { commit: 'abc123', files: {} } }),
  });

  const body: unknown = await response.json();

  expect({ status: response.status, body }).toStrictEqual({
    status: 200,
    body: { json: { hash: 'version-1', manifest: {} } },
  });

  expect(server.puts).toStrictEqual([
    {
      authorization: 'Bearer deploy-token-1',
      body: { json: { commit: 'abc123', files: {} } },
    },
  ]);
});

test("it refuses a put with the contract's version_refused once told to refuse", async () => {
  const server = startStubBoxxyServer();

  server.answerPuts('refuse');

  const response = await fetch(`${server.url}/rpc/versions/put`, {
    method: 'POST',
    body: JSON.stringify({ json: { commit: 'abc123', files: {} } }),
  });

  const body: unknown = await response.json();

  expect({ status: response.status, body }).toStrictEqual({
    status: 422,
    body: {
      json: {
        defined: true,
        code: 'version_refused',
        message: 'The commit fails the build or the check.',
        data: { next: 'boxxy check', family: 'refused' },
      },
    },
  });
});

test('it runs the onPut hook before it answers a put', async () => {
  const events: string[] = [];

  const server = startStubBoxxyServer({
    onPut: () => {
      events.push('onPut');

      return Promise.resolve();
    },
  });

  const response = await fetch(`${server.url}/rpc/versions/put`, {
    method: 'POST',
    body: JSON.stringify({ json: { commit: 'abc123', files: {} } }),
  });

  await response.body?.cancel();

  events.push('answered');

  expect(events).toStrictEqual(['onPut', 'answered']);
});

test('it answers 404 on any other path', async () => {
  const server = startStubBoxxyServer();

  const response = await fetch(server.url);

  await response.body?.cancel();

  expect(response.status).toBe(404);
});
