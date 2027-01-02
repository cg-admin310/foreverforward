import Stripe from "stripe";

// =============================================================================
// STRIPE CLIENT
// =============================================================================

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error("STRIPE_SECRET_KEY environment variable is not set");
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  typescript: true,
});

// =============================================================================
// TYPES
// =============================================================================

export interface CreateDonationCheckoutParams {
  amount: number; // in dollars
  frequency: "one_time" | "monthly";
  fund?: string; // donation designation, e.g. "father-forward"
  donorEmail?: string;
  donorName?: string;
  returnUrl: string;
  metadata?: Record<string, string>;
}

// =============================================================================
// DONATION FUNDS
// Each fund maps to a real Stripe Product so giving is sectioned per program
// in the dashboard. Product IDs come from env (test vs live mode differ).
// =============================================================================

const FUND_PRODUCT_ENV: Record<string, string | undefined> = {
  general: process.env.STRIPE_FUND_PRODUCT_GENERAL,
  tutoring: process.env.STRIPE_FUND_PRODUCT_TUTORING,
  "father-forward": process.env.STRIPE_FUND_PRODUCT_FATHER_FORWARD,
  "tech-ready-youth": process.env.STRIPE_FUND_PRODUCT_TECH_READY_YOUTH,
  "stories-from-my-future": process.env.STRIPE_FUND_PRODUCT_STORIES_FROM_MY_FUTURE,
  "making-moments": process.env.STRIPE_FUND_PRODUCT_MAKING_MOMENTS,
};

const FUND_DISPLAY: Record<string, { name: string; description: string }> = {
  general: {
    name: "General Donation",
    description:
      "Supports Forever Forward wherever the need is greatest. 501(c)(3) nonprofit, EIN 87-0944016.",
  },
  tutoring: {
    name: "LULA Fund",
    description:
      "Tutoring hours for kids in kindergarten through age 17, free for their families. 501(c)(3), EIN 87-0944016.",
  },
  "father-forward": {
    name: "Father Forward Fund",
    description:
      "Free IT career training for fathers: CompTIA Tech+ certification and career launch support. 501(c)(3), EIN 87-0944016.",
  },
  "tech-ready-youth": {
    name: "Tech-Ready Youth Fund",
    description:
      "Robotics, AI, and hands-on hardware programs for youth 16 and up. 501(c)(3), EIN 87-0944016.",
  },
  "stories-from-my-future": {
    name: "Stories from My Future Fund",
    description:
      "Kids publish AI-illustrated books and 3D-print pieces of their future. 501(c)(3), EIN 87-0944016.",
  },
  "making-moments": {
    name: "Making Moments Fund",
    description:
      "Free family events: movie nights, dad outings, and family takeovers. 501(c)(3), EIN 87-0944016.",
  },
};

export function resolveFund(fund?: string): string {
  return fund && fund in FUND_DISPLAY ? fund : "general";
}

export interface CreateInvoiceParams {
  customerId: string;
  items: {
    description: string;
    amount: number; // in dollars
    quantity?: number;
  }[];
  dueDate?: Date;
  autoSend?: boolean;
  metadata?: Record<string, string>;
}

export interface CreateCustomerParams {
  email: string;
  name: string;
  metadata?: Record<string, string>;
}

// =============================================================================
// DONATION CHECKOUT
// =============================================================================

/**
 * Creates a Stripe Checkout session for donations
 * Supports both one-time and recurring (monthly) donations
 */
