import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from '../server/app.ts';
import { connectToDatabase } from '../server/db.ts';

const { app } = createApp({ ensureConnected: connectToDatabase });

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  await connectToDatabase();
  app(req as Parameters<typeof app>[0], res as Parameters<typeof app>[1]);
}
