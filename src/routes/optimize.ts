import { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { BrowserAutomation, AIAction } from '../lib/browser-automation';

// Store active automation sessions
const activeSessions = new Map<string, BrowserAutomation>();

// WebSocket connections for real-time updates
const wsConnections = new Map<string, any>();

const startSchema = z.object({
  platform: z.enum(['instagram', 'facebook', 'youtube', 'x']),
  username: z.string(),
  password: z.string(),
  goal: z.string(),
});

export default async function optimizeRoute(app: FastifyInstance) {
  // Open browser first (before credentials)
  app.post<{ Body: { platform: string } }>('/optimize/open', async (req, reply) => {
    try {
      const { platform } = req.body;
      if (!platform) {
        return reply.code(400).send({ success: false, error: 'Platform required' });
      }

      const sessionId = `opt-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      // Just open browser, don't start automation yet
      const automation = new BrowserAutomation();
      await automation.openBrowser(platform);
      
      activeSessions.set(sessionId, automation);

      return reply.send({
        success: true,
        sessionId,
        message: `Opened ${platform} in browser`
      });
    } catch (error: any) {
      return reply.code(500).send({
        success: false,
        error: error.message || 'Failed to open browser'
      });
    }
  });

  // WebSocket endpoint for real-time updates
  app.get('/optimize/ws/:sessionId', { websocket: true }, (connection, req) => {
    const sessionId = (req.params as any).sessionId;
    wsConnections.set(sessionId, connection);

    connection.socket.on('close', () => {
      wsConnections.delete(sessionId);
    });

    connection.socket.on('message', (message: Buffer) => {
      try {
        const data = JSON.parse(message.toString());
        if (data.type === 'ping') {
          connection.socket.send(JSON.stringify({ type: 'pong' }));
        }
      } catch {}
    });
  });

  // Start optimization (after credentials provided)
  app.post<{ Body: z.infer<typeof startSchema> & { sessionId?: string } }>('/optimize/start', async (req, reply) => {
    try {
      const { platform, username, password, goal, sessionId: providedSessionId } = req.body;
      
      let automation: BrowserAutomation;
      let sessionId: string;

      if (providedSessionId && activeSessions.has(providedSessionId)) {
        // Use existing session
        sessionId = providedSessionId;
        automation = activeSessions.get(providedSessionId)!;
      } else {
        // Create new session
        sessionId = `opt-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        automation = new BrowserAutomation();
        activeSessions.set(sessionId, automation);
      }
      
      // Set up action callback to send updates via WebSocket
      const callback = (action: AIAction, status: string) => {
        const ws = wsConnections.get(sessionId);
        if (ws && ws.socket && ws.socket.readyState === 1) {
          ws.socket.send(JSON.stringify({
            type: 'action',
            action,
            status,
            timestamp: new Date().toISOString()
          }));
        }
      };

      activeSessions.set(sessionId, automation);

      // Start automation in background
      automation.start(platform, { username, password }, goal, callback).catch((error) => {
        const ws = wsConnections.get(sessionId);
        if (ws && ws.socket && ws.socket.readyState === 1) {
          ws.socket.send(JSON.stringify({
            type: 'error',
            message: error.message,
            timestamp: new Date().toISOString()
          }));
        }
        activeSessions.delete(sessionId);
      });

      return reply.send({
        success: true,
        sessionId,
        message: `Started optimizing ${platform} feed`
      });
    } catch (error: any) {
      return reply.code(400).send({
        success: false,
        error: error.message || 'Invalid request'
      });
    }
  });

  // Get optimization status
  app.get<{ Params: { sessionId: string } }>('/optimize/status/:sessionId', async (req, reply) => {
    const { sessionId } = req.params;
    const automation = activeSessions.get(sessionId);
    
    if (!automation) {
      return reply.code(404).send({
        success: false,
        error: 'Session not found'
      });
    }

    return reply.send({
      success: true,
      active: true,
      sessionId
    });
  });

  // Stop optimization
  app.post<{ Params: { sessionId: string } }>('/optimize/stop/:sessionId', async (req, reply) => {
    const { sessionId } = req.params;
    const automation = activeSessions.get(sessionId);
    
    if (!automation) {
      return reply.code(404).send({
        success: false,
        error: 'Session not found'
      });
    }

    await automation.stop();
    activeSessions.delete(sessionId);
    
    const ws = wsConnections.get(sessionId);
    if (ws && ws.socket && ws.socket.readyState === 1) {
      ws.socket.send(JSON.stringify({
        type: 'stopped',
        message: 'Optimization stopped',
        timestamp: new Date().toISOString()
      }));
    }
    wsConnections.delete(sessionId);

    return reply.send({
      success: true,
      message: 'Optimization stopped'
    });
  });

  // List active sessions
  app.get('/optimize/sessions', async (req, reply) => {
    return reply.send({
      success: true,
      sessions: Array.from(activeSessions.keys())
    });
  });
}