export async function createDonationCheckout(
  params: CreateDonationCheckoutParams
): Promise<{ sessionId: string; clientSecret: string }> {
  const { amount, frequency, donorEmail, donorName, returnUrl, metadata } = params;

  // Resolve the fund (defaults to general) so every dollar is attributable.
  const fund = resolveFund(params.fund);
  const fundProduct = FUND_PRODUCT_ENV[fund];
  const display = FUND_DISPLAY[fund];

  // Convert dollars to cents
  const amountInCents = Math.round(amount * 100);

  // Price data: use the fund's real Stripe Product when configured so the
  // dashboard sections revenue per program; fall back to inline product_data.
  const basePrice: Stripe.Checkout.SessionCreateParams.LineItem.PriceData = fundProduct
    ? {
        currency: "usd",
        product: fundProduct,
        unit_amount: amountInCents,
      }
    : {
        currency: "usd",
        product_data: {
          name: frequency === "monthly" ? `${display.name} (Monthly)` : display.name,
          description: display.description,
          metadata: { fund },
        },
        unit_amount: amountInCents,
      };

  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [
    {
      price_data:
        frequency === "monthly"
          ? { ...basePrice, recurring: { interval: "month" } }
          : basePrice,
      quantity: 1,
    },
  ];

  const sessionParams: Stripe.Checkout.SessionCreateParams = {
    mode: frequency === "monthly" ? "subscription" : "payment",
    line_items: lineItems,
    ui_mode: "custom",
    return_url: returnUrl,
    // No borrowing to give, and nothing that sends the donor off to another site's checkout.
    excluded_payment_method_types: ["affirm", "afterpay_clearpay", "amazon_pay", "klarna", "zip"],
    // Stripe's Link wallet brings Klarna and a cash-back ad with it.
    wallet_options: { link: { display: "never" } },
    // Collect billing address for tax receipts
    billing_address_collection: "required",
    metadata: {
      type: "donation",
      frequency,
      fund,
      amount: amount.toString(),
      ...metadata,
    },
  };

  // Add customer email if provided
  if (donorEmail) {
    sessionParams.customer_email = donorEmail;
  }

  // Subscription mode creates the customer automatically; customer_creation
  // is only valid in payment mode and Stripe rejects it otherwise.
  if (frequency === "monthly") {
    sessionParams.subscription_data = {
      metadata: {
        type: "donation",
        fund,
        donation_id: metadata?.donation_id ?? "",
        donor_name: donorName || "",
      },
    };
  } else {
    sessionParams.payment_intent_data = {
      metadata: {
        type: "donation",
        fund,
        donation_id: metadata?.donation_id ?? "",
        donor_name: donorName || "",
      },
    };
  }

  const session = await stripe.checkout.sessions.create(sessionParams);

  if (!session.client_secret) {
    throw new Error("Stripe made a checkout with no client secret");
  }

  return {
    sessionId: session.id,
    clientSecret: session.client_secret,
  };
}

// =============================================================================
// EVENT TICKET CHECKOUT
// =============================================================================

export interface EventTicketCheckoutParams {
  eventId: string;
  eventTitle: string;
  ticketPrice: number; // in dollars
  ticketQuantity: number;
  customerEmail?: string;
  customerName?: string;
  attendeeId: string; // Pre-created attendee record ID
  returnUrl: string;
  metadata?: Record<string, string>;
}

/**
 * Creates a Stripe Checkout session for event ticket purchases
 */
export async function createEventTicketCheckout(
  params: EventTicketCheckoutParams
): Promise<{ sessionId: string; clientSecret: string }> {
  const {
    eventId,
    eventTitle,
    ticketPrice,
    ticketQuantity,
    customerEmail,
    customerName,
    attendeeId,
    returnUrl,
    metadata,
  } = params;

  // Convert dollars to cents
  const amountInCents = Math.round(ticketPrice * 100);

  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [
    {
      price_data: {
        currency: "usd",
        product_data: {
          name: `Ticket: ${eventTitle}`,
          description: `Event ticket for ${eventTitle}`,
        },
        unit_amount: amountInCents,
      },
      quantity: ticketQuantity,
    },
  ];

  const sessionParams: Stripe.Checkout.SessionCreateParams = {
    mode: "payment",
    line_items: lineItems,
    ui_mode: "custom",
    return_url: returnUrl,
    excluded_payment_method_types: ["affirm", "afterpay_clearpay", "amazon_pay", "klarna", "zip"],
    wallet_options: { link: { display: "never" } },
    billing_address_collection: "required",
    metadata: {
      type: "event_ticket",
      event_id: eventId,
      attendee_id: attendeeId,
      ticket_quantity: ticketQuantity.toString(),
      ...metadata,
    },
    payment_intent_data: {
      metadata: {
        type: "event_ticket",
        event_id: eventId,
        attendee_id: attendeeId,
        customer_name: customerName || "",
      },
    },
  };

  if (customerEmail) {
    sessionParams.customer_email = customerEmail;
  }

  const session = await stripe.checkout.sessions.create(sessionParams);

  if (!session.client_secret) {
    throw new Error("Stripe made a checkout with no client secret");
  }

  return {
    sessionId: session.id,
    clientSecret: session.client_secret,
  };
}

