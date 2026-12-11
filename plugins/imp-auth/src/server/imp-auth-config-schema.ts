import { z } from 'zod';

// The caller the passkey door names, which no imp may take.
const ownerCaller = 'owner';

// a caller's name, which may never be the owner's
const callerSchema = z
  .string()
  .min(1)
  .refine((caller) => caller !== ownerCaller, { message: 'an imp never names the owner' });

// An imp, listed by the issuer that signs its tokens and its id, never by its name: impz frees a
// name when it destroys the imp.
const impCallerSchema = z.strictObject({
  issuer: z.string().min(1),
  id: z.string().min(1),
  caller: callerSchema,
});

// the server install's configuration of the middleware
export const impAuthConfigSchema = z.strictObject({
  // boxxy's host, as the broker in each imp sends calls to it
  audience: z.string().min(1),

  // one `impz identity jwks` document for each impd whose imps may call
  issuers: z.array(z.unknown()),
  imps: z.array(impCallerSchema),
});

export type ImpAuthConfig = z.input<typeof impAuthConfigSchema>;

export type ImpCaller = z.output<typeof impCallerSchema>;
