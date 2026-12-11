import { FLEET_CONTRACT } from '@atcx/contract';
import { implement } from '@orpc/server';
import { RPCHandler } from '@orpc/server/fetch';
import { HttpResponse, http } from 'msw';

export const atcGatewayURL = 'https://atc-gateway.example.test';

interface FakeGrant {
  readonly token: string;

  // atc's fleet scopes, such as `message`
  readonly scopes: readonly string[];
}

interface SentMessage {
  readonly session: string;
  readonly text: string;
  readonly idempotencyKey: string;
}

// by token
const grants = new Map<string, FakeGrant>();

// the names of the live sessions
const sessions = new Set<string>();

// every message the gateway posted, in order
export const sentMessages: SentMessage[] = [];
const fleet = implement(FLEET_CONTRACT).$context<{ readonly grant: FakeGrant }>();

const message = fleet.session.message.handler((call) => {
  if (!call.context.grant.scopes.includes('message')) {
    throw call.errors.insufficient_scope({ message: 'the grant lacks the message scope' });
  }

  if (!sessions.has(call.input.session)) {
    throw call.errors.no_such_session({ message: `no session ${call.input.session}` });
  }

  const index = sentMessages.findIndex(
    (sent) =>
      sent.session === call.input.session && sent.idempotencyKey === call.input.idempotencyKey,
  );

  if (index === -1) {
    sentMessages.push({
      session: call.input.session,
      text: call.input.text,
      idempotencyKey: call.input.idempotencyKey,
    });

    return { message: `message-${sentMessages.length}`, status: 'delivered' as const };
  }

  return { message: `message-${index + 1}`, status: 'delivered' as const };
});

const rpc = new RPCHandler({ session: { message } });

// A small atc gateway that answers `session.message` through atc's own fleet contract, for the
// grants and sessions a test seeds. It posts one message per session and idempotency key.
export const atcGatewayHandlers = [
  http.post(`${atcGatewayURL}/rpc/*`, async (info) => {
    const request = info.request;
    const token = request.headers.get('authorization')?.replace(/^Bearer /u, '');
    const grant = token === undefined ? undefined : grants.get(token);

    if (grant === undefined) {
      return new HttpResponse(null, { status: 401, headers: { 'www-authenticate': 'Bearer' } });
    }

    const handled = await rpc.handle(request, { prefix: '/rpc', context: { grant } });

    return handled.matched ? handled.response : HttpResponse.json(null, { status: 404 });
  }),
];

export function seedAtcGrant(grant: FakeGrant): void {
  grants.set(grant.token, grant);
}

export function seedAtcSession(name: string): void {
  sessions.add(name);
}

export function resetAtcGateway(): void {
  grants.clear();
  sessions.clear();

  sentMessages.length = 0;
}
