import { FastifyInstance } from "fastify";
import { z } from "zod";
import { db, Session } from "../db/sqlite";
import { customAlphabet } from "nanoid";

const nanoid = customAlphabet("1234567890abcdefghijklmnopqrstuvwxyz", 12);

export default async function sessionsRoute(app: FastifyInstance) {
  app.get("/sessions", async (_req, reply) => {
    const rows = db.prepare("SELECT * FROM sessions ORDER BY updated_at DESC").all() as Session[];
    reply.send(rows);
  });

  app.post("/sessions", async (req, reply) => {
    const bodySchema = z.object({ title: z.string().min(1).default("New Chat") });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });

    const now = Date.now();
    const id = nanoid();
    const { title } = parsed.data;
    db.prepare("INSERT INTO sessions (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)").run(id, title, now, now);
    const row = db.prepare("SELECT * FROM sessions WHERE id = ?").get(id) as Session;
    reply.code(201).send(row);
  });

  app.patch("/sessions/:id", async (req, reply) => {
    const id = (req.params as any).id as string;
    const bodySchema = z.object({ title: z.string().min(1) });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });

    const now = Date.now();
    db.prepare("UPDATE sessions SET title = ?, updated_at = ? WHERE id = ?").run(parsed.data.title, now, id);
    const row = db.prepare("SELECT * FROM sessions WHERE id = ?").get(id) as Session | undefined;
    if (!row) return reply.code(404).send({ error: "not_found" });
    reply.send(row);
  });

  app.delete("/sessions/:id", async (req, reply) => {
    const id = (req.params as any).id as string;
    db.prepare("DELETE FROM messages WHERE session_id = ?").run(id);
    const info = db.prepare("DELETE FROM sessions WHERE id = ?").run(id);
    if (info.changes === 0) return reply.code(404).send({ error: "not_found" });
    reply.send({ ok: true });
  });
}