// =============================================================================
// EVENT CHECKOUT WITH LINE ITEMS (Multiple ticket types and add-ons)
// =============================================================================

export interface EventCheckoutLineItem {
  name: string;
  description?: string;
  unitAmount: number; // in cents
  quantity: number;
}

export interface EventCheckoutWithLineItemsParams {
  eventId: string;
  eventTitle: string;
  lineItems: EventCheckoutLineItem[];
  customerEmail?: string;
  customerName?: string;
  attendeeId: string;
  totalTickets: number;
  returnUrl: string;
  metadata?: Record<string, string>;
}

/**
 * Creates a Stripe Checkout session for event purchases with multiple line items
 * (ticket types and add-ons)
 */
export async function createEventCheckoutWithLineItems(
  params: EventCheckoutWithLineItemsParams
): Promise<{ sessionId: string; clientSecret: string }> {
  const {
    eventId,
    eventTitle,
    lineItems,
    customerEmail,
    customerName,
    attendeeId,
    totalTickets,
    returnUrl,
    metadata,
  } = params;

  const stripeLineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = lineItems.map(item => ({
    price_data: {
      currency: "usd",
      product_data: {
        name: item.name,
        description: item.description,
      },
      unit_amount: item.unitAmount,
    },
    quantity: item.quantity,
  }));

  const sessionParams: Stripe.Checkout.SessionCreateParams = {
    mode: "payment",
    line_items: stripeLineItems,
    ui_mode: "custom",
    return_url: returnUrl,
    excluded_payment_method_types: ["affirm", "afterpay_clearpay", "amazon_pay", "klarna", "zip"],
    wallet_options: { link: { display: "never" } },
    billing_address_collection: "required",
    metadata: {
      type: "event_ticket",
      event_id: eventId,
      attendee_id: attendeeId,
      ticket_quantity: totalTickets.toString(),
      ...metadata,
    },
    payment_intent_data: {
      metadata: {
        type: "event_ticket",
        event_id: eventId,
        attendee_id: attendeeId,
        ticket_quantity: totalTickets.toString(),
        customer_name: customerName || "",
      },
    },
  };

  if (customerEmail) {
    sessionParams.customer_email = customerEmail;
  }

  const session = await stripe.checkout.sessions.create(sessionParams);

  if (!session.client_secret) {
    throw new Error("Stripe made a checkout with no client secret");
  }

  return {
    sessionId: session.id,
    clientSecret: session.client_secret,
  };
}

// =============================================================================
// CUSTOMER MANAGEMENT
// =============================================================================

/**
 * Creates a Stripe customer for MSP clients
 */
export async function createStripeCustomer(
  params: CreateCustomerParams
): Promise<Stripe.Customer> {
  const { email, name, metadata } = params;

  const customer = await stripe.customers.create({
    email,
    name,
    metadata: {
      source: "forever_forward_crm",
      ...metadata,
    },
  });

  return customer;
}

/**
 * Gets or creates a Stripe customer by email
 */
export async function getOrCreateCustomer(
  email: string,
  name: string,
  metadata?: Record<string, string>
): Promise<Stripe.Customer> {
  // Search for existing customer
  const existingCustomers = await stripe.customers.list({
    email,
    limit: 1,
  });

  if (existingCustomers.data.length > 0) {
    return existingCustomers.data[0];
  }

  // Create new customer
  return createStripeCustomer({ email, name, metadata });
}

// =============================================================================
// INVOICE MANAGEMENT
// =============================================================================

/**
 * Creates a Stripe invoice for MSP billing
 */
