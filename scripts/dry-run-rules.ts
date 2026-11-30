// Prints where each open item stands now and where it would stand under a rules file, through the
// boxxy server's owner listener, and writes nothing. Run as: bun scripts/dry-run-rules.ts [file]
//
// The owner listener has no route, so the script forwards a free local port to the boxxy service
// through SSH, runs `boxxy rules dry-run` against it, and closes the forward. No forward outlives
// the script:
// - On a normal exit, an error or a signal it can catch, the script stops ssh itself.
// - ssh runs `cat` on the host with its stdin piped from this script, so when the script dies by
//   SIGKILL, the pipe closes, `cat` ends, and ssh exits once its last forwarded request ends.
// - `timeout` kills ssh after MAX_FORWARD, even when a forwarded request never ends.
// - ssh opens its own connection, never a shared ControlMaster one that would keep the forward.
// - `setsid` puts `timeout` and ssh in their own process group, so a stop that has to force it
//   kills ssh too, not only `timeout`.

const HOST = 'root@geoffcloud';
const SERVICE_PORT = 8090;
const MAX_FORWARD = '15m';
const READY_LINE = 'forward-ready';
const READY_TIMEOUT_MS = 20_000;
const HEALTH_TIMEOUT_MS = 2_000;
const STOP_TIMEOUT_MS = 3_000;

type Forward = Bun.Subprocess<'pipe', 'pipe', 'inherit'>;

const file = process.argv[2] ?? 'rules.yaml';
let forward: Forward | null = null;
let isStopping = false;

for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
  process.on(signal, async () => {
    isStopping = true;
    await stopForward(forward);
    process.exit(130);
  });
}

let exitCode = 1;

try {
  const serviceIP = await readServiceIP();
  const localPort = findFreePort();

  forward = startForward({ localPort, serviceIP });
  await waitForForward({ forward, localPort });

  if (forward.exitCode !== null) {
    throw new Error(`the SSH forward to ${HOST} exited with code ${forward.exitCode}`);
  }

  if (!isStopping) {
    const dryRun = Bun.spawn(['boxxy', 'rules', 'dry-run', '--', file], {
      env: { ...process.env, BOXXY_URL: `http://127.0.0.1:${localPort}` },
      stdio: ['ignore', 'inherit', 'inherit'],
    });

    exitCode = await dryRun.exited;
  }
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

// ssh starts the remote command only after it binds every forward, and ExitOnForwardFailure makes
// it exit when a bind fails, so the ready line proves that this ssh owns the local port.
function startForward({ localPort, serviceIP }: { localPort: number; serviceIP: string }): Forward {
  return Bun.spawn(
    [
      'setsid',
      'timeout',
      '--kill-after=5s',
      MAX_FORWARD,
      'ssh',
      '-o', 'BatchMode=yes',
      '-o', 'ExitOnForwardFailure=yes',
      '-o', 'ServerAliveInterval=15',
      '-o', 'ControlMaster=no',
      '-o', 'ControlPath=none',
      '-o', 'ClearAllForwardings=no',
      '-L', `127.0.0.1:${localPort}:${serviceIP}:${SERVICE_PORT}`,
      HOST,
      `echo ${READY_LINE}; exec cat`,
    ],
    { stdio: ['pipe', 'pipe', 'inherit'] },
  );
}

async function waitForForward({ forward, localPort }: { forward: Forward; localPort: number }) {
  const deadline = Date.now() + READY_TIMEOUT_MS;
  const isReady = await Promise.race([
    readReadyLine(forward),
    Bun.sleep(READY_TIMEOUT_MS).then(() => false),
  ]);

  if (!isReady) {
    throw new Error(`the SSH forward to ${HOST} did not start: ssh exited with code ${forward.exitCode}`);
  }

  while (Date.now() < deadline && !isStopping) {
    if (forward.exitCode !== null) {
      throw new Error(`the SSH forward to ${HOST} exited with code ${forward.exitCode}`);
    }

    if (await isHealthy(localPort)) {
      return;
    }

    await Bun.sleep(250);
  }

  if (!isStopping) {
    throw new Error(`the owner listener did not answer within ${READY_TIMEOUT_MS / 1000} seconds`);
  }
}

async function readReadyLine(forward: Forward): Promise<boolean> {
  const decoder = new TextDecoder();
  let output = '';

  for await (const chunk of forward.stdout) {
    output += decoder.decode(chunk, { stream: true });

    if (output.includes(READY_LINE)) {
      return true;
    }
  }

  return false;
}

async function isHealthy(localPort: number): Promise<boolean> {
  return fetch(`http://127.0.0.1:${localPort}/healthz`, { signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS) }).then(
    (response) => response.ok,
    () => false,
  );
}

async function stopForward(forward: Forward | null) {
  if (forward === null || forward.exitCode !== null) {
    return;
  }

  forward.stdin.end();
  forward.kill('SIGTERM');

  const isStopped = await Promise.race([
    forward.exited.then(() => true),
    Bun.sleep(STOP_TIMEOUT_MS).then(() => false),
  ]);

  if (!isStopped) {
    process.kill(-forward.pid, 'SIGKILL');
    await forward.exited;
  }
}
