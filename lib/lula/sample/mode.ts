import "server-only";

/**
 * Test mode: pretend rewards, orders, gifts and educators, kept in this
 * computer's memory. It takes LULA_SAMPLE=1 AND a database address on this
 * computer AND not being on Vercel, so it can't come on by accident on the
 * real site.
 */
export const SAMPLE = process.env.LULA_SAMPLE === "1" && !process.env.VERCEL && /^http:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
/** Test mode only: the cookie that pretends somebody signed in. */
export const SAMPLE_SIGNED_IN = "lula_sample_in";
