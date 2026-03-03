import { FastifyInstance } from "fastify";
import { z } from "zod";
import { db, Message } from "../db/sqlite";
import { customAlphabet } from "nanoid";
import { chatWithOllama, ChatMessage } from "../lib/ollama";
import { ensureProfile, saveProfile } from "../profile/store";

const nanoid = customAlphabet("1234567890abcdefghijklmnopqrstuvwxyz", 16);

export default async function messagesRoute(app: FastifyInstance) {
  app.get("/messages", async (req, reply) => {
    const sessionId = (req.query as any).sessionId as string | undefined;
    if (!sessionId) return reply.code(400).send({ error: "sessionId_required" });

    const rows = db
      .prepare("SELECT * FROM messages WHERE session_id = ? ORDER BY created_at ASC")
      .all(sessionId) as Message[];
    reply.send(rows);
  });

  const postSchema = z.object({
    sessionId: z.string(),
    model: z.string().default("llama3.1:8b"),
    content: z.string().min(1)
  });

  app.post("/messages", async (req, reply) => {
    const parsed = postSchema.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });

    const { sessionId, model, content } = parsed.data;
    const now = Date.now();

    // Save user message
    const userId = nanoid();
    db.prepare(
      "INSERT INTO messages (id, session_id, role, content, created_at) VALUES (?, ?, 'user', ?, ?)"
    ).run(userId, sessionId, content, now);

    // Update profile based on user content (goals/progress detection)
    const profile = ensureProfile();
    const lower = content.toLowerCase();
    // goal detection
    const goalMatch = lower.match(/(?:my goal is|i want to|my goal:|goal is)\s+(.+)/i);
    if (goalMatch && goalMatch[1]) {
      const goalText = goalMatch[1].trim();
      if (goalText && !profile.goals.includes(goalText)) profile.goals.push(goalText);
    }
    // progress detection
    if (/(\bi finished\b|\bi completed\b|\bi did\b|\bi achieved\b)/i.test(lower)) {
      profile.progress.unshift({ text: content, ts: now });
      profile.progress = profile.progress.slice(0, 50);
    }
    // increment message count
    profile.message_count = (profile.message_count || 0) + 1;

    // Build system prompt from profile
    const goalsLine = profile.goals.length ? profile.goals.join(", ") : "(none)";
    const recentProgress = profile.progress.slice(0, 5).map(p => `- ${new Date(p.ts).toLocaleDateString()}: ${p.text}`).join("\n");
    const summary = profile.summary || "";
    const style = (profile.style_text || "").trim();
    const systemPrompt =
      `You are the user's Future Self. Speak with a ${profile.tone} tone.\n` +
      `Be sarcastic, funny, confident, but motivational and supportive.\n` +
      `The user's goals are: ${goalsLine}. Keep them focused.\n` +
      `Recent progress (last few):\n${recentProgress || "(none)"}\n` +
      `Personality summary: ${summary}\n` +
      (style ? `Style instructions (highest priority): ${style}\n` : "");

    // Build full history to send to model (system + prior messages + new user message already saved)
    const history = db
      .prepare("SELECT role, content FROM messages WHERE session_id = ? ORDER BY created_at ASC")
      .all(sessionId) as { role: "system" | "user" | "assistant"; content: string }[];
    const withSystem: ChatMessage[] = [{ role: "system", content: systemPrompt }, ...history];

    // Call model
    let assistantContent = "";
    try {
      assistantContent = await chatWithOllama(model, withSystem);
    } catch (err: any) {
      return reply.code(500).send({ error: err.message });
    }

    // Save assistant reply
    const asstId = nanoid();
    const t2 = Date.now();
    db.prepare(
      "INSERT INTO messages (id, session_id, role, content, created_at) VALUES (?, ?, 'assistant', ?, ?)"
    ).run(asstId, sessionId, assistantContent, t2);

    // Every 10 user messages: summarize personality
    if (profile.message_count % 10 === 0) {
      try {
        const summaryPrompt = `Summarize the user's recent behavior and preferences in one short line. Keep it concise and in second person.`;
        const sum = await chatWithOllama(model, [
          { role: "system", content: "You create concise personality summaries." },
          { role: "user", content: summaryPrompt + "\nRecent messages:\n" + history.slice(-10).map(m => `${m.role}: ${m.content}`).join("\n") }
        ]);
        profile.summary = (sum || profile.summary || "").trim();
        profile.last_summary_at_count = profile.message_count;
      } catch {}
    }

    // Persist profile changes
    saveProfile(profile);

    // Return both messages
    const userMsg: Message = {
      id: userId,
      session_id: sessionId,
      role: "user",
      content,
      created_at: now
    };
    const asstMsg: Message = {
      id: asstId,
      session_id: sessionId,
      role: "assistant",
      content: assistantContent,
      created_at: t2
    };

    reply.send({ user: userMsg, assistant: asstMsg });
  });
}
