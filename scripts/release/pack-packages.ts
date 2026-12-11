import { createHash } from 'node:crypto';
import { appendFile, mkdir, readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { $ } from 'bun';
import { z } from 'zod';

// One entry of the `packed` list that zgeoff/tools' npm-publish workflow reads. `folder` is the
// package's path in the repo, and `file` is the tarball's path under the tarballs folder.
interface PackedTarball {
  readonly folder: string;
  readonly name: string;
  readonly version: string;
  readonly file: string;
  readonly sha256: string;
}

interface PackOptions {
  // the repo root
  readonly cwd: string;

  // the folder the tarballs go in, one subfolder per package path
  readonly outDir: string;
}

const manifest = z.object({
  name: z.string(),
  version: z.string(),
  private: z.boolean().optional(),
});

// Packs each public plug-in under `plugins/` into its own folder under `outDir`, and skips a
// private one. bun packs, because it turns catalog: and workspace: ranges into exact versions,
// which npm publish ships unchanged.
export async function packPackages(options: PackOptions): Promise<PackedTarball[]> {
  const folders = await readPluginFolders(options.cwd);

  const packed: PackedTarball[] = [];

  for (const folder of folders) {
    const packageDir = join(options.cwd, folder);

    const manifestText = await readFile(join(packageDir, 'package.json'), 'utf8');

    const parsed = manifest.parse(JSON.parse(manifestText));

    if (parsed.private === true) {
      continue;
    }

    const destination = join(options.outDir, folder);

    await mkdir(destination, { recursive: true });

    await $`bun pm pack --quiet --destination ${destination}`.cwd(packageDir).quiet();

    const [tarball] = await readdir(destination);

    if (tarball === undefined) {
      throw new Error(`bun pm pack wrote no tarball for ${parsed.name}`);
    }

    const file = `${folder}/${tarball}`;

    const bytes = await readFile(join(options.outDir, file));

    const sha256 = createHash('sha256').update(bytes).digest('hex');

    packed.push({ folder, name: parsed.name, version: parsed.version, file, sha256 });
  }

  return packed;
}

async function readPluginFolders(cwd: string): Promise<string[]> {
  const entries = await readdir(join(cwd, 'plugins'), { withFileTypes: true }).catch(
    (error: unknown) => {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
        return [];
      }

      throw error;
    },
  );

  return entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => `plugins/${entry.name}`)
    .toSorted();
}

if (import.meta.main) {
  const outDir = process.env['TARBALLS'];

  if (outDir === undefined || outDir === '') {
    throw new Error('TARBALLS names no folder for the tarballs');
  }

  const packed = await packPackages({ cwd: process.cwd(), outDir });

  for (const tarball of packed) {
    process.stdout.write(`packed ${tarball.name}@${tarball.version}: ${tarball.file}\n`);
  }

  const output = process.env['GITHUB_OUTPUT'];

  if (output !== undefined && output !== '') {
    await appendFile(output, `packed=${JSON.stringify(packed)}\n`);
  }
}
