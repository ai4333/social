import { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { db } from '../db/sqlite';
import { authenticate } from '../lib/auth';
import { formatISO } from 'date-fns';

// Schema for business plan
export const businessPlanSchema = z.object({
  id: z.string().uuid().optional(),
  userId: z.string().uuid(),
  title: z.string(),
  description: z.string().optional(),
  sections: z.record(z.any()).default({}),
  createdAt: z.string().datetime().default(() => formatISO(new Date())),
  updatedAt: z.string().datetime().default(() => formatISO(new Date())),
});

export async function plannerRoutes(fastify: FastifyInstance) {
  // Create or update a business plan
  fastify.post<{ Body: Omit<z.infer<typeof businessPlanSchema>, 'userId' | 'createdAt' | 'updatedAt'> }>(
    '/planner',
    { preValidation: [authenticate] },
    async (request: FastifyRequest & { user?: { id: string } }, reply) => {
      const plan = businessPlanSchema.parse({
        ...request.body,
        userId: request.user?.id,
      });

      if (plan.id) {
        // Update existing plan
        const result = await db
          .prepare(
            'UPDATE business_plans SET title = ?, description = ?, sections = ?, updatedAt = ? WHERE id = ? AND userId = ? RETURNING *'
          )
          .get(
            plan.title,
            plan.description,
            JSON.stringify(plan.sections),
            new Date().toISOString(),
            plan.id,
            plan.userId
          );
        return result;
      } else {
        // Create new plan
        const result = await db
          .prepare(
            'INSERT INTO business_plans (id, userId, title, description, sections, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING *'
          )
          .get(
            crypto.randomUUID(),
            plan.userId,
            plan.title,
            plan.description,
            JSON.stringify(plan.sections || {}),
            plan.createdAt,
            plan.updatedAt
          );
        return result;
      }
    }
  );

  // Get all plans for user
  fastify.get('/plans', { preValidation: [authenticate] }, async (request: FastifyRequest & { user?: { id: string } }) => {
    return db
      .prepare('SELECT * FROM business_plans WHERE userId = ?')
      .all(request.user?.id);
  });

  // Get single plan
  fastify.get<{ Params: { id: string } }>(
    '/plans/:id',
    { preValidation: [authenticate] },
    async (request: FastifyRequest<{ Params: { id: string } }> & { user?: { id: string } }) => {
      return db
        .prepare('SELECT * FROM business_plans WHERE id = ? AND userId = ?')
        .get(request.params.id, request.user?.id);
    }
  );

  // Delete plan
  fastify.delete<{ Params: { id: string } }>(
    '/plans/:id',
    { preValidation: [authenticate] },
    async (request: FastifyRequest<{ Params: { id: string } }> & { user?: { id: string } }) => {
      return db
        .prepare('DELETE FROM business_plans WHERE id = ? AND userId = ?')
        .run(request.params.id, request.user?.id);
    }
  );

  // AI Generate plan content
  fastify.post<{ Body: { prompt: string; section: string } }>(
    '/planner/generate',
    { preValidation: [authenticate] },
    async (request, reply) => {
      // This will call the AI to generate content
      // You'll need to implement the AI integration
      const { prompt, section } = request.body;
      
      // Example response - replace with actual AI call
      return {
        section,
        content: `AI-generated content for ${section} based on: ${prompt}`,
        generatedAt: new Date().toISOString()
      };
    }
  );
}
