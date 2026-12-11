import { expect, test } from 'bun:test';
import { createTempDir, writeTreeFiles } from '@zgeoff/testing/fs';
import { packPackages } from './pack-packages.ts';

function setupTest() {
  const repo = createTempDir('pack-packages-repo');
  const tarballs = createTempDir('pack-packages-tarballs');

  return {
    writeFiles: (files: Record<string, string>) => writeTreeFiles(repo.path, files),
    pack: () => packPackages({ cwd: repo.path, outDir: tarballs.path }),
  };
}

test('it packs a public plug-in and lists its tarball with its digest', async () => {
  const ctx = setupTest();

  await ctx.writeFiles({
    'plugins/paths/package.json': JSON.stringify({
      name: '@example/boxxy-paths',
      version: '0.1.0',
    }),
    'plugins/paths/index.ts': 'export const paths = [];\n',
  });

  const packed = await ctx.pack();

  expect(packed).toStrictEqual([
    {
      folder: 'plugins/paths',
      name: '@example/boxxy-paths',
      version: '0.1.0',
      file: 'plugins/paths/example-boxxy-paths-0.1.0.tgz',
      sha256: expect.stringMatching(/^[0-9a-f]{64}$/u),
    },
  ]);
});

test('it skips a private plug-in', async () => {
  const ctx = setupTest();

  await ctx.writeFiles({
    'plugins/scratch/package.json': JSON.stringify({
      name: 'scratch',
      version: '0.0.0',
      private: true,
    }),
  });

  const packed = await ctx.pack();

  expect(packed).toStrictEqual([]);
});

test('it packs nothing when the repo has no plug-ins', async () => {
  const ctx = setupTest();

  await ctx.writeFiles({ 'package.json': JSON.stringify({ name: 'root', private: true }) });

  const packed = await ctx.pack();

  expect(packed).toStrictEqual([]);
});
