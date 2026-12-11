<div align="center">
  <h1>@zgeoff/boxxy-imp-auth</h1>

  <p>
    <a href="https://www.npmjs.com/package/@zgeoff/boxxy-imp-auth"><img src="https://img.shields.io/npm/v/@zgeoff/boxxy-imp-auth" alt="npm version"></a>
    <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license"></a>
  </p>

  <p>
    <a href="https://github.com/zgeoff/hq/blob/main/docs/architecture/plugins.md">Documentation</a>
  </p>
</div>

**@zgeoff/boxxy-imp-auth** is boxxy server middleware that names the agent in an imp by the imp's
identity token, so the agent in the imp holds no boxxy token.

## Install

```bash
bun add @zgeoff/boxxy-imp-auth
```

## Usage

Put the middleware in the server install's list. Pin one `impz identity jwks` document for each impd
whose imps may call, and list each imp by its issuer and id. Set `audience` to the `--hosts` name of
the impz secret, stored with `--identity`, that the imps call boxxy through:

```ts
import { makeImpAuthMiddleware } from '@zgeoff/boxxy-imp-auth/server';
import { systemClock } from '@zgeoff/std';

const impAuth = makeImpAuthMiddleware(
  {
    audience: 'boxxy.imp.internal',
    issuers: [impHostJwks],
    imps: [
      { issuer: 'imp-host-a', id: '0192f3a1-7b2c-7d4e-8f10-3a5b6c7d8e9f', caller: 'lead-agent' },
    ],
  },
  systemClock,
);
```

## Documentation

Read
[the plug-ins doc](https://github.com/zgeoff/hq/blob/main/docs/architecture/plugins.md#the-doors)
for what the middleware names, refuses and passes on.
