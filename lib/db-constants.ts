/**
 * Database Connection Constants
 * 
 * Supports both connection string (for Vercel/cloud) and individual credentials (for local)
 * Priority: POSTGRES_URL > POSTGRES_PRISMA_URL > Individual credentials
 */

// Check for connection string first (Vercel Postgres, Supabase, etc.)
const connectionString = 
  process.env.POSTGRES_URL || 
  process.env.POSTGRES_PRISMA_URL || 
  process.env.DATABASE_URL ||
  process.env.DB_CONNECTION_STRING;

export const DB_CONFIG = connectionString ? {
  // Use connection string (for Vercel/cloud deployments)
  connectionString,
  // Connection pool settings
  MAX_CLIENTS: parseInt(process.env.DB_MAX_CLIENTS || '20'),
  IDLE_TIMEOUT: parseInt(process.env.DB_IDLE_TIMEOUT || '30000'),
  CONNECTION_TIMEOUT: parseInt(process.env.DB_CONNECTION_TIMEOUT || '2000'),
  // SSL settings (required for cloud databases)
  SSL: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
} : {
  // Individual credentials (for local development)
  USER: process.env.DB_USER || process.env.POSTGRES_USER || 'sujanp',
  HOST: process.env.DB_HOST || process.env.POSTGRES_HOST || 'localhost',
  DATABASE: process.env.DB_NAME || process.env.POSTGRES_DATABASE || 'landledger',
  PASSWORD: process.env.DB_PASSWORD || process.env.POSTGRES_PASSWORD || 'root123',
  PORT: parseInt(process.env.DB_PORT || process.env.POSTGRES_PORT || '5432'),
  
  // Connection pool settings
  MAX_CLIENTS: parseInt(process.env.DB_MAX_CLIENTS || '20'),
  IDLE_TIMEOUT: parseInt(process.env.DB_IDLE_TIMEOUT || '30000'),
  CONNECTION_TIMEOUT: parseInt(process.env.DB_CONNECTION_TIMEOUT || '2000'),
  
  // SSL settings (disable for local development)
  SSL: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
};

/**
 * Connection string format (for reference)
 * postgresql://USER:PASSWORD@HOST:PORT/DATABASE
 */
export const getConnectionString = () => {
  return `postgresql://${DB_CONFIG.USER}:${DB_CONFIG.PASSWORD}@${DB_CONFIG.HOST}:${DB_CONFIG.PORT}/${DB_CONFIG.DATABASE}`;
};

// AI Service Configuration
export const AI_SERVICE_CONFIG = {
  URL: process.env.AI_SERVICE_URL || 'http://localhost:5001',
  MODEL: process.env.OLLAMA_MODEL || 'gemma3n:e4b',
  ENABLED: process.env.AI_VALUATION_ENABLED !== 'false', // Enabled by default
};

