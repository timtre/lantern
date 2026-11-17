import { OpenTelemetry } from "@ai-sdk/otel";
import { LangfuseSpanProcessor } from "@langfuse/otel";
import { NodeTracerProvider } from "@opentelemetry/sdk-trace-node";
import { registerTelemetry } from "ai";

// Sends finished spans to Langfuse. Reads LANGFUSE_* from the env.
const tracerProvider = new NodeTracerProvider({
  spanProcessors: [new LangfuseSpanProcessor()],
});
tracerProvider.register();

// Every AI SDK call (streamText, steps, tool calls) now creates spans.
registerTelemetry(new OpenTelemetry());
