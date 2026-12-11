import { afterEach } from 'bun:test';
import {
  atcGatewayHandlers,
  resetAtcGateway,
} from '@zgeoff/boxxy-atc/test-utils/atc-gateway-handlers';
import { githubHandlers, resetGithub } from '@zgeoff/boxxy-paths/test-utils/github-handlers';
import { createTestNetwork } from '@zgeoff/testing/fetch';

// The one mock network of the test process, which the test preload lists, so every test file gets
// it. A request that no handler matches fails the test. A test adds its own handler with
// `network.use`, and the reset after the test removes it.
export const network = createTestNetwork({ handlers: [...githubHandlers, ...atcGatewayHandlers] });
afterEach(resetGithub);
afterEach(resetAtcGateway);
