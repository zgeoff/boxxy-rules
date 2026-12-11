import { expect, test } from 'bun:test';
import { checkDeployment } from '@pepys/kit';
import { pepysPlugin } from './pepys-plugin.ts';

test("it passes pepys's deployment check", () => {
  expect(checkDeployment({ name: 'test', plugins: [pepysPlugin] }).ok).toBe(true);
});

test('it has committed glue that matches its consumer', async () => {
  const build = Bun.spawn(['bun', 'x', 'pepys', 'build', 'src/pepys-plugin.ts', '--check'], {
    cwd: new URL('..', import.meta.url).pathname,
    stdout: 'pipe',
    stderr: 'pipe',
  });

  const exitCode = await build.exited;

  const stderr = await new Response(build.stderr).text();

  expect({ exitCode, stderr }).toStrictEqual({ exitCode: 0, stderr: '' });
});
