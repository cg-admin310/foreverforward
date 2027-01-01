/** Sign-in cookies travel only over https. A local test database is on http. */
export const cookieOptions = { secure: (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").startsWith("https:"), sameSite: "lax" as const, path: "/" };
