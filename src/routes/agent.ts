import { FastifyInstance } from "fastify";
import { z } from "zod";
import { chatWithOllama } from "../lib/ollama";

const planSchema = z.object({
  goal: z.string().min(1),
  url: z.string().optional(),
  title: z.string().optional(),
  pageText: z.string().min(1),
  elements: z
    .array(
      z.object({
        index: z.number(),
        tag: z.string(),
        text: z.string().optional()
      })
    )
    .optional()
});

export default async function agentRoute(app: FastifyInstance) {
  app.post("/agent/plan", async (req, reply) => {
    const parsed = planSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.flatten() });
    }

    const { goal, url, title, pageText, elements } = parsed.data;

    // Lightweight web search based on the user's goal to provide live context
    let webContext = "";
    try {
      const searchUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(
        goal
      )}&format=json&no_redirect=1&no_html=1`;
      const res = await fetch(searchUrl);
      if (res.ok) {
        const data: any = await res.json();
        const snippets: string[] = [];

        if (data.AbstractText) {
          snippets.push(String(data.AbstractText));
        }

        if (Array.isArray(data.RelatedTopics)) {
          for (const t of data.RelatedTopics.slice(0, 3)) {
            if (t && typeof t === "object" && t.Text) {
              snippets.push(String(t.Text));
            }
          }
        }

        if (snippets.length > 0) {
          webContext = snippets.join(" \n- ");
        }
      }
    } catch {
      // Web search is best-effort; ignore failures and continue with local context only
    }

    const prompt = `You are a browser automation planner that controls the CURRENT browser tab.
The user goal is: "${goal}".
URL: ${url || "(unknown)"}
Title: ${title || "(none)"}

You will see TEXT from the current page, and optionally a LIST OF CLICKABLE ELEMENTS that were actually found in the DOM.
Based on this, propose a SHORT sequence of high-level actions for a browser agent to take on THIS tab, similar to how an "AI copilot" would scroll and click for the user.

Valid actions (JSON objects inside an array):
- {"type": "scroll", "direction": "down"|"up"}
- {"type": "click", "elementIndex": number}  // index into the provided elements list
  (Optionally you MAY still include a "selector" string, but elementIndex is primary.)

Selector rules (if you choose to output a selector at all):
- Prefer generic, robust selectors such as:
  - "button" (any button)
  - "a" or "a[href*=next]" or "a[href*=more]"
- DO NOT invent random looking class names like ".style-2" or "#Save_Style" or ".btn-primary" unless you explicitly see those names in the page text.
- Keep selectors as simple and generic as possible so they will likely match something.

Planning rules:
- Propose at most 5 actions.
- Prefer a few scrolls and at most 2-3 targeted clicks.
- Start with 1–2 scrolls if the goal involves exploring or scanning content.
- Avoid navigation away from the current site unless the goal clearly asks for it.

Output format:
Respond ONLY with a JSON ARRAY of action objects, no extra text, no markdown.

Page text (truncated):\n${pageText.slice(0, 1500)}\n
Web search context (may be empty, from DuckDuckGo based on the user goal):\n${webContext || "(none)"}\n

Clickable elements (if provided) look like this JSON example:
[
  { "index": 0, "tag": "BUTTON", "text": "Like" },
  { "index": 1, "tag": "A", "text": "View more" }
]

Use elementIndex values that correspond to these indexes when you create click actions.
`;

    let content = "";
    try {
      content = await chatWithOllama("llama3.1:8b", [
        { role: "system", content: "You output ONLY valid JSON. You plan browser actions given page text and a goal." },
        { role: "user", content: prompt }
      ]);
    } catch (err: any) {
      return reply.code(500).send({ error: err.message || "model_error" });
    }

    try {
      const match = content.match(/\[[\s\S]*\]/);
      const json = match ? match[0] : content;
      const actions = JSON.parse(json);
      if (!Array.isArray(actions)) throw new Error("Plan must be an array");
      return reply.send({ actions });
    } catch (err: any) {
      return reply.code(500).send({ error: "invalid_model_json", details: err.message, raw: content });
    }
  });
}
