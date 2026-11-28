const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;

export const publicOrigin = new URL(
  process.env.APP_ORIGIN || (vercelHost ? `https://${vercelHost}` : "http://customer.localhost:5173"),
).origin;
