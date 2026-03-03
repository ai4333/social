import { config } from "dotenv";
import { fetch } from "undici";
config();

const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export async function chatWithOllama(model: string, messages: ChatMessage[], stream = false): Promise<string> {
  const res = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model, messages, stream })
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Ollama error (${res.status}): ${text}`);
  }

  const data = (await res.json()) as any;
  // Non-streaming response shape: { message: { role, content }, done: true, ... }
  return data?.message?.content ?? "";
}

export async function listOllamaModels(): Promise<string[]> {
  const res = await fetch(`${OLLAMA_URL}/api/tags`);
  if (!res.ok) {
    throw new Error(`Failed to list models from Ollama (${res.status})`);
  }
  const data = (await res.json()) as any;
  // { models: [ { name: "llama3.1:8b", ... }, ... ] }
  return (data?.models ?? []).map((m: any) => m.name);
}
