const required = ['MONGODB_URI', 'JWT_SECRET'];

export function validateEnvironment() {
  for (const key of required) {
    if (!process.env[key]) throw new Error(`Missing required environment variable: ${key}`);
  }
  if (process.env.JWT_SECRET.length < 64) {
    throw new Error('JWT_SECRET must contain at least 64 characters. Generate a random secret.');
  }
  if (!process.env.CLIENT_URL) throw new Error('CLIENT_URL must contain at least one trusted frontend origin.');
  if (process.env.SMTP_PORT && !['465', '587', '2525'].includes(process.env.SMTP_PORT)) throw new Error('SMTP_PORT should usually be 465, 587, or 2525.');
  if (process.env.ADMIN_BOOTSTRAP_SECRET && process.env.ADMIN_BOOTSTRAP_SECRET.length < 32) throw new Error('ADMIN_BOOTSTRAP_SECRET must contain at least 32 characters.');
}

export const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',').map((origin) => origin.trim()).filter(Boolean);
