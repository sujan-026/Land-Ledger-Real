import { Pool } from 'pg';
import { DB_CONFIG } from './db-constants';

// Database configuration using constants
// Support both connection string (for Vercel/cloud) and individual credentials (for local)
const pool = new Pool(
  'connectionString' in DB_CONFIG
    ? {
        connectionString: DB_CONFIG.connectionString,
        ssl: DB_CONFIG.SSL,
        max: DB_CONFIG.MAX_CLIENTS,
        idleTimeoutMillis: DB_CONFIG.IDLE_TIMEOUT,
        connectionTimeoutMillis: DB_CONFIG.CONNECTION_TIMEOUT,
      }
    : {
        user: DB_CONFIG.USER,
        host: DB_CONFIG.HOST,
        database: DB_CONFIG.DATABASE,
        password: DB_CONFIG.PASSWORD,
        port: DB_CONFIG.PORT,
        ssl: DB_CONFIG.SSL,
        max: DB_CONFIG.MAX_CLIENTS,
        idleTimeoutMillis: DB_CONFIG.IDLE_TIMEOUT,
        connectionTimeoutMillis: DB_CONFIG.CONNECTION_TIMEOUT,
      }
);

// Test database connection
export const testConnection = async () => {
  try {
    const client = await pool.connect();
    console.log('✅ Database connected successfully');
    client.release();
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    return false;
  }
};

// Execute query with error handling
export const query = async (text: string, params?: any[]) => {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log('Executed query', { text, duration, rows: res.rowCount });
    return res;
  } catch (error) {
    console.error('Database query error:', error);
    throw error;
  }
};

// Get a client from the pool
export const getClient = async () => {
  return await pool.connect();
};

export default pool;