export async function createInvoice(
  params: CreateInvoiceParams
): Promise<Stripe.Invoice> {
  const { customerId, items, dueDate, autoSend = false, metadata } = params;

  // Debug logging
  console.log("[Stripe createInvoice] Items received:", JSON.stringify(items, null, 2));
  console.log("[Stripe createInvoice] Items count:", items.length);

  // Validate items are provided
  if (!items || items.length === 0) {
    throw new Error("No items provided for invoice");
  }

  // Calculate days until due (minimum 1 day, default 30)
  let daysUntilDue = 30;
  if (dueDate) {
    const calculatedDays = Math.ceil((dueDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    daysUntilDue = Math.max(1, calculatedDays); // Stripe requires at least 1 day
  }

  // Create the invoice FIRST (as draft)
  const invoiceParams: Stripe.InvoiceCreateParams = {
    customer: customerId,
    collection_method: "send_invoice",
    days_until_due: daysUntilDue,
    // Explicitly set to exclude pending items - we'll add items directly
    pending_invoice_items_behavior: "exclude",
    metadata: {
      source: "forever_forward_crm",
      ...metadata,
    },
  };

  const invoice = await stripe.invoices.create(invoiceParams);

  // Now add invoice items directly to this invoice
  for (const item of items) {
    // Validate amount is a positive number
    const amount = Number(item.amount);
    if (isNaN(amount) || amount <= 0) {
      throw new Error(`Invalid amount: ${item.amount}`);
    }

    // When using amount, don't specify quantity (Stripe doesn't allow both)
    // If quantity > 1, multiply the amount
    const totalAmount = Math.round(amount * 100) * (item.quantity || 1);
    await stripe.invoiceItems.create({
      customer: customerId,
      invoice: invoice.id, // Attach directly to this invoice
      amount: totalAmount,
      currency: "usd",
      description: item.quantity && item.quantity > 1
        ? `${item.description} (x${item.quantity})`
        : item.description,
    });
  }

  // "Save Draft": leave it a draft. Stripe does not finalize or email a draft on its own
  // (auto_advance is off unless asked for), so it can still be changed, and nothing goes to
  // the client until someone presses Send. Read it back so the total includes the items just added.
  if (!autoSend) {
    return stripe.invoices.retrieve(invoice.id);
  }

  // "Create & Send": finalize (this makes the PDF and the invoice number), then email it.
  await stripe.invoices.finalizeInvoice(invoice.id);
  return stripe.invoices.sendInvoice(invoice.id);
}

/**
 * Sends an invoice to the customer. A draft is finalized first (that gives it
 * its number and PDF); one that is already finalized is just emailed.
 */
export async function sendInvoice(invoiceId: string): Promise<Stripe.Invoice> {
  const invoice = await stripe.invoices.retrieve(invoiceId);
  if (invoice.status === "draft") {
    await stripe.invoices.finalizeInvoice(invoiceId);
  }
  return stripe.invoices.sendInvoice(invoiceId);
}

/**
 * Gets an invoice by ID
 */
export async function getInvoice(invoiceId: string): Promise<Stripe.Invoice> {
  return stripe.invoices.retrieve(invoiceId);
}

/**
 * Lists invoices for a customer
 */
export async function listCustomerInvoices(
  customerId: string,
  limit = 10
): Promise<Stripe.Invoice[]> {
  const invoices = await stripe.invoices.list({
    customer: customerId,
    limit,
  });
  return invoices.data;
}

/**
 * Voids an invoice
 */
export async function voidInvoice(invoiceId: string): Promise<Stripe.Invoice> {
  return stripe.invoices.voidInvoice(invoiceId);
}

// =============================================================================
// SUBSCRIPTION MANAGEMENT
// =============================================================================

/**
 * Cancels a subscription (for recurring donations)
 */
export async function cancelSubscription(
  subscriptionId: string
): Promise<Stripe.Subscription> {
  return stripe.subscriptions.cancel(subscriptionId);
}

/**
 * Gets a subscription
 */
export async function getSubscription(
  subscriptionId: string
): Promise<Stripe.Subscription> {
  return stripe.subscriptions.retrieve(subscriptionId);
}

// =============================================================================
// PAYMENT INTENT HELPERS
// =============================================================================

/**
 * Retrieves a payment intent
 */
export async function getPaymentIntent(
  paymentIntentId: string
): Promise<Stripe.PaymentIntent> {
  return stripe.paymentIntents.retrieve(paymentIntentId);
}

// =============================================================================
// BILLING PORTAL
// =============================================================================

/**
 * Creates a billing portal session for customer self-service
 * Allows customers to view/pay invoices and manage payment methods
 */
export async function createBillingPortalSession(params: {
  customerId: string;
  returnUrl: string;
}): Promise<{ url: string }> {
  const { customerId, returnUrl } = params;

  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: returnUrl,
  });

  return { url: session.url };
}

