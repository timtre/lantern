export async function register() {
  // Node.js only (not the Edge runtime). No keys (e.g. in CI): no tracing.
  if (
    // eslint-disable-next-line turbo/no-undeclared-env-vars -- set by Next.js itself, not by the shell
    process.env.NEXT_RUNTIME === "nodejs" &&
    process.env.LANGFUSE_PUBLIC_KEY
  ) {
    await import("./instrumentation-node");
  }
}
