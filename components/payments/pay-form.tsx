"use client";

/**
 * The payment step, inside our own page. Stripe draws the card and address
 * fields (card numbers never touch this site), styled to match ours.
 * Load it with next/dynamic so Stripe's script only arrives when someone pays.
 */

import { useState } from "react";
import { loadStripe, type Stripe } from "@stripe/stripe-js";
import { BillingAddressElement, CheckoutProvider, PaymentElement, useCheckout } from "@stripe/react-stripe-js/checkout";
import { AlertCircle, ArrowLeft, Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";

const KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
let stripe: Promise<Stripe | null> | null = null;

const field = { border: "1px solid #CBD2E3", boxShadow: "none", padding: "12px" };

export interface PayFormProps {
  clientSecret: string;
  /** Fills in the name on the address, so it isn't typed twice */
  name?: string;
  /** "Give $50 a month" */
  payLabel: string;
  /** What they agree to by paying, right above the button. Takes the place of Stripe's own wording for cards. */
  note?: React.ReactNode;
  onBack: () => void;
}

export function PayForm(props: PayFormProps) {
  if (!KEY) return <Problem text="Payments aren't set up yet. Please contact us and we'll help." />;
  stripe ??= loadStripe(KEY);
  return (
    <CheckoutProvider
      stripe={stripe}
      options={{
        clientSecret: props.clientSecret,
        defaultValues: props.name ? { billingAddress: { name: props.name, address: { country: "US" } } } : undefined,
        elementsOptions: {
          fonts: [{ cssSrc: "https://fonts.googleapis.com/css2?family=Public+Sans:wght@400;500;600&display=swap" }],
          appearance: {
            theme: "stripe",
            labels: "above",
            variables: {
              colorPrimary: "#2B4C9B",
              colorText: "#0F1E45",
              colorTextSecondary: "#4A567A",
              colorDanger: "#A33A2A",
              colorBackground: "#FFFFFF",
              fontFamily: "'Public Sans', system-ui, sans-serif",
              borderRadius: "10px",
              spacingUnit: "4px",
            },
            rules: {
              ".Input": field,
              ".Input:focus": { border: "1px solid #F2A93B", boxShadow: "0 0 0 3px rgba(242,169,59,0.25)" },
              ".AccordionItem": { border: "1px solid #CBD2E3", boxShadow: "none" },
              ".Tab": { border: "1px solid #CBD2E3", boxShadow: "none" },
              ".Tab--selected": { border: "1px solid #F2A93B", boxShadow: "none", backgroundColor: "#FEF4E2" },
              ".Label": { fontWeight: "500" },
            },
          },
        },
      }}
    >
      <Fields {...props} />
    </CheckoutProvider>
  );
}

function Problem({ text }: { text: string }) {
  return (
    <p role="alert" className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" /> {text}
    </p>
  );
}

function Fields({ payLabel, note, onBack }: PayFormProps) {
  const state = useCheckout();
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(false);

  const back = (
    <button type="button" onClick={onBack} disabled={paying} className="inline-flex items-center gap-1 text-sm font-medium text-[var(--ff-muted)] hover:underline">
      <ArrowLeft className="h-4 w-4" /> Back
    </button>
  );
  if (state.type === "error") return <div className="space-y-4">{back}<Problem text="The payment form didn't load. Go back and try again." /></div>;
  if (state.type === "loading")
    return (
      <p role="status" className="flex items-center justify-center gap-2 py-16 text-sm text-[var(--ff-muted)]">
        <Loader2 className="h-5 w-5 animate-spin" /> Getting the secure form ready
      </p>
    );

  const pay = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setPaying(true);
    // On success Stripe sends them to our thank-you page, so this only returns on a problem.
    const result = await state.checkout.confirm().catch(() => null);
    if (result?.type === "success") return;
    const why = result?.type === "error" ? result.error.message : "";
    // Stripe says only "This field is incomplete", and the field may be off screen.
    setError(why === "This field is incomplete." ? "Something is missing above. Check your address and card details." : why || "That didn't go through, and nothing was charged. Please try again.");
    setPaying(false);
  };

  return (
    <form method="post" onSubmit={pay} className="space-y-6">
      {back}
      <div>
        <h3 className="mb-3 font-semibold text-[#0F1E45]">Name and address</h3>
        <BillingAddressElement />
      </div>
      <div>
        <h3 className="mb-3 font-semibold text-[#0F1E45]">Payment</h3>
        <PaymentElement options={{ layout: "tabs", wallets: { link: "never" }, terms: { card: note ? "never" : "auto" } }} />
      </div>
      {note && <div className="text-sm text-[#33406A]">{note}</div>}
      {error && <Problem text={error} />}
      <Button type="submit" size="lg" className="h-14 w-full text-lg" disabled={paying}>
        {paying ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Lock className="mr-2 h-5 w-5" />}
        {paying ? "One moment..." : payLabel}
      </Button>
      <p className="text-center text-xs text-[var(--ff-subtle)]">Card details go straight to Stripe. We never see or store them.</p>
    </form>
  );
}
