/** Supabase's Vercel integration calls the same connection string POSTGRES_URL. */
export const databaseUrl = () => process.env.DATABASE_URL || process.env.POSTGRES_URL || "";

/**
 * Deployed on Vercel before a database is connected. The shop can be browsed from a temporary
 * in-memory copy of the starting catalogue. Nothing would be kept, so ordering, email sign-up
 * and admin sign-in stay closed.
 */
export const showcase = () => Boolean(process.env.VERCEL || process.env.LAMBDA_TASK_ROOT) && !databaseUrl();

/** Public address without a trailing slash. Vercel supplies one when SITE_URL is not set. */
export const siteUrl = () => (process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")).replace(/\/$/, "");
