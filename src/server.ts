import Fastify from "fastify";
import cors from "@fastify/cors";
import fastifyStatic from "@fastify/static";
import fastifyWebsocket from "@fastify/websocket";
import path from "path";
import { config } from "dotenv";
config();

import healthRoute from "./routes/health";
import modelsRoute from "./routes/models";
import chatRoute from "./routes/chat";
import sessionsRoute from "./routes/sessions";
import messagesRoute from "./routes/messages";
import profileRoute from "./routes/profile";
import optimizeRoute from "./routes/optimize";
import agentRoute from "./routes/agent";
import webSearchRoute from "./routes/web-search";

const app = Fastify({ logger: true });

app.register(cors, { origin: true });
app.register(fastifyWebsocket);

// Serve static frontend from /public
const publicDir = path.join(__dirname, "..", "public");
app.register(fastifyStatic, { root: publicDir, prefix: "/" });

// API routes
app.register(healthRoute);
app.register(modelsRoute);
app.register(chatRoute);
app.register(sessionsRoute);
app.register(messagesRoute);
app.register(profileRoute);
app.register(optimizeRoute);
app.register(agentRoute);
app.register(webSearchRoute);

const PORT = Number(process.env.PORT || 8787);

app
  .listen({ port: PORT, host: "0.0.0.0" })
  .then(() => app.log.info(`Server listening on http://localhost:${PORT}`))
  .catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
