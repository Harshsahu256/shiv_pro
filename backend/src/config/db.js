import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure .env is loaded before initializing the database connection
// Checks backend/.env first, then root .env
dotenv.config({ path: path.resolve(__dirname, '../../.env'), override: true });
if (!process.env.MONGODB_URI) {
  dotenv.config({ path: path.resolve(__dirname, '../../../.env'), override: true });
}

/**
 * Format MongoDB URI to ensure database name is specified.
 * Defaults to 'digitledger' if no database name is provided in the connection string.
 */
function resolveDatabaseUri(rawUri) {
  if (!rawUri || typeof rawUri !== 'string') {
    return 'mongodb://127.0.0.1:27017/digitledger';
  }

  let uri = rawUri.trim();

  // If URI ends with '/', append 'digitledger'
  if (uri.endsWith('/')) {
    return `${uri}digitledger`;
  }

  // Parse path before query params (e.g. mongodb+srv://host/?query)
  try {
    const questionMarkIdx = uri.indexOf('?');
    const basePart = questionMarkIdx !== -1 ? uri.substring(0, questionMarkIdx) : uri;
    const queryPart = questionMarkIdx !== -1 ? uri.substring(questionMarkIdx) : '';

    // Check if basePart ends with host without db path (e.g., .mongodb.net or .mongodb.net/)
    const lastSlashIdx = basePart.lastIndexOf('/');
    const afterProtocol = basePart.replace(/^mongodb(?:\+srv)?:\/\//, '');

    if (!afterProtocol.includes('/')) {
      // e.g. mongodb+srv://user:pass@cluster.mongodb.net
      return `${basePart}/digitledger${queryPart}`;
    }

    const pathPart = basePart.substring(lastSlashIdx + 1);
    if (!pathPart) {
      // e.g. mongodb+srv://user:pass@cluster.mongodb.net/
      return `${basePart}digitledger${queryPart}`;
    }

    return uri;
  } catch {
    return uri;
  }
}

/**
 * Safely mask credentials in MongoDB connection string for logs & health responses
 */
export function maskMongoUri(uri) {
  if (!uri) return '';
  return uri.replace(/(mongodb(?:\+srv)?:\/\/[^:]+:)[^@]+(@.+)/i, '$1*****$2');
}

const CONFIGURED_URI = resolveDatabaseUri(process.env.MONGODB_URI);
const MASKED_URI = maskMongoUri(CONFIGURED_URI);

let isConnected = false;
let connectionAttemptError = null;

/**
 * Connect to MongoDB Atlas
 */
export const connectDB = async () => {
  try {
    mongoose.set('strictQuery', true);

    const isAtlas = CONFIGURED_URI.includes('mongodb+srv://') || CONFIGURED_URI.includes('.mongodb.net');
    console.log(`[MongoDB] Initializing connection to ${isAtlas ? 'MongoDB Atlas' : 'MongoDB'}...`);

    const conn = await mongoose.connect(CONFIGURED_URI, {
      serverSelectionTimeoutMS: 10000, // 10s timeout for Atlas cluster discovery
      socketTimeoutMS: 45000,
    });

    isConnected = true;
    connectionAttemptError = null;

    console.log(`[MongoDB] Successfully connected to database: ${conn.connection.name} at ${conn.connection.host}`);
    return conn;
  } catch (error) {
    isConnected = false;
    connectionAttemptError = error.message;

    console.error('\n================================================================================');
    console.error('[MongoDB] Connection Failed');
    console.error(`Target: ${MASKED_URI}`);
    console.error(`Reason: ${error.message}`);
    console.error('Diagnostic Tips:');
    console.error('  1. Check Network Access in MongoDB Atlas (ensure your IP is whitelisted, or allow 0.0.0.0/0).');
    console.error('  2. Check Database Access in Atlas (ensure user credentials and readWrite permissions are correct).');
    console.error('  3. Ensure your Atlas cluster is active and not paused.');
    console.error('================================================================================\n');

    return null;
  }
};

mongoose.connection.on('connected', () => {
  isConnected = true;
  connectionAttemptError = null;
});

mongoose.connection.on('disconnected', () => {
  isConnected = false;
  console.warn('[MongoDB] Disconnected from database instance.');
});

mongoose.connection.on('error', (err) => {
  isConnected = false;
  connectionAttemptError = err.message;
  console.error('[MongoDB] Runtime error:', err.message);
});

export const getDBStatus = () => {
  return {
    isConnected,
    readyState: mongoose.connection.readyState,
    readyStateText:
      ['disconnected', 'connected', 'connecting', 'disconnecting'][mongoose.connection.readyState] || 'unknown',
    uri: MASKED_URI, // Masked: never expose credentials
    databaseName: mongoose.connection.name || 'digitledger',
    error: connectionAttemptError,
  };
};

export const closeDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    isConnected = false;
  }
};
