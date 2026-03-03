import { FastifyInstance } from "fastify";
import { z } from "zod";
import { ensureProfile, saveProfile } from "../profile/store";

export default async function profileRoute(app: FastifyInstance) {
  app.get("/profile", async (_req, reply) => {
    const p = ensureProfile();
    reply.send(p);
  });

  app.post("/profile/tone", async (req, reply) => {
    const body = z.object({ tone: z.enum(["motivational", "sarcastic", "chill", "serious"]) }).safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: body.error.flatten() });
    const p = ensureProfile();
    p.tone = body.data.tone;
    saveProfile(p);
    reply.send(p);
  });

  app.post("/profile/goal", async (req, reply) => {
    const body = z.object({ text: z.string().min(1) }).safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: body.error.flatten() });
    const p = ensureProfile();
    if (!p.goals.includes(body.data.text)) p.goals.push(body.data.text);
    saveProfile(p);
    reply.send(p);
  });

  app.post("/profile/progress", async (req, reply) => {
    const body = z.object({ text: z.string().min(1) }).safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: body.error.flatten() });
    const p = ensureProfile();
    p.progress.unshift({ text: body.data.text, ts: Date.now() });
    p.progress = p.progress.slice(0, 50);
    saveProfile(p);
    reply.send(p);
  });

  // Set a custom style text (dataset/instructions to influence tone/emotion)
  app.post("/profile/style", async (req, reply) => {
    const body = z.object({ style_text: z.string().optional().default("") }).safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: body.error.flatten() });
    const p = ensureProfile();
    p.style_text = body.data.style_text || "";
    saveProfile(p);
    reply.send(p);
  });
}
