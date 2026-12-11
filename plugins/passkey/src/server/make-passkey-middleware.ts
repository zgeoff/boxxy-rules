import type { PublicDoor } from '@boxxy/auth-oauth';

// What the middleware reads of the server's call, and the caller it sets. A call's effect is the
// scope a token needs to make it.
export interface PasskeyCall {
  readonly effect: 'read' | 'write';
  readonly request: Request;
  caller?: string;
}

export interface PasskeyRefusal {
  readonly kind: 'refused';
  readonly reason: string;
}

export type PasskeyMiddleware = <Answer>(
  call: PasskeyCall,
  next: () => Promise<Answer>,
) => Promise<Answer | PasskeyRefusal>;

// Names the owner for a call whose token the door issued to a grant he approved with his passkey,
// and refuses it when the grant holds no scope for the call's effect. A service client signs in
// with no passkey, so its call passes on, as does a call whose caller is already set.
export function makePasskeyMiddleware(door: Pick<PublicDoor, 'auth'>): PasskeyMiddleware {
  return async (call, next) => {
    const token = findBearerToken(call.request.headers.get('authorization'));

    if (call.caller !== undefined || token === null) {
      return next();
    }

    const access = await door.auth.verify(token);

    if (access?.kind !== 'oauth') {
      return next();
    }

    call.caller = 'owner';

    if (!access.scopes.includes(call.effect)) {
      return { kind: 'refused', reason: `the token holds no ${call.effect} scope` };
    }

    return next();
  };
}

function findBearerToken(authorization: string | null): string | null {
  return /^Bearer (?<token>\S+)$/iu.exec(authorization ?? '')?.groups?.['token'] ?? null;
}
