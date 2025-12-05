import dotenv from 'dotenv';

dotenv.config();

interface EnvConfig {
  PORT: number;
  API_KEY: string;
  JWT_SECRET: string;
  OAUTH_CLIENT_ID: string;
  OAUTH_CLIENT_SECRET: string;
  OAUTH_CALLBACK_URL: string;
  NODE_ENV: string;
}

const requiredEnvVars = [
  'PORT',
  'API_KEY',
  'JWT_SECRET',
  'OAUTH_CLIENT_ID',
  'OAUTH_CLIENT_SECRET',
  'OAUTH_CALLBACK_URL',
] as const;

function validateEnv(): EnvConfig {
  const missing: string[] = [];

  for (const envVar of requiredEnvVars) {
    if (!process.env[envVar]) {
      missing.push(envVar);
    }
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}\n` +
        'Please check your .env file and ensure all required variables are set.'
    );
  }

  const port = parseInt(process.env.PORT || '3000', 10);
  if (isNaN(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be a valid number between 1 and 65535');
  }

  return {
    PORT: port,
    API_KEY: process.env.API_KEY!,
    JWT_SECRET: process.env.JWT_SECRET!,
    OAUTH_CLIENT_ID: process.env.OAUTH_CLIENT_ID!,
    OAUTH_CLIENT_SECRET: process.env.OAUTH_CLIENT_SECRET!,
    OAUTH_CALLBACK_URL: process.env.OAUTH_CALLBACK_URL!,
    NODE_ENV: process.env.NODE_ENV || 'development',
  };
}

export const env = validateEnv();

