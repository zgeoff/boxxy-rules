import { loadIdentityIssuers, verifyImpIdentity } from '@impz/client/identity';
import type { VerifiedImp } from '@impz/client/identity';
import type { Clock } from '@zgeoff/std';
import { impAuthConfigSchema } from './imp-auth-config-schema.ts';
import type { ImpAuthConfig, ImpCaller } from './imp-auth-config-schema.ts';

// What the middleware reads of the server's call, and the caller it sets.
export interface ImpAuthCall {
  readonly request: Request;
  caller?: string;
}

export interface ImpAuthRefusal {
  readonly kind: 'refused';
  readonly reason: string;
}

export type ImpAuthMiddleware = <Answer>(
  call: ImpAuthCall,
  next: () => Promise<Answer>,
) => Promise<Answer | ImpAuthRefusal>;

// Names the caller of a call whose `imp-identity` token verifies, by the configuration's entry for
// the token's issuer and imp id, and refuses a call whose token fails. Throws on a configuration
// that fails its schema or pins no trust document.
export function makeImpAuthMiddleware(
  config: ImpAuthConfig,
  clock: Pick<Clock, 'now'>,
): ImpAuthMiddleware {
  const parsed = impAuthConfigSchema.parse(config);
  const issuers = loadIdentityIssuers(parsed.issuers);

  return async (call, next) => {
    const header = call.request.headers.get('imp-identity');

    if (call.caller !== undefined || header === null) {
      return next();
    }

    const imp = await verifyImpIdentity(header, {
      issuers,
      audience: parsed.audience,
      nowSeconds: Math.floor(clock.now() / 1000),
    });

    if (imp === null) {
      return { kind: 'refused', reason: 'the imp identity token did not verify' };
    }

    const caller = findImpCaller(parsed.imps, imp);

    if (caller !== undefined) {
      call.caller = caller;
    }

    return next();
  };
}

function findImpCaller(imps: readonly ImpCaller[], imp: VerifiedImp): string | undefined {
  return imps.find((entry) => entry.issuer === imp.issuer && entry.id === imp.id)?.caller;
}
