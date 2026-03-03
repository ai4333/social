import { FastifyRequest } from 'fastify';
import { verify } from 'jsonwebtoken';

declare module 'fastify' {
  interface FastifyRequest {
    user?: {
      id: string;
      email: string;
    };
  }
}

export async function authenticate(request: FastifyRequest) {
  const authHeader = request.headers.authorization;
  if (!authHeader) {
    throw new Error('No authorization header');
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    throw new Error('No token provided');
  }

  try {
    const decoded = verify(token, process.env.JWT_SECRET || 'your-secret-key') as { userId: string; email: string };
    request.user = {
      id: decoded.userId,
      email: decoded.email,
    };
  } catch (err) {
    throw new Error('Invalid token');
  }
}
