import { createEnv } from "@t3-oss/env-nextjs";

import * as z from "zod";

export const env = createEnv({
  // Server-only. Reading these in browser code throws an error.
  server: {
    DATABASE_URL: z.url(),
    NEXTAUTH_URL: z.url(),
    NEXTAUTH_SECRET: z.string().min(32),
    GITHUB_CLIENT_ID: z.string().min(1),
    GITHUB_CLIENT_SECRET: z.string().min(1),
    OPENAI_API_KEY: z.string().min(1),
    REDIS_URL: z.url(),
    S3_ENDPOINT: z.url(),
    S3_REGION: z.string().min(1),
    S3_BUCKET: z.string().min(1),
    S3_ACCESS_KEY_ID: z.string().min(1),
    S3_SECRET_ACCESS_KEY: z.string().min(1),
  },
  // Must start with NEXT_PUBLIC_. These are sent to the browser.
  client: {},
  // Next.js >= 13.4.4: list only the client variables here.
  experimental__runtimeEnv: {},
  // Treat `FOO=` as missing, not as an empty string.
  emptyStringAsUndefined: true,
  // CI sets this for lint, types and tests. Never set it where the app really runs.
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
});
