/**
 * Sets up a Stripe account for donations. Safe to run again.
 *
 *   npx tsx scripts/setup-stripe-donations.ts                      test keys in .env.local
 *   npx tsx scripts/setup-stripe-donations.ts --webhook=https://…  also makes the webhook
 *
 * It makes one product per fund, and the page where monthly donors change
 * their card or cancel. Then it prints the lines to add to .env.local or Vercel.
 * With live keys it stops unless you add --live.
 */
import Stripe from "stripe";
import * as dotenv from "dotenv";
import { resolve } from "path";
import { DONATION_FUNDS } from "../lib/constants";
import { WEBHOOK_EVENTS } from "../lib/stripe/webhook-events";

dotenv.config({ path: resolve(__dirname, "../.env.local"), quiet: true });
const key = process.env.STRIPE_SECRET_KEY ?? "";
const webhook = process.argv.find((a) => a.startsWith("--webhook="))?.slice(10);
const SITE = "https://www.4everforward.net";

async function main() {
  if (!/^(sk|rk)_(test|live)_/.test(key)) throw new Error("STRIPE_SECRET_KEY isn't set");
  if (key.includes("_live_") && !process.argv.includes("--live")) throw new Error("These are live keys. Add --live if you mean it.");
  const stripe = new Stripe(key);
  const lines: string[] = [];

  const products = await stripe.products.list({ active: true, limit: 100 }).autoPagingToArray({ limit: 1000 });
  for (const fund of DONATION_FUNDS) {
    const product =
      products.find((p) => p.metadata.fund === fund.id) ??
      (await stripe.products.create({
        name: `Gift: ${fund.label}`,
        description: "A gift to Forever Forward Foundation, a 501(c)(3) public charity, EIN 87-0944016.",
        metadata: { fund: fund.id },
      }));
    lines.push(`STRIPE_FUND_PRODUCT_${fund.id.toUpperCase().replace(/-/g, "_")}=${product.id}`);
  }

  const portals = await stripe.billingPortal.configurations.list({ active: true, limit: 100 });
  const settings = {
    business_profile: { headline: "Your monthly gift to Forever Forward", privacy_policy_url: `${SITE}/privacy`, terms_of_service_url: `${SITE}/terms` },
    default_return_url: `${SITE}/get-involved/donate`,
    features: {
      customer_update: { enabled: true, allowed_updates: ["name", "email", "address", "phone"] },
      invoice_history: { enabled: true },
      payment_method_update: { enabled: true },
      subscription_cancel: { enabled: true, mode: "at_period_end" },
    },
    login_page: { enabled: true },
    metadata: { use: "donors" },
  } satisfies Stripe.BillingPortal.ConfigurationCreateParams;
  const old = portals.data.find((p) => p.metadata?.use === "donors");
  const portal = old ? await stripe.billingPortal.configurations.update(old.id, settings) : await stripe.billingPortal.configurations.create(settings);
  lines.push(`STRIPE_DONOR_PORTAL_URL=${portal.login_page.url}`);

  if (webhook) {
    // Apple Pay and Google Pay only show on a site Stripe knows.
    await stripe.paymentMethodDomains.create({ domain_name: new URL(webhook).hostname });
    const hooks = await stripe.webhookEndpoints.list({ limit: 100 });
    const hook = hooks.data.find((h) => h.url === webhook);
    if (hook) {
      await stripe.webhookEndpoints.update(hook.id, { enabled_events: [...WEBHOOK_EVENTS] });
      lines.push("# The webhook was already there. Its events are up to date and its secret is unchanged.");
    } else {
      const made = await stripe.webhookEndpoints.create({ url: webhook, enabled_events: [...WEBHOOK_EVENTS], api_version: Stripe.API_VERSION as Stripe.WebhookEndpointCreateParams.ApiVersion, description: "Forever Forward website" });
      lines.push(`STRIPE_WEBHOOK_SECRET=${made.secret}`);
    }
  }
  console.log(`\n${key.includes("_live_") ? "LIVE" : "TEST"} mode. Add these:\n\n${lines.join("\n")}\n`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
