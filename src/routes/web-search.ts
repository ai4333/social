import { FastifyInstance } from "fastify";

// Simple web search route using DuckDuckGo Instant Answer API (no key required)
// NOTE: This does not give full Google-style results but is enough to demo "web search" capability.
export default async function webSearchRoute(app: FastifyInstance) {
  app.get("/tools/web-search", async (req, reply) => {
    try {
      const q = (req.query as any).q as string | undefined;
      if (!q || !q.trim()) {
        return reply.code(400).send({ error: "Missing 'q' query parameter" });
      }

      const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(q)}&format=json&no_redirect=1&no_html=1`;
      const res = await fetch(url);
      if (!res.ok) {
        const text = await res.text();
        return reply.code(502).send({ error: "search_upstream_error", status: res.status, body: text });
      }

      const data = await res.json() as any;

      // Normalize into a simple list of results
      const results: Array<{ title: string; url?: string; snippet?: string }> = [];

      if (data.Heading || data.Abstract) {
        results.push({
          title: data.Heading || q,
          url: data.AbstractURL || undefined,
          snippet: data.Abstract || undefined,
        });
      }

      if (Array.isArray(data.RelatedTopics)) {
        for (const t of data.RelatedTopics) {
          if (t && typeof t === "object" && (t.Text || t.FirstURL)) {
            results.push({
              title: t.Text || t.FirstURL,
              url: t.FirstURL,
              snippet: t.Text,
            });
          }
        }
      }

      return reply.send({ query: q, results });
    } catch (err: any) {
      return reply.code(500).send({ error: "search_internal_error", message: err?.message || String(err) });
    }
  });
}