// =============================================================================
// RECURRING INVOICE SUBSCRIPTIONS
// =============================================================================

export interface CreateRecurringInvoiceParams {
  customerId: string;
  monthlyAmount: number; // in dollars
  description: string;
  clientId: string;
  dayOfMonth?: number; // 1-28, billing anchor day
}

/**
 * Creates a subscription for recurring invoice generation
 * Uses collection_method: 'send_invoice' so invoices are sent, not auto-charged
 */
export async function createRecurringInvoiceSchedule(
  params: CreateRecurringInvoiceParams
): Promise<Stripe.Subscription> {
  const { customerId, monthlyAmount, description, clientId, dayOfMonth } = params;

  // Create a price for this specific amount
  const price = await stripe.prices.create({
    currency: "usd",
    unit_amount: Math.round(monthlyAmount * 100),
    recurring: { interval: "month" },
    product_data: {
      name: "Forever Forward IT Services",
      metadata: {
        client_id: clientId,
        source: "forever_forward_crm",
      },
    },
    metadata: {
      client_id: clientId,
      source: "forever_forward_crm",
    },
  });

  // Create subscription with invoice collection method
  const subscriptionParams: Stripe.SubscriptionCreateParams = {
    customer: customerId,
    items: [{ price: price.id }],
    collection_method: "send_invoice",
    days_until_due: 30,
    metadata: {
      client_id: clientId,
      type: "recurring_msp",
      source: "forever_forward_crm",
      description,
    },
  };

  // Set billing cycle anchor if day specified
  if (dayOfMonth && dayOfMonth >= 1 && dayOfMonth <= 28) {
    // Calculate next billing date
    const now = new Date();
    let billingDate = new Date(now.getFullYear(), now.getMonth(), dayOfMonth);
    if (billingDate <= now) {
      billingDate = new Date(now.getFullYear(), now.getMonth() + 1, dayOfMonth);
    }
    subscriptionParams.billing_cycle_anchor = Math.floor(billingDate.getTime() / 1000);
    subscriptionParams.proration_behavior = "none";
  }

  return stripe.subscriptions.create(subscriptionParams);
}

/**
 * Cancels a recurring invoice subscription
 */
export async function cancelRecurringInvoiceSchedule(
  subscriptionId: string
): Promise<Stripe.Subscription> {
  return stripe.subscriptions.cancel(subscriptionId);
}

/**
 * Updates the amount on a recurring subscription
 */
export async function updateRecurringInvoiceAmount(params: {
  subscriptionId: string;
  newMonthlyAmount: number;
  clientId: string;
}): Promise<Stripe.Subscription> {
  const { subscriptionId, newMonthlyAmount, clientId } = params;

  // Get the current subscription
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  const currentItem = subscription.items.data[0];

  // Create a new price for the new amount
  const newPrice = await stripe.prices.create({
    currency: "usd",
    unit_amount: Math.round(newMonthlyAmount * 100),
    recurring: { interval: "month" },
    product_data: {
      name: "Forever Forward IT Services",
      metadata: {
        client_id: clientId,
        source: "forever_forward_crm",
      },
    },
  });

  // Update the subscription with the new price
  return stripe.subscriptions.update(subscriptionId, {
    items: [
      {
        id: currentItem.id,
        price: newPrice.id,
      },
    ],
    proration_behavior: "none",
  });
}

// =============================================================================
// INVOICE EDITING (Draft Invoices Only)
// =============================================================================

/**
 * Adds a line item to a draft invoice
 * Only works for invoices in 'draft' status
 */
