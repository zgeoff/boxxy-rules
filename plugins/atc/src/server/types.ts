import type { connectGateway } from '@atcx/client/gateway';

// atc's fleet API through the gateway
export type Fleet = ReturnType<typeof connectGateway>;

// what `session.get` answers for one session at one turn
export type SessionAnswer = Awaited<ReturnType<Fleet['session']['get']>>;
