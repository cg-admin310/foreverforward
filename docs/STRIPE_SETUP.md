# Stripe Setup Guide - Forever Forward

This guide covers the complete Stripe integration setup for the Forever Forward billing system.

## Current Status

- **API Keys**: Test mode (sk_test_*) - switch to live keys for production
- **Database**: migration `043_donor_records.sql` must be in place before the donation code is deployed
- **Webhook Endpoint**: Registered at `https://foreverforward-xi.vercel.app/api/stripe/webhooks`
- **Billing Portal**: Configured

## Quick Setup Checklist

### 1. Get Your Webhook Secret

1. Go to [Stripe Dashboard > Webhooks](https://dashboard.stripe.com/webhooks)
2. Find or create the endpoint: `https://foreverforward-xi.vercel.app/api/stripe/webhooks`
3. Click on the endpoint
4. Under "Signing secret", click "Reveal" and copy the `whsec_...` value
5. Add to your environment:
   - **Local**: Update `.env.local` → `STRIPE_WEBHOOK_SECRET=whsec_your_actual_secret`
   - **Vercel**: Add to Project Settings > Environment Variables

### 2. Subscribe to Required Events

The list lives in `lib/stripe/webhook-events.ts`. The donation setup below creates
the webhook, or updates an existing one, with all of them.

### 3. Test Locally

```bash
# Install Stripe CLI
brew install stripe/stripe-cli/stripe

# Login to Stripe
stripe login

# Forward webhooks to local dev server
npm run stripe:listen

# In another terminal, run your dev server
npm run dev
```

### 4. Validate Setup

```bash
npm run validate:stripe
```

This will check:
- API key configuration
- Webhook secret
- Webhook endpoint registration
- Event subscriptions
- Billing portal configuration

## Environment Variables

### Required for Billing

| Variable | Description | Where to Get |
|----------|-------------|--------------|
| `STRIPE_SECRET_KEY` | API secret key | [API Keys](https://dashboard.stripe.com/apikeys) |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Public API key | [API Keys](https://dashboard.stripe.com/apikeys) |
| `STRIPE_WEBHOOK_SECRET` | Webhook signing secret | [Webhooks](https://dashboard.stripe.com/webhooks) |

### Vercel Deployment

Add these to Vercel Project Settings > Environment Variables:
1. `STRIPE_SECRET_KEY`
2. `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
3. `STRIPE_WEBHOOK_SECRET`

## Donations

```bash
npx tsx scripts/setup-stripe-donations.ts
```

Safe to run again. It makes one Stripe product per fund and the page where monthly
donors change their card or cancel, then prints the variables to add:

| Variable | What it does |
|----------|--------------|
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | The payment form won't open without it. It's baked in at build time, so redeploy after changing it |
| `STRIPE_FUND_PRODUCT_*` | Shows the fund's name on Stripe's records |
| `STRIPE_DONOR_PORTAL_URL` | Where `/get-involved/donate/manage` sends donors |

What happens to a gift:

1. The donor picks an amount. A `pending` row is saved, and Stripe's card fields open inside our own page
   (`components/payments/pay-form.tsx`, also used for event tickets). Card numbers never touch our server.
2. Stripe says it's paid. The row gets the real amount, name, email and billing address,
   and the database gives it a receipt number (`FF-2027-00001`, or `TEST-...` with test keys).
3. The receipt is emailed. If that fails, the gift shows as "Receipt owed" on `/donations`.
4. Each monthly renewal becomes its own gift with its own receipt.
5. Refunds and lost disputes come off the totals and the year-end statement.

Checks, cash, stock and donated goods go in at `/donations/record`. The donor list,
exports and year-end statements are at `/donations/donors`. All of it is super admin only.

## Going Live

When ready for production:

1. **Switch API Keys**:
   - Replace `sk_test_...` with `sk_live_...`
   - Replace `pk_test_...` with `pk_live_...`

2. **Create Production Webhook**:
   - Go to [Live Webhooks](https://dashboard.stripe.com/webhooks) (toggle from Test)
   - Create endpoint with same URL and events
   - Get new webhook secret for production
   - Or, with the live key set on your own machine:
     `npx tsx scripts/setup-stripe-donations.ts --live --webhook=https://YOUR-SITE/api/stripe/webhooks`
     makes the funds, the donor page and the webhook together, and registers the site for Apple Pay and Google Pay

3. **Update Vercel Environment**:
   - Add production keys to Vercel
   - Redeploy

4. **Verify**:
   - Run `npm run validate:stripe`
   - Test a small invoice

## Billing Features

### Invoice Management
- Create draft invoices with line items
- Send invoices via email with payment link
- Track payment status in real-time via webhooks
- Mark invoices as uncollectible

### Recurring Billing
- Enable monthly invoices for MSP clients
- Automatic invoice generation via Stripe subscriptions
- Update monthly amounts

### Customer Portal
- Self-service payment portal for clients
- View and pay open invoices
- Manage payment methods

### Reporting
- Monthly Revenue History
- Billing events audit trail
- CSV export

## Webhook Event Flow

```
Stripe Event → Webhook Handler → Database Update → Activity Log
                    ↓
              webhook_events table (audit)
                    ↓
              billing_events table (per invoice)
```

## Troubleshooting

### Webhook signature verification failed
- Ensure `STRIPE_WEBHOOK_SECRET` matches the endpoint's signing secret
- Check that the secret starts with `whsec_`
- Make sure you're using the correct secret for test vs live mode

### Invoice not syncing
- Check webhook_events table for errors
- Verify all invoice.* events are subscribed
- Check Vercel function logs

### Missing billing events
- Run `npm run validate:stripe` to check event subscriptions
- Add missing events in Stripe dashboard

## Support

- Stripe Docs: https://stripe.com/docs
- Stripe CLI: https://stripe.com/docs/stripe-cli
- Dashboard: https://dashboard.stripe.com
