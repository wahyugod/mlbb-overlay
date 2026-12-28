const path = require('path');
const dotenv = require('dotenv');

// Load .env from project root first, then server/.env if present
dotenv.config({ path: path.resolve(__dirname, '..', '..', '.env') });
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const { initDatabase } = require('./config/database');
const { createApp } = require('./app');

initDatabase();

const app = createApp();
const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log(`MLBB OBS Overlay server listening on http://localhost:${PORT}`);
});
