import type { IdentityTrustDocument } from '@impz/client/identity';

interface TestImpClaims {
  readonly sub: string;
  readonly aud: string;
  readonly iat: number;
  readonly exp: number;
  readonly imp_name: string;
}

export interface TestImpd {
  // the document `impz identity jwks` prints for this impd
  readonly document: IdentityTrustDocument;
  readonly signToken: (claims: TestImpClaims) => Promise<string>;
}

// An impd with a fresh ES256 key, which signs imp identity tokens as the given issuer.
export async function createTestImpd(issuer: string): Promise<TestImpd> {
  const keys = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
    'sign',
    'verify',
  ]);

  const jwk = await crypto.subtle.exportKey('jwk', keys.publicKey);

  const kid = `${issuer}-key`;

  return {
    document: {
      issuer,
      keys: [
        {
          kty: 'EC',
          crv: 'P-256',
          x: jwk.x ?? '',
          y: jwk.y ?? '',
          kid,
          alg: 'ES256',
          use: 'sig',
        },
      ],
      retire: [],
    },
    signToken: async (claims) => {
      const signingInput = [
        { alg: 'ES256', typ: 'JWT', kid },
        { iss: issuer, ...claims },
      ]
        .map((part) => Buffer.from(JSON.stringify(part)).toString('base64url'))
        .join('.');

      // WebCrypto's ECDSA signature is the 64-byte r and s that a JWS signature holds.
      const signature = await crypto.subtle.sign(
        { name: 'ECDSA', hash: 'SHA-256' },
        keys.privateKey,
        new TextEncoder().encode(signingInput),
      );

      return `${signingInput}.${Buffer.from(signature).toString('base64url')}`;
    },
  };
}
