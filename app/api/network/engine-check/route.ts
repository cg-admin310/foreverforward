import Anthropic from "@anthropic-ai/sdk";
import { getOptionalStaffUser } from "@/lib/auth";
import { ENGINE_MODEL, engineEnabled } from "@/lib/network/engine";
import { authorizeOrg, getOrgBySlug } from "@/lib/network/access";

export const dynamic = "force-dynamic";

const HOST_SLUG = "forever-forward";

/**
 * Staff only. Makes one tiny call to the lesson engine's model and says in
 * plain words whether rewriting works on this deployment, and if not, why.
 * Never returns the key itself.
 */
export async function GET() {
  // Staff, or an admin of the Forever Forward member site.
  const host = await getOrgBySlug(HOST_SLUG);
  const allowed = (await getOptionalStaffUser()) || (host && (await authorizeOrg(host.id, "admin")));
  if (!allowed) {
    return Response.json(
      { error: "Not allowed", fix: "Sign in first with a staff account, or an admin of the Forever Forward member site." },
      { status: 403 }
    );
  }

  const base = { model: ENGINE_MODEL, deployment: process.env.VERCEL_URL ?? "local" };
  if (!engineEnabled()) {
    return Response.json({
      ...base,
      ok: false,
      problem: "no_key",
      fix: "ANTHROPIC_API_KEY isn't set for this deployment. In Vercel, add it to the Production environment, then redeploy (new values only reach new deployments).",
    });
  }

  try {
    const res = await new Anthropic().messages.create({
      model: ENGINE_MODEL,
      max_tokens: 64,
      output_config: { effort: "low" },
      messages: [{ role: "user", content: "Reply with the single word: ready" }],
    });
    return Response.json({ ...base, ok: true, stop_reason: res.stop_reason });
  } catch (error) {
    if (!(error instanceof Anthropic.APIError)) {
      return Response.json({ ...base, ok: false, problem: "network", detail: String(error) });
    }
    const detail = error.message;
    const problem =
      error instanceof Anthropic.AuthenticationError
        ? "key_rejected"
        : error instanceof Anthropic.PermissionDeniedError
          ? "no_permission"
          : error instanceof Anthropic.NotFoundError
            ? "model_not_available"
            : error instanceof Anthropic.RateLimitError
              ? "rate_limited"
              : /credit|billing|balance/i.test(detail)
                ? "no_credit"
                : "api_error";
    const fixes: Record<string, string> = {
      key_rejected: "The key in Vercel isn't valid (typo, extra space, or it was revoked). Make a new key in the Claude Console and replace it in Vercel, then redeploy.",
      no_permission: "The key works but its workspace isn't allowed to use this model. Check the key's workspace in the Claude Console.",
      model_not_available: `This key's account can't use ${ENGINE_MODEL}. Check the account in the Claude Console.`,
      rate_limited: "The account hit a rate or spend limit. Check limits in the Claude Console.",
      no_credit: "The account is out of credit. Add credit under Billing in the Claude Console.",
      api_error: "The Claude API turned the request down. The detail below says why.",
    };
    return Response.json({ ...base, ok: false, problem, status: error.status, fix: fixes[problem], detail });
  }
}
