import { FastifyInstance } from "fastify";
import { z } from "zod";
import { chatWithOllama, ChatMessage } from "../lib/ollama";

const bodySchema = z.object({
  model: z.string().default("llama3.1:8b"),
  sessionId: z.string().optional(),
  messages: z.array(
    z.object({
      role: z.enum(["system", "user", "assistant"]),
      content: z.string()
    })
  )
});

export default async function chatRoute(app: FastifyInstance) {
  app.post("/chat", async (req, reply) => {
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      reply.code(400).send({ error: parsed.error.flatten() });
      return;
    }

    const { model, messages } = parsed.data as { model: string; messages: ChatMessage[]; sessionId?: string };

    try {
      const content = await chatWithOllama(model, messages);
      reply.send({ role: "assistant", content });
    } catch (err: any) {
      reply.code(500).send({ error: err.message });
    }
  });
}
