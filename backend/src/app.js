import express from 'express';
import cors from 'cors';
import { errorHandler } from './middleware/errorHandler.js';

export function createApp(db) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    db.prepare('SELECT 1').get();
    res.status(200).json({ status: 'ok', database: 'connected' });
  });

  app.use(errorHandler);

  return app;
}