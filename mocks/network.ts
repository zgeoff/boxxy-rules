import { afterEach } from 'bun:test';
import { githubHandlers, resetGithub } from '@zgeoff/boxxy-paths/test-utils/github-handlers';
import { createTestNetwork } from '@zgeoff/testing/fetch';

// The one mock network of the test process, which the test preload lists, so every test file gets
// it. A request that no handler matches fails the test.
createTestNetwork({ handlers: [...githubHandlers] });
afterEach(resetGithub);
