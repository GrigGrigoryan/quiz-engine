/** Fail at boot rather than on the first request that needs the value. */
export function validateEnv(env: Record<string, unknown>): Record<string, unknown> {
  if (!env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not set. Copy .env.example to .env and fill it in.');
  }
  return env;
}
