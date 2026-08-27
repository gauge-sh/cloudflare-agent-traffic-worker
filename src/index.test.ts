import { describe, expect, it, vi } from "vitest";
import { eventFrom } from "./index";

describe("eventFrom", () => {
  it("maps request and response metadata to the ALG Cloudflare schema", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-08-26T12:34:56Z"));
    const request = new Request("https://docs.example.com/guide?q=agent", {
      headers: {
        "cf-connecting-ip": "203.0.113.42",
        "user-agent": "claude-code/1.0",
      },
    });
    Object.defineProperty(request, "cf", { value: { country: "US" } });
    const response = new Response(null, {
      status: 200,
      headers: { "content-length": "1420" },
    });

    expect(eventFrom(request, response)).toEqual({
      EdgeStartTimestamp: "2026-08-26T12:34:56.000Z",
      ClientRequestUserAgent: "claude-code/1.0",
      ClientRequestPath: "/guide",
      ClientRequestHost: "docs.example.com",
      ClientIP: "203.0.113.42",
      EdgeResponseStatus: 200,
      EdgeResponseBytes: 1420,
      ClientCountry: "US",
    });
    vi.useRealTimers();
  });

  it("does not forward potentially sensitive query strings", () => {
    const event = eventFrom(
      new Request("https://docs.example.com/guide?token=secret&email=a%40b.com"),
      new Response(null, { status: 200 }),
    );

    expect(event.ClientRequestPath).toBe("/guide");
    expect(JSON.stringify(event)).not.toContain("token");
    expect(JSON.stringify(event)).not.toContain("secret");
    expect(JSON.stringify(event)).not.toContain("email");
  });

  it("uses safe defaults when optional metadata is unavailable", () => {
    const event = eventFrom(
      new Request("https://example.com/"),
      new Response(null, { status: 204 }),
    );

    expect(event.ClientIP).toBe("");
    expect(event.ClientCountry).toBe("");
    expect(event.EdgeResponseBytes).toBe(0);
  });
});
