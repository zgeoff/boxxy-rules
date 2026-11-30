// Prints where each open item stands now and where it would stand under a rules file, through the
// boxxy server's owner listener, and writes nothing. Run as: bun scripts/dry-run-rules.ts [file]
//
// The owner listener has no route, so the script forwards a free local port to the boxxy service
// through SSH, runs `boxxy rules dry-run` against it, and closes the forward. ssh runs `cat` on the
// host with its stdin piped from this script, so when this script exits for any reason, even
// SIGKILL, the pipe closes, `cat` ends, and ssh exits with it. No forward outlives the script.

const HOST = 'root@geoffcloud';
const SERVICE_PORT = 8090;
const READY_TIMEOUT_MS = 20_000;
const STOP_TIMEOUT_MS = 3_000;

const file = process.argv[2] ?? 'rules.yaml';
const serviceIP = await readServiceIP();
const localPort = findFreePort();
const forward = startForward({ localPort, serviceIP });

for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
  process.on(signal, async () => {
    await stopForward(forward);
    process.exit(130);
  });
}

let exitCode = 1;

try {
  await waitForListener({ forward, localPort });
  const dryRun = Bun.spawn(['boxxy', 'rules', 'dry-run', file], {
    env: { ...process.env, BOXXY_URL: `http://127.0.0.1:${localPort}` },
    stdio: ['ignore', 'inherit', 'inherit'],
  });
  exitCode = await dryRun.exited;
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
} finally {
  await stopForward(forward);
}

process.exit(exitCode);

async function readServiceIP(): Promise<string> {
  const read = Bun.spawn(
    ['ssh', '-o', 'BatchMode=yes', HOST, 'k3s kubectl -n boxxy get svc boxxy -o jsonpath={.spec.clusterIP}'],
    { stdio: ['ignore', 'pipe', 'inherit'] },
  );
  const serviceIP = (await new Response(read.stdout).text()).trim();

  if ((await read.exited) !== 0 || serviceIP === '') {
    throw new Error(`could not read the boxxy service's cluster IP from ${HOST}`);
  }

  return serviceIP;
}

function findFreePort(): number {
  const probe = Bun.listen({ hostname: '127.0.0.1', port: 0, socket: { data() {} } });
  const { port } = probe;

  probe.stop(true);

  return port;
}

function startForward({ localPort, serviceIP }: { localPort: number; serviceIP: string }) {
  return Bun.spawn(
    [
      'ssh',
      '-o', 'BatchMode=yes',
      '-o', 'ExitOnForwardFailure=yes',
      '-o', 'ServerAliveInterval=15',
      '-L', `127.0.0.1:${localPort}:${serviceIP}:${SERVICE_PORT}`,
      HOST,
      'cat',
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] },
  );
}

async function waitForListener({ forward, localPort }: { forward: Bun.Subprocess; localPort: number }) {
  const deadline = Date.now() + READY_TIMEOUT_MS;

  while (Date.now() < deadline) {
    if (forward.exitCode !== null) {
      throw new Error(`the SSH forward to ${HOST} exited with code ${forward.exitCode}`);
    }

    const healthy = await fetch(`http://127.0.0.1:${localPort}/healthz`).then(
      (response) => response.ok,
      () => false,
    );

    if (healthy) {
      return;
    }

    await Bun.sleep(250);
  }

  throw new Error(`the owner listener did not answer within ${READY_TIMEOUT_MS / 1000} seconds`);
}

async function stopForward(forward: Bun.Subprocess<'pipe', 'ignore', 'inherit'>) {
  if (forward.exitCode !== null) {
    return;
  }

  forward.stdin.end();
  forward.kill('SIGTERM');

  const stopped = await Promise.race([forward.exited.then(() => true), Bun.sleep(STOP_TIMEOUT_MS).then(() => false)]);

  if (!stopped) {
    forward.kill('SIGKILL');
    await forward.exited;
  }
}
