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

export function makePasskeyMiddleware(door: Pick<PublicDoor, 'verifyToken'>): PasskeyMiddleware {
  return async (call, next) => {
    const token = findBearerToken(call.request.headers.get('authorization'));

    if (call.caller !== undefined || token === null) {
      return next();
    }

    const access = await door.verifyToken(token);

    if (access?.kind !== 'passkey') {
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
