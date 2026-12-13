import 'dotenv/config';
import { initDb } from './db/database.js';
import { createApp } from './app.js';

const PORT = process.env.PORT || 5000;
const DB_PATH = process.env.DB_PATH || './data/events.sqlite';

const db = initDb(DB_PATH);
const app = createApp(db);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});