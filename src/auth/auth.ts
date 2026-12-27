import { betterAuth } from 'better-auth'
import { phoneNumber } from 'better-auth/plugins'
import { createAuthDatabase } from '../db'
import { authOrigin, requireRuntimeEnv } from '../runtime-env'
import { checkVerification, startVerification } from '../twilio/verify'

function createAuth() {
  const baseURL = authOrigin()

  return betterAuth({
    database: createAuthDatabase(),
    secret: requireRuntimeEnv('BETTER_AUTH_SECRET'),
    baseURL,
    trustedOrigins: [baseURL],
    plugins: [
      phoneNumber({
        // Twilio Verify generates and sends the OTP; the `code` Better Auth would
        // generate is intentionally unused.
        sendOTP: async ({ phoneNumber: to }) => {
          await startVerification(to)
        },
        // Delegate validation to Twilio Verify instead of Better Auth's internal
        // code comparison.
        verifyOTP: async ({ phoneNumber: to, code }) => {
          const { status } = await checkVerification(to, code)
          return status === 'approved'
        },
        signUpOnVerification: {
          getTempEmail: (to) => `${to.replace(/[^0-9]/g, '')}@phone.invalid`,
        },
      }),
    ],
  })
}

type AuthInstance = ReturnType<typeof createAuth>

let authInstance: AuthInstance | null = null

/** Lazily initialized after runtime env is available. */
export function getAuth(): AuthInstance {
  authInstance ??= createAuth()
  return authInstance
}

export type { AuthInstance }