export async function addInvoiceItem(params: {
  invoiceId: string;
  description: string;
  amount: number; // in dollars
  quantity?: number;
}): Promise<Stripe.InvoiceItem> {
  const { invoiceId, description, amount, quantity = 1 } = params;

  // Get the invoice to find the customer
  const invoice = await stripe.invoices.retrieve(invoiceId);

  if (invoice.status !== "draft") {
    throw new Error("Can only add items to draft invoices");
  }

  // When using amount, don't specify quantity (Stripe doesn't allow both)
  const totalAmount = Math.round(amount * 100) * quantity;
  return stripe.invoiceItems.create({
    customer: invoice.customer as string,
    invoice: invoiceId,
    amount: totalAmount,
    currency: "usd",
    description: quantity > 1 ? `${description} (x${quantity})` : description,
  });
}

/**
 * Removes a line item from a draft invoice
 */
export async function deleteInvoiceItem(invoiceItemId: string): Promise<void> {
  await stripe.invoiceItems.del(invoiceItemId);
}

/**
 * Updates a draft invoice's due date or description
 */
export async function updateDraftInvoice(params: {
  invoiceId: string;
  dueDate?: Date;
  description?: string;
}): Promise<Stripe.Invoice> {
  const { invoiceId, dueDate, description } = params;

  const invoice = await stripe.invoices.retrieve(invoiceId);

  if (invoice.status !== "draft") {
    throw new Error("Can only update draft invoices");
  }

  const updateParams: Stripe.InvoiceUpdateParams = {};

  if (dueDate) {
    updateParams.due_date = Math.floor(dueDate.getTime() / 1000);
  }

  if (description) {
    updateParams.description = description;
  }

  return stripe.invoices.update(invoiceId, updateParams);
}

/**
 * Gets all line items for an invoice
 */
export async function getInvoiceLineItems(
  invoiceId: string
): Promise<Stripe.InvoiceLineItem[]> {
  const lines = await stripe.invoices.listLineItems(invoiceId);
  return lines.data;
}

// =============================================================================
// INVOICE REMINDERS
// =============================================================================

/**
 * Sends a reminder for an open invoice
 * Note: Stripe automatically handles some reminders based on settings
 */
export async function sendInvoiceReminder(invoiceId: string): Promise<void> {
  // Retrieve the invoice to get customer info
  const invoice = await stripe.invoices.retrieve(invoiceId, {
    expand: ["customer"],
  });

  if (invoice.status !== "open") {
    throw new Error("Can only send reminders for open invoices");
  }

  // Send the invoice again (this sends a reminder email)
  await stripe.invoices.sendInvoice(invoiceId);
}

/**
 * Marks an invoice as uncollectible (bad debt)
 */
export async function markInvoiceUncollectible(
  invoiceId: string
): Promise<Stripe.Invoice> {
  return stripe.invoices.markUncollectible(invoiceId);
}

// =============================================================================
// LIST ALL INVOICES
// =============================================================================

/**
 * Lists all invoices with pagination support
 * Useful for syncing to database
 */
export async function listAllInvoices(params?: {
  limit?: number;
  startingAfter?: string;
  status?: "draft" | "open" | "paid" | "uncollectible" | "void";
  createdAfter?: Date;
}): Promise<{ invoices: Stripe.Invoice[]; hasMore: boolean; lastId?: string }> {
  const { limit = 100, startingAfter, status, createdAfter } = params || {};

  const listParams: Stripe.InvoiceListParams = {
    limit,
  };

  if (startingAfter) {
    listParams.starting_after = startingAfter;
  }

  if (status) {
    listParams.status = status;
  }

  if (createdAfter) {
    listParams.created = {
      gte: Math.floor(createdAfter.getTime() / 1000),
    };
  }

  const response = await stripe.invoices.list(listParams);

  return {
    invoices: response.data,
    hasMore: response.has_more,
    lastId: response.data.length > 0 ? response.data[response.data.length - 1].id : undefined,
  };
}

// =============================================================================
// WEBHOOK SIGNATURE VERIFICATION
// =============================================================================

/**
 * Verifies a Stripe webhook signature
 */
export function constructWebhookEvent(
  payload: string | Buffer,
  signature: string,
  webhookSecret: string
): Stripe.Event {
  return stripe.webhooks.constructEvent(payload, signature, webhookSecret);
}
