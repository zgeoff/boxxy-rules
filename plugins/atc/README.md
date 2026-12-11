<div align="center">
  <h1>@zgeoff/boxxy-atc</h1>

  <p>
    <a href="https://www.npmjs.com/package/@zgeoff/boxxy-atc"><img src="https://img.shields.io/npm/v/@zgeoff/boxxy-atc" alt="npm version"></a>
    <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license"></a>
  </p>

  <p>
    <a href="https://github.com/zgeoff/hq/blob/main/docs/architecture/plugins.md">Documentation</a>
  </p>
</div>

**@zgeoff/boxxy-atc** sends each boxxy report, and each item hold or end a flow binds to it, to an
atc session as one atc message.

## Install

```bash
bun add @zgeoff/boxxy-atc
```

## Usage

List the plug-in in the deployment, and bind a flow's reports and facts to `atcMessage` with the
session that receives them. Name the session by the qualified ID that atc's `session.list` returns,
`<daemon>.<incarnation>.<local-id>`, because the gateway answers `no_such_session` for any other
form:

```ts
import { atcMessage, atcPlugin } from '@zgeoff/boxxy-atc';

const toLead = { via: atcMessage, settings: { session: 'home.3c9a71d2.lead' } };
```

Add the server plug-in to the server install, with atc's gateway URL and a token whose grant holds
the `message` scope:

```ts
import { atc } from '@zgeoff/boxxy-atc/server';

const atcServer = atc({ url: atcGatewayURL, token: atcMessageToken });
```

## Documentation

Read [the plug-ins doc](https://github.com/zgeoff/hq/blob/main/docs/architecture/plugins.md) for
what each message holds and how the reporter answers atc's errors.
