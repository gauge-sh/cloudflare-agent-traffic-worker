# Gauge Agent Traffic Worker

Forward minimal HTTP request metadata from a Cloudflare-proxied hostname to
[Gauge](https://withgauge.com/#agents). The Worker passes every request and
response through unchanged, then sends the metadata asynchronously so log
delivery does not add latency to the response.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https%3A%2F%2Fgithub.com%2Fgauge-sh%2Fcloudflare-agent-traffic-worker)

## Setup

1. Create a Cloudflare source in [Gauge](https://agents.withgauge.com) and save its endpoint and one-time secret.
2. Use **Deploy to Cloudflare** and enter those values for
   `ALG_AGENT_TRAFFIC_ENDPOINT` and `ALG_AGENT_TRAFFIC_SECRET`.
3. In **Workers & Pages**, open the deployed Worker, then add a route under
   **Settings → Domains & Routes** for the proxied hostname you want to analyze,
   such as `docs.example.com/*`.
4. Request a page on that hostname and check the source status in ALG.

## Data sent

The Worker sends the request timestamp, user agent, host, path (without the
query string), connecting IP, country, response status, and response byte
count. It does not send request or response bodies, cookies, query parameters,
or arbitrary headers. ALG retains the connecting IP only for recognized
coding-agent user agents.

## Local development

Copy `.dev.vars.example` to `.dev.vars`, replace both values, then run:

```sh
npm install
npm run dev
```
