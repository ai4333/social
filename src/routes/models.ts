import { FastifyInstance } from "fastify";
import { listOllamaModels } from "../lib/ollama";

export default async function modelsRoute(app: FastifyInstance) {
  app.get("/models", async (_req, reply) => {
    try {
      const models = await listOllamaModels();
      reply.send({ provider: "ollama", models });
    } catch (err: any) {
      reply.code(500).send({ error: err.message });
    }
  });
}
