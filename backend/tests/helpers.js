import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { initDb } from '../src/db/database.js';
import { createApp } from '../src/app.js';

export function createTestContext() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'event-booking-test-'));
  const dbPath = path.join(tempDir, 'test.sqlite');
  const db = initDb(dbPath);
  const app = createApp(db);

  const cleanup = () => {
    db.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  };

  return { app, db, dbPath, cleanup };
}