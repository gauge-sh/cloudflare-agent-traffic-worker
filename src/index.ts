interface Env {
  ALG_AGENT_TRAFFIC_ENDPOINT: string;
  ALG_AGENT_TRAFFIC_SECRET: string;
}

export interface AgentTrafficEvent {
  EdgeStartTimestamp: string;
  ClientRequestUserAgent: string;
  ClientRequestPath: string;
  ClientRequestHost: string;
  ClientIP: string;
  EdgeResponseStatus: number;
  EdgeResponseBytes: number;
  ClientCountry: string;
}

export function eventFrom(
  request: Request,
  response: Response,
): AgentTrafficEvent {
  const url = new URL(request.url);
  const contentLength = Number(response.headers.get("content-length"));
  const country =
    request.cf && "country" in request.cf && typeof request.cf.country === "string"
      ? request.cf.country
      : "";

  return {
    EdgeStartTimestamp: new Date().toISOString(),
    ClientRequestUserAgent: request.headers.get("user-agent") ?? "",
    // Query strings can contain credentials or other sensitive values. The
    // path is sufficient for resource-level traffic analysis.
    ClientRequestPath: url.pathname,
    ClientRequestHost: url.hostname,
    ClientIP: request.headers.get("cf-connecting-ip") ?? "",
    EdgeResponseStatus: response.status,
    EdgeResponseBytes: Number.isFinite(contentLength) ? contentLength : 0,
    ClientCountry: country,
  };
}

async function forwardEvent(
  endpoint: string,
  secret: string,
  event: AgentTrafficEvent,
): Promise<void> {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(event),
  });

  if (!response.ok) {
    throw new Error(`ALG log drain returned ${response.status}`);
  }
}

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext,
  ): Promise<Response> {
    ctx.passThroughOnException();
    const response = await fetch(request);

    ctx.waitUntil(
      forwardEvent(
        env.ALG_AGENT_TRAFFIC_ENDPOINT,
        env.ALG_AGENT_TRAFFIC_SECRET,
        eventFrom(request, response),
      ).catch((error: unknown) => {
        console.error(
          "Failed to forward request metadata to ALG",
          error instanceof Error ? error.message : "Unknown error",
        );
      }),
    );

    return response;
  },
} satisfies ExportedHandler<Env>;
