import { createEnv } from "@t3-oss/env-nextjs";

import * as z from "zod";

export const env = createEnv({
  // Server-only. Reading these in browser code throws an error.
  server: {
    DATABASE_URL: z.url(),
  },
  // Must start with NEXT_PUBLIC_. These are sent to the browser.
  client: {},
  // Next.js >= 13.4.4: list only the client variables here.
  experimental__runtimeEnv: {},
  // Treat `FOO=` as missing, not as an empty string.
  emptyStringAsUndefined: true,
});
