import { createApp } from '../server/app.js';
import { connectToDatabase } from '../server/db.js';

const { app } = createApp({ ensureConnected: connectToDatabase });

export default app;
