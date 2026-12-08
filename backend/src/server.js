import dotenv from 'dotenv';
import app from './app.js';
import { connectDB, closeDB } from './config/db.js';

import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env'), override: true });

const PORT = parseInt(process.env.PORT || '5000', 10);
const HOST = '0.0.0.0';

async function bootstrap() {
  console.log('--------------------------------------------------');
  console.log('🚀 Starting DigitLedger Backend Server...');
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`Port: ${PORT}`);
  console.log('--------------------------------------------------');

  // Attempt connection to MongoDB
  await connectDB();

  const server = app.listen(PORT, HOST, () => {
    console.log(`✅ DigitLedger Backend is listening at http://${HOST}:${PORT}`);
    console.log(`📊 Health Check: http://localhost:${PORT}/api/health`);
    console.log(`📁 Records API:  http://localhost:${PORT}/api/records`);
    console.log(`📈 Summary API:  http://localhost:${PORT}/api/summary`);
  });

  // Graceful shutdown handlers
  const shutdown = async (signal) => {
    console.log(`\nReceived ${signal}. Shutting down server gracefully...`);
    server.close(async () => {
      console.log('HTTP server closed.');
      await closeDB();
      console.log('MongoDB connection closed.');
      process.exit(0);
    });

    setTimeout(() => {
      console.error('Could not close connections in time, forcefully shutting down');
      process.exit(1);
    }, 5000);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('Fatal backend bootstrap error:', err);
  process.exit(1);
});
