import config from '@zgeoff/oxfmt-config';
import { defineConfig } from 'oxfmt';

export default defineConfig({
  ...config,
  ignorePatterns: [
    ...config.ignorePatterns,

    // the hook stub that repo-sync delivers
    '.claude/hooks/**',
    'docs/decisions/**',
    'docs/design/**',

    // prompt templates and the parts they are assembled from, whose wrapping the agents read as is
    'deployment/prompts/**',
    'deployment/parts/**',

    // the consumer glue that `pepys build` writes, which its `--check` compares byte for byte
    'plugins/*/src/generated/**',
  ],
});
